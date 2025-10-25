// Repository Pattern for Data Access

import { Episode, SyncStatus, PaginationInfo, SearchParams } from '@/types';
import { 
  executeQuery, 
  executeQuerySingle, 
  executeInsert, 
  executeUpdate,
  mysqlDateToJs,
  jsDateToMysql 
} from './database';
import { validateEpisode, validateSyncStatus, transformEpisodeForDatabase } from './schemas';
import { withTiming } from './cache';

// Base Repository Class
abstract class BaseRepository<T> {
  protected abstract tableName: string;

  async findById(id: string | number): Promise<T | null> {
    const query = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    return await executeQuerySingle<T>(query, [id]);
  }

  async count(whereClause: string = '', params: any[] = []): Promise<number> {
    const query = `SELECT COUNT(*) as count FROM ${this.tableName}${whereClause ? ` WHERE ${whereClause}` : ''}`;
    const result = await executeQuerySingle<{ count: number }>(query, params);
    return result?.count || 0;
  }

  async exists(whereClause: string, params: any[]): Promise<boolean> {
    const query = `SELECT 1 FROM ${this.tableName} WHERE ${whereClause} LIMIT 1`;
    const result = await executeQuerySingle(query, params);
    return result !== null;
  }
}

// Episodes Repository
export class EpisodesRepository extends BaseRepository<Episode> {
  protected tableName = 'episodes';

  // Convert MySQL row to Episode object
  private mysqlToEpisode(row: any): Episode {
    return {
      _id: row.id.toString(),
      videoId: row.video_id,
      title: row.title,
      description: row.description || '',
      thumbnail: {
        default: row.thumbnail_default || '',
        medium: row.thumbnail_medium || '',
        high: row.thumbnail_high || '',
        maxres: row.thumbnail_maxres || undefined,
      },
      publishedAt: mysqlDateToJs(row.published_at),
      duration: row.duration || '',
      viewCount: row.view_count || 0,
      likeCount: row.like_count || 0,
      commentCount: row.comment_count || 0,
      syncedAt: mysqlDateToJs(row.synced_at),
      isActive: Boolean(row.is_active),
      tags: row.tags ? JSON.parse(row.tags) : [],
      categoryId: row.category_id || undefined,
    };
  }

  // Convert Episode object to MySQL values
  private episodeToMysql(episode: any): any[] {
    return [
      episode.videoId,
      episode.title,
      episode.description || '',
      episode.thumbnail?.default || '',
      episode.thumbnail?.medium || '',
      episode.thumbnail?.high || '',
      episode.thumbnail?.maxres || null,
      jsDateToMysql(episode.publishedAt),
      episode.duration || '',
      episode.viewCount || 0,
      episode.likeCount || 0,
      episode.commentCount || 0,
      jsDateToMysql(episode.syncedAt || new Date()),
      episode.isActive !== false,
      episode.tags ? JSON.stringify(episode.tags) : null,
      episode.categoryId || null,
    ];
  }

  // Find episodes with pagination (optimized)
  async findWithPagination(
    page: number = 1,
    limit: number = 10,
    whereClause: string = '',
    params: any[] = [],
    sortBy: string = 'published_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ episodes: Episode[]; pagination: PaginationInfo }> {
    return await withTiming('episodes_pagination', async () => {
      const offset = (page - 1) * limit;
      
      // Validate sort column to prevent SQL injection
      const validSortColumns = ['published_at', 'view_count', 'title', 'like_count', 'synced_at'];
      const actualSortBy = validSortColumns.includes(sortBy) ? sortBy : 'published_at';
      const actualSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';
      
      const baseQuery = `FROM episodes${whereClause ? ` WHERE ${whereClause}` : ''}`;
      
      const [episodes, totalResult] = await Promise.all([
        executeQuery<any>(`
          SELECT id, video_id, title, description, 
                 thumbnail_default, thumbnail_medium, thumbnail_high, thumbnail_maxres,
                 published_at, duration, view_count, like_count, comment_count,
                 synced_at, is_active, tags, category_id
          ${baseQuery}
          ORDER BY ${actualSortBy} ${actualSortOrder}
          LIMIT ? OFFSET ?
        `, [...params, limit, offset]),
        executeQuerySingle<{ count: number }>(`SELECT COUNT(*) as count ${baseQuery}`, params)
      ]);

      const total = totalResult?.count || 0;
      const pagination: PaginationInfo = {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      };

      return { 
        episodes: episodes.map(row => this.mysqlToEpisode(row)), 
        pagination 
      };
    });
  }

  // Search episodes by text (optimized)
  async searchEpisodes(
    searchParams: SearchParams
  ): Promise<{ episodes: Episode[]; pagination: PaginationInfo }> {
    return await withTiming('episodes_search', async () => {
      const {
        query = '',
        page = 1,
        limit = 10,
        sortBy = 'published_at',
        sortOrder = 'desc',
        dateFrom,
        dateTo
      } = searchParams;

      let whereClause = 'is_active = 1';
      const params: any[] = [];

      // Add search query
      if (query.trim()) {
        whereClause += ' AND (MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE) OR title LIKE ? OR description LIKE ?)';
        params.push(query, `%${query}%`, `%${query}%`);
      }

      // Add date filters
      if (dateFrom) {
        whereClause += ' AND published_at >= ?';
        params.push(jsDateToMysql(new Date(dateFrom)));
      }

      if (dateTo) {
        whereClause += ' AND published_at <= ?';
        params.push(jsDateToMysql(new Date(dateTo)));
      }

      return await this.findWithPagination(page, limit, whereClause, params, sortBy, sortOrder);
    });
  }

  // Find active episodes
  async findActiveEpisodes(
    page: number = 1,
    limit: number = 10,
    sortBy: string = 'published_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ episodes: Episode[]; pagination: PaginationInfo }> {
    return this.findWithPagination(page, limit, 'is_active = 1', [], sortBy, sortOrder);
  }

  // Find episode by video ID
  async findByVideoId(videoId: string): Promise<Episode | null> {
    const row = await executeQuerySingle<any>(
      'SELECT * FROM episodes WHERE video_id = ?',
      [videoId]
    );
    return row ? this.mysqlToEpisode(row) : null;
  }

  // Find latest episodes
  async findLatestEpisodes(limit: number = 10): Promise<Episode[]> {
    const rows = await executeQuery<any>(
      'SELECT * FROM episodes WHERE is_active = 1 ORDER BY published_at DESC LIMIT ?',
      [limit]
    );
    return rows.map(row => this.mysqlToEpisode(row));
  }

  // Find popular episodes (by view count)
  async findPopularEpisodes(limit: number = 10): Promise<Episode[]> {
    const rows = await executeQuery<any>(
      'SELECT * FROM episodes WHERE is_active = 1 AND view_count > 0 ORDER BY view_count DESC LIMIT ?',
      [limit]
    );
    return rows.map(row => this.mysqlToEpisode(row));
  }

  // Create or update episode
  async upsertEpisode(episodeData: any): Promise<{ created: boolean; episode: Episode }> {
    // Validate episode data
    const validation = validateEpisode(episodeData);
    if (!validation.valid) {
      throw new Error(`Episode validation failed: ${validation.errors.join(', ')}`);
    }

    const episode = transformEpisodeForDatabase(episodeData);
    const existingEpisode = await this.findByVideoId(episode.videoId);
    
    if (existingEpisode) {
      // Update existing episode
      const updateValues = this.episodeToMysql(episode);
      await executeUpdate(`
        UPDATE episodes SET 
          video_id = ?, title = ?, description = ?,
          thumbnail_default = ?, thumbnail_medium = ?, thumbnail_high = ?, thumbnail_maxres = ?,
          published_at = ?, duration = ?, view_count = ?, like_count = ?, comment_count = ?,
          synced_at = ?, is_active = ?, tags = ?, category_id = ?
        WHERE video_id = ?
      `, [...updateValues, episode.videoId]);
      
      return { created: false, episode };
    } else {
      // Create new episode
      const insertValues = this.episodeToMysql(episode);
      await executeInsert(`
        INSERT INTO episodes (
          video_id, title, description,
          thumbnail_default, thumbnail_medium, thumbnail_high, thumbnail_maxres,
          published_at, duration, view_count, like_count, comment_count,
          synced_at, is_active, tags, category_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, insertValues);
      
      return { created: true, episode };
    }
  }

  // Bulk upsert episodes
  async bulkUpsertEpisodes(episodesData: any[]): Promise<{
    created: number;
    updated: number;
    errors: Array<{ episode: any; error: string }>;
  }> {
    let created = 0;
    let updated = 0;
    const errors: Array<{ episode: any; error: string }> = [];

    for (const episodeData of episodesData) {
      try {
        const result = await this.upsertEpisode(episodeData);
        if (result.created) {
          created++;
        } else {
          updated++;
        }
      } catch (error) {
        errors.push({
          episode: episodeData,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return { created, updated, errors };
  }

  // Deactivate episode
  async deactivateEpisode(videoId: string): Promise<boolean> {
    const affectedRows = await executeUpdate(
      'UPDATE episodes SET is_active = 0, synced_at = ? WHERE video_id = ?',
      [jsDateToMysql(new Date()), videoId]
    );
    return affectedRows > 0;
  }

  // Generic update method for compatibility
  async updateOne(filter: any, update: any): Promise<boolean> {
    if (filter.videoId) {
      // Handle episode updates by videoId
      const updateFields: string[] = [];
      const updateValues: any[] = [];

      if (update.$set) {
        Object.entries(update.$set).forEach(([key, value]) => {
          // Map MongoDB field names to MySQL column names
          const fieldMap: Record<string, string> = {
            'title': 'title',
            'description': 'description',
            'viewCount': 'view_count',
            'likeCount': 'like_count',
            'commentCount': 'comment_count',
            'isActive': 'is_active',
            'syncedAt': 'synced_at',
          };
          
          const columnName = fieldMap[key] || key;
          updateFields.push(`${columnName} = ?`);
          
          if (key === 'syncedAt' && value instanceof Date) {
            updateValues.push(jsDateToMysql(value));
          } else {
            updateValues.push(value);
          }
        });
      }

      if (updateFields.length > 0) {
        const affectedRows = await executeUpdate(
          `UPDATE episodes SET ${updateFields.join(', ')} WHERE video_id = ?`,
          [...updateValues, filter.videoId]
        );
        return affectedRows > 0;
      }
    }
    return false;
  }

  // Get episode statistics
  async getStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    totalViews: number;
    averageViews: number;
    latestEpisode: Episode | null;
  }> {
    const [
      totalResult,
      activeResult,
      viewStatsResult,
      latestEpisodeRow
    ] = await Promise.all([
      executeQuerySingle<{ count: number }>('SELECT COUNT(*) as count FROM episodes'),
      executeQuerySingle<{ count: number }>('SELECT COUNT(*) as count FROM episodes WHERE is_active = 1'),
      executeQuerySingle<{ totalViews: number; averageViews: number }>(`
        SELECT 
          SUM(view_count) as totalViews,
          AVG(view_count) as averageViews
        FROM episodes 
        WHERE is_active = 1 AND view_count > 0
      `),
      executeQuerySingle<any>('SELECT * FROM episodes WHERE is_active = 1 ORDER BY published_at DESC LIMIT 1')
    ]);

    const total = totalResult?.count || 0;
    const active = activeResult?.count || 0;
    const viewStats = viewStatsResult || { totalViews: 0, averageViews: 0 };
    const latestEpisode = latestEpisodeRow ? this.mysqlToEpisode(latestEpisodeRow) : null;

    return {
      total,
      active,
      inactive: total - active,
      totalViews: viewStats.totalViews || 0,
      averageViews: Math.round(viewStats.averageViews || 0),
      latestEpisode,
    };
  }
}

// Sync Status Repository
export class SyncStatusRepository extends BaseRepository<SyncStatus> {
  protected tableName = 'sync_status';

  // Convert MySQL row to SyncStatus object
  private mysqlToSyncStatus(row: any): SyncStatus {
    return {
      _id: row.id.toString(),
      status: row.status as 'idle' | 'syncing' | 'error',
      lastSyncAt: row.last_sync_at ? mysqlDateToJs(row.last_sync_at) : undefined,
      nextSyncAt: row.next_sync_at ? mysqlDateToJs(row.next_sync_at) : undefined,
      episodeCount: row.episode_count || 0,
      newEpisodesCount: row.new_episodes_count || 0,
      updatedEpisodesCount: row.updated_episodes_count || 0,
      syncDurationMs: row.sync_duration_ms || 0,
      retryCount: row.retry_count || 0,
      maxRetries: row.max_retries || 3,
      errorMessage: row.error_message || undefined,
    };
  }

  // Get current sync status (singleton)
  async getCurrentStatus(): Promise<SyncStatus | null> {
    const row = await executeQuerySingle<any>('SELECT * FROM sync_status WHERE id = 1');
    return row ? this.mysqlToSyncStatus(row) : null;
  }

  // Update sync status
  async updateStatus(statusUpdate: Partial<SyncStatus>): Promise<SyncStatus> {
    // Validate sync status data
    const validation = validateSyncStatus(statusUpdate);
    if (!validation.valid) {
      throw new Error(`Sync status validation failed: ${validation.errors.join(', ')}`);
    }

    const updateFields: string[] = [];
    const updateValues: any[] = [];

    if (statusUpdate.status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(statusUpdate.status);
    }
    if (statusUpdate.lastSyncAt !== undefined) {
      updateFields.push('last_sync_at = ?');
      updateValues.push(statusUpdate.lastSyncAt ? jsDateToMysql(statusUpdate.lastSyncAt) : null);
    }
    if (statusUpdate.nextSyncAt !== undefined) {
      updateFields.push('next_sync_at = ?');
      updateValues.push(statusUpdate.nextSyncAt ? jsDateToMysql(statusUpdate.nextSyncAt) : null);
    }
    if (statusUpdate.episodeCount !== undefined) {
      updateFields.push('episode_count = ?');
      updateValues.push(statusUpdate.episodeCount);
    }
    if (statusUpdate.newEpisodesCount !== undefined) {
      updateFields.push('new_episodes_count = ?');
      updateValues.push(statusUpdate.newEpisodesCount);
    }
    if (statusUpdate.updatedEpisodesCount !== undefined) {
      updateFields.push('updated_episodes_count = ?');
      updateValues.push(statusUpdate.updatedEpisodesCount);
    }
    if (statusUpdate.syncDurationMs !== undefined) {
      updateFields.push('sync_duration_ms = ?');
      updateValues.push(statusUpdate.syncDurationMs);
    }
    if (statusUpdate.retryCount !== undefined) {
      updateFields.push('retry_count = ?');
      updateValues.push(statusUpdate.retryCount);
    }
    if (statusUpdate.maxRetries !== undefined) {
      updateFields.push('max_retries = ?');
      updateValues.push(statusUpdate.maxRetries);
    }
    if (statusUpdate.errorMessage !== undefined) {
      updateFields.push('error_message = ?');
      updateValues.push(statusUpdate.errorMessage);
    }

    if (updateFields.length > 0) {
      await executeUpdate(
        `UPDATE sync_status SET ${updateFields.join(', ')} WHERE id = 1`,
        updateValues
      );
    }

    return this.getCurrentStatus() as Promise<SyncStatus>;
  }

  // Start sync operation
  async startSync(): Promise<SyncStatus> {
    return this.updateStatus({
      status: 'syncing',
      lastSyncAt: new Date(),
      errorMessage: undefined,
    });
  }

  // Complete sync operation
  async completeSync(result: {
    newEpisodes: number;
    updatedEpisodes: number;
    totalEpisodes: number;
    duration: number;
  }): Promise<SyncStatus> {
    return this.updateStatus({
      status: 'idle',
      episodeCount: result.totalEpisodes,
      newEpisodesCount: result.newEpisodes,
      updatedEpisodesCount: result.updatedEpisodes,
      syncDurationMs: result.duration,
      nextSyncAt: new Date(Date.now() + 15 * 60 * 1000), // Next sync in 15 minutes
      retryCount: 0,
      errorMessage: undefined,
    });
  }

  // Fail sync operation
  async failSync(error: string, retryCount: number = 0): Promise<SyncStatus> {
    const maxRetries = 3;
    const nextRetryDelay = retryCount < maxRetries ? 5 * 60 * 1000 : 15 * 60 * 1000; // 5 min retry, then 15 min

    return this.updateStatus({
      status: 'error',
      errorMessage: error,
      retryCount,
      maxRetries,
      nextSyncAt: new Date(Date.now() + nextRetryDelay),
    });
  }

  // Check if sync is due
  async isSyncDue(): Promise<boolean> {
    const status = await this.getCurrentStatus();
    if (!status) return true; // First sync
    
    const now = new Date();
    return Boolean(status.nextSyncAt && status.nextSyncAt <= now && status.status !== 'syncing');
  }
}

// Repository instances (singletons)
export const episodesRepository = new EpisodesRepository();
export const syncStatusRepository = new SyncStatusRepository();
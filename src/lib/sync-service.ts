// Episode Synchronization Service

import { getYouTubeAPI, YouTubeAPIError, isQuotaExceededError } from './youtube';
import { episodesRepository, syncStatusRepository } from './repositories';
import { syncMonitor } from './sync-monitor';
import { SyncResult, SyncStatus, Episode } from '@/types';

export interface SyncOptions {
  maxResults?: number;
  forceFullSync?: boolean;
  batchSize?: number;
  publishedAfter?: Date;
}

export interface SyncStats {
  startTime: Date;
  endTime?: Date;
  duration?: number;
  episodesProcessed: number;
  episodesCreated: number;
  episodesUpdated: number;
  episodesSkipped: number;
  errors: Array<{
    videoId?: string;
    error: string;
    timestamp: Date;
  }>;
}

export class EpisodeSyncService {
  private youtubeAPI = getYouTubeAPI();
  private isRunning = false;
  private currentStats: SyncStats | null = null;

  // Main sync method
  async syncEpisodes(options: SyncOptions = {}): Promise<SyncResult> {
    if (this.isRunning) {
      throw new Error('Sync is already running');
    }

    this.isRunning = true;
    const startTime = new Date();
    
    try {
      // Log sync start
      await syncMonitor.logEvent({
        type: 'sync_started',
        timestamp: startTime,
        message: 'Episode synchronization started',
        data: { options },
      });

      // Initialize sync status
      await syncStatusRepository.startSync();
      
      // Initialize stats
      this.currentStats = {
        startTime,
        episodesProcessed: 0,
        episodesCreated: 0,
        episodesUpdated: 0,
        episodesSkipped: 0,
        errors: [],
      };

      console.log('Starting episode synchronization...');

      // Determine sync parameters
      const syncParams = await this.prepareSyncParameters(options);
      
      // Fetch episodes from YouTube
      const youtubeEpisodes = await this.fetchEpisodesFromYouTube(syncParams);
      
      if (youtubeEpisodes.length === 0) {
        console.log('No new episodes found');
        return this.completeSyncWithResult(startTime, 0, 0, 0);
      }

      // Process episodes in batches
      const batchResults = await this.processEpisodesInBatches(
        youtubeEpisodes,
        syncParams.batchSize
      );

      // Calculate totals
      const totalCreated = batchResults.reduce((sum, batch) => sum + batch.created, 0);
      const totalUpdated = batchResults.reduce((sum, batch) => sum + batch.updated, 0);
      const totalErrors = batchResults.reduce((sum, batch) => sum + batch.errors.length, 0);

      console.log(`Sync completed: ${totalCreated} created, ${totalUpdated} updated, ${totalErrors} errors`);

      // Get final episode count
      const totalEpisodes = await episodesRepository.count('is_active = 1');

      const result = await this.completeSyncWithResult(startTime, totalCreated, totalUpdated, totalEpisodes);

      // Log successful sync completion
      await syncMonitor.logEvent({
        type: 'sync_completed',
        timestamp: new Date(),
        message: `Sync completed successfully: ${totalCreated} new, ${totalUpdated} updated`,
        data: {
          ...result,
          errors: totalErrors,
        },
      });

      return result;

    } catch (error) {
      console.error('Sync failed:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown sync error';
      
      // Log sync failure
      await syncMonitor.logEvent({
        type: 'sync_failed',
        timestamp: new Date(),
        message: errorMessage,
        error: error instanceof Error ? error : undefined,
      });

      await syncStatusRepository.failSync(errorMessage);
      
      throw error;
    } finally {
      this.isRunning = false;
      
      if (this.currentStats) {
        this.currentStats.endTime = new Date();
        this.currentStats.duration = this.currentStats.endTime.getTime() - this.currentStats.startTime.getTime();
      }
    }
  }

  // Prepare sync parameters based on options and last sync
  private async prepareSyncParameters(options: SyncOptions): Promise<{
    maxResults: number;
    batchSize: number;
    publishedAfter?: Date;
    forceFullSync: boolean;
  }> {
    const {
      maxResults = 50,
      batchSize = 10,
      forceFullSync = false,
    } = options;

    let { publishedAfter } = options;

    // If not forcing full sync and no publishedAfter specified, use incremental sync
    if (!forceFullSync && !publishedAfter) {
      const lastSync = await syncStatusRepository.getCurrentStatus();
      if (lastSync?.lastSyncAt) {
        // Sync episodes published since last successful sync (with 1 hour buffer)
        publishedAfter = new Date(lastSync.lastSyncAt.getTime() - 60 * 60 * 1000);
        console.log(`Incremental sync: fetching episodes published after ${publishedAfter.toISOString()}`);
      } else {
        console.log('First sync: fetching all recent episodes');
      }
    }

    return {
      maxResults: Math.min(maxResults, 50), // YouTube API limit
      batchSize: Math.min(batchSize, 20), // Reasonable batch size
      publishedAfter,
      forceFullSync,
    };
  }

  // Fetch episodes from YouTube API
  private async fetchEpisodesFromYouTube(params: {
    maxResults: number;
    publishedAfter?: Date;
  }): Promise<Partial<Episode>[]> {
    try {
      console.log(`Fetching up to ${params.maxResults} episodes from YouTube...`);
      
      const episodes = await this.youtubeAPI.getLatestVideos(
        params.maxResults,
        params.publishedAfter
      );

      console.log(`Fetched ${episodes.length} episodes from YouTube`);
      return episodes;

    } catch (error) {
      if (isQuotaExceededError(error)) {
        throw new Error('YouTube API quota exceeded. Please try again later.');
      }
      
      if (error instanceof YouTubeAPIError) {
        throw new Error(`YouTube API error: ${error.message} (${error.reason})`);
      }
      
      throw new Error(`Failed to fetch episodes from YouTube: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Process episodes in batches to avoid overwhelming the database
  private async processEpisodesInBatches(
    episodes: Partial<Episode>[],
    batchSize: number
  ): Promise<Array<{
    created: number;
    updated: number;
    errors: Array<{ episode: any; error: string }>;
  }>> {
    const results = [];
    
    for (let i = 0; i < episodes.length; i += batchSize) {
      const batch = episodes.slice(i, i + batchSize);
      console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(episodes.length / batchSize)} (${batch.length} episodes)`);
      
      try {
        const batchResult = await this.processBatch(batch);
        results.push(batchResult);
        
        // Update stats
        if (this.currentStats) {
          this.currentStats.episodesProcessed += batch.length;
          this.currentStats.episodesCreated += batchResult.created;
          this.currentStats.episodesUpdated += batchResult.updated;
          this.currentStats.episodesSkipped += batchResult.errors.length;
          
          // Add errors to stats
          batchResult.errors.forEach(error => {
            this.currentStats!.errors.push({
              videoId: error.episode?.videoId,
              error: error.error,
              timestamp: new Date(),
            });
          });
        }
        
        // Small delay between batches to be gentle on the database
        if (i + batchSize < episodes.length) {
          await this.sleep(100);
        }
        
      } catch (error) {
        console.error(`Batch processing failed:`, error);
        
        // Record batch error
        const batchError = {
          created: 0,
          updated: 0,
          errors: batch.map(episode => ({
            episode,
            error: error instanceof Error ? error.message : 'Batch processing failed'
          }))
        };
        
        results.push(batchError);
      }
    }
    
    return results;
  }

  // Process a single batch of episodes
  private async processBatch(episodes: Partial<Episode>[]): Promise<{
    created: number;
    updated: number;
    errors: Array<{ episode: any; error: string }>;
  }> {
    let created = 0;
    let updated = 0;
    const errors: Array<{ episode: any; error: string }> = [];

    for (const episode of episodes) {
      try {
        if (!episode.videoId) {
          errors.push({
            episode,
            error: 'Missing videoId'
          });
          continue;
        }

        // Check if episode already exists
        const existingEpisode = await episodesRepository.findByVideoId(episode.videoId);
        
        if (existingEpisode) {
          // Update existing episode if data has changed
          const hasChanges = this.hasEpisodeChanged(existingEpisode, episode);
          
          if (hasChanges) {
            const result = await episodesRepository.upsertEpisode(episode);
            if (!result.created) {
              updated++;
              console.log(`Updated episode: ${episode.title}`);
              
              // Log episode update
              await syncMonitor.logEvent({
                type: 'episode_updated',
                timestamp: new Date(),
                message: `Episode updated: ${episode.title}`,
                data: { videoId: episode.videoId, title: episode.title },
              });
            }
          } else {
            console.log(`Skipped unchanged episode: ${episode.title}`);
          }
        } else {
          // Create new episode
          const result = await episodesRepository.upsertEpisode(episode);
          if (result.created) {
            created++;
            console.log(`Created new episode: ${episode.title}`);
            
            // Log episode creation
            await syncMonitor.logEvent({
              type: 'episode_added',
              timestamp: new Date(),
              message: `New episode added: ${episode.title}`,
              data: { videoId: episode.videoId, title: episode.title },
            });
          }
        }

      } catch (error) {
        console.error(`Error processing episode ${episode.videoId}:`, error);
        errors.push({
          episode,
          error: error instanceof Error ? error.message : 'Unknown processing error'
        });
      }
    }

    return { created, updated, errors };
  }

  // Check if episode data has changed
  private hasEpisodeChanged(existing: Episode, incoming: Partial<Episode>): boolean {
    // Check key fields that might change
    const fieldsToCheck = [
      'title',
      'description',
      'viewCount',
      'likeCount',
      'commentCount'
    ] as const;

    for (const field of fieldsToCheck) {
      if (incoming[field] !== undefined && existing[field] !== incoming[field]) {
        return true;
      }
    }

    return false;
  }

  // Complete sync and update status
  private async completeSyncWithResult(
    startTime: Date,
    created: number,
    updated: number,
    totalEpisodes: number
  ): Promise<SyncResult> {
    const endTime = new Date();
    const duration = endTime.getTime() - startTime.getTime();

    const result: SyncResult = {
      success: true,
      newEpisodes: created,
      updatedEpisodes: updated,
      totalEpisodes,
      duration,
    };

    // Update sync status
    await syncStatusRepository.completeSync(result);

    return result;
  }

  // Utility: Sleep function
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get current sync status
  async getSyncStatus(): Promise<SyncStatus | null> {
    return syncStatusRepository.getCurrentStatus();
  }

  // Check if sync is currently running
  isCurrentlyRunning(): boolean {
    return this.isRunning;
  }

  // Get current sync statistics
  getCurrentStats(): SyncStats | null {
    return this.currentStats;
  }

  // Manual sync trigger with validation
  async triggerManualSync(options: SyncOptions = {}): Promise<SyncResult> {
    // Check if sync is already running
    if (this.isRunning) {
      throw new Error('Sync is already in progress');
    }

    // Check if we're within rate limits
    const lastSync = await syncStatusRepository.getCurrentStatus();
    if (lastSync?.status === 'syncing') {
      throw new Error('Another sync process is already running');
    }

    // Check if we need to wait due to recent errors
    if (lastSync?.status === 'error' && lastSync.nextSyncAt && lastSync.nextSyncAt > new Date()) {
      const waitTime = Math.ceil((lastSync.nextSyncAt.getTime() - Date.now()) / 1000 / 60);
      throw new Error(`Please wait ${waitTime} minutes before retrying sync due to previous errors`);
    }

    return this.syncEpisodes(options);
  }

  // Incremental sync (only new episodes)
  async incrementalSync(): Promise<SyncResult> {
    return this.syncEpisodes({
      maxResults: 20,
      forceFullSync: false,
    });
  }

  // Full sync (all episodes)
  async fullSync(): Promise<SyncResult> {
    return this.syncEpisodes({
      maxResults: 50,
      forceFullSync: true,
    });
  }

  // Health check for sync service
  async healthCheck(): Promise<{
    healthy: boolean;
    lastSync?: Date;
    nextSync?: Date;
    status?: string;
    errors?: string[];
  }> {
    try {
      const syncStatus = await this.getSyncStatus();
      const youtubeHealthy = await this.youtubeAPI.checkHealth();

      return {
        healthy: youtubeHealthy && !this.isRunning,
        lastSync: syncStatus?.lastSyncAt,
        nextSync: syncStatus?.nextSyncAt,
        status: syncStatus?.status || 'unknown',
        errors: syncStatus?.errorMessage ? [syncStatus.errorMessage] : undefined,
      };
    } catch (error) {
      return {
        healthy: false,
        errors: [error instanceof Error ? error.message : 'Health check failed'],
      };
    }
  }
}

// Export singleton instance
export const episodeSyncService = new EpisodeSyncService();
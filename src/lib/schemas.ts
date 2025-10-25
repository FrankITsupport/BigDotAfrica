// MongoDB Schema Definitions and Validation

import { Episode, SyncStatus } from '@/types';

// Episode schema validation
export const episodeSchema = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['_id', 'videoId', 'title', 'description', 'thumbnail', 'publishedAt', 'duration', 'syncedAt', 'isActive'],
    properties: {
      _id: {
        bsonType: 'string',
        description: 'must be a string and is required'
      },
      videoId: {
        bsonType: 'string',
        pattern: '^[a-zA-Z0-9_-]{11}$',
        description: 'must be a valid YouTube video ID (11 characters)'
      },
      title: {
        bsonType: 'string',
        minLength: 1,
        maxLength: 500,
        description: 'must be a string between 1-500 characters'
      },
      description: {
        bsonType: 'string',
        maxLength: 5000,
        description: 'must be a string with max 5000 characters'
      },
      thumbnail: {
        bsonType: 'object',
        required: ['default', 'medium', 'high'],
        properties: {
          default: {
            bsonType: 'string',
            pattern: '^https?://',
            description: 'must be a valid URL'
          },
          medium: {
            bsonType: 'string',
            pattern: '^https?://',
            description: 'must be a valid URL'
          },
          high: {
            bsonType: 'string',
            pattern: '^https?://',
            description: 'must be a valid URL'
          },
          maxres: {
            bsonType: 'string',
            pattern: '^https?://',
            description: 'must be a valid URL'
          }
        }
      },
      publishedAt: {
        bsonType: 'date',
        description: 'must be a valid date'
      },
      duration: {
        bsonType: 'string',
        pattern: '^PT([0-9]+H)?([0-9]+M)?([0-9]+S)?$',
        description: 'must be a valid ISO 8601 duration format'
      },
      viewCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      likeCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      commentCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      syncedAt: {
        bsonType: 'date',
        description: 'must be a valid date'
      },
      isActive: {
        bsonType: 'bool',
        description: 'must be a boolean'
      },
      tags: {
        bsonType: 'array',
        items: {
          bsonType: 'string',
          maxLength: 100
        },
        maxItems: 50,
        description: 'must be an array of strings with max 50 items'
      },
      categoryId: {
        bsonType: 'string',
        pattern: '^[0-9]+$',
        description: 'must be a numeric string'
      }
    }
  }
};

// Sync Status schema validation
export const syncStatusSchema = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['_id', 'lastSyncAt', 'nextSyncAt', 'episodeCount', 'status'],
    properties: {
      _id: {
        bsonType: 'string',
        description: 'must be a string and is required'
      },
      lastSyncAt: {
        bsonType: 'date',
        description: 'must be a valid date'
      },
      nextSyncAt: {
        bsonType: 'date',
        description: 'must be a valid date'
      },
      episodeCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      status: {
        bsonType: 'string',
        enum: ['idle', 'syncing', 'error'],
        description: 'must be one of: idle, syncing, error'
      },
      errorMessage: {
        bsonType: 'string',
        maxLength: 1000,
        description: 'must be a string with max 1000 characters'
      },
      syncDurationMs: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      newEpisodesCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      updatedEpisodesCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      retryCount: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      },
      maxRetries: {
        bsonType: 'int',
        minimum: 0,
        description: 'must be a non-negative integer'
      }
    }
  }
};

// Validation functions
export function validateEpisode(episode: Partial<Episode>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Required fields validation
  if (!episode._id) errors.push('_id is required');
  if (!episode.videoId) errors.push('videoId is required');
  if (!episode.title) errors.push('title is required');
  if (!episode.description) errors.push('description is required');
  if (!episode.thumbnail) errors.push('thumbnail is required');
  if (!episode.publishedAt) errors.push('publishedAt is required');
  if (!episode.duration) errors.push('duration is required');
  if (!episode.syncedAt) errors.push('syncedAt is required');
  if (episode.isActive === undefined) errors.push('isActive is required');

  // Format validation
  if (episode.videoId && !/^[a-zA-Z0-9_-]{11}$/.test(episode.videoId)) {
    errors.push('videoId must be a valid YouTube video ID (11 characters)');
  }

  if (episode.title && (episode.title.length < 1 || episode.title.length > 500)) {
    errors.push('title must be between 1-500 characters');
  }

  if (episode.description && episode.description.length > 5000) {
    errors.push('description must be max 5000 characters');
  }

  if (episode.duration && !/^PT([0-9]+H)?([0-9]+M)?([0-9]+S)?$/.test(episode.duration)) {
    errors.push('duration must be in ISO 8601 format (e.g., PT4M13S)');
  }

  // Thumbnail validation
  if (episode.thumbnail) {
    const { thumbnail } = episode;
    if (!thumbnail.default) errors.push('thumbnail.default is required');
    if (!thumbnail.medium) errors.push('thumbnail.medium is required');
    if (!thumbnail.high) errors.push('thumbnail.high is required');

    const urlPattern = /^https?:\/\/.+/;
    if (thumbnail.default && !urlPattern.test(thumbnail.default)) {
      errors.push('thumbnail.default must be a valid URL');
    }
    if (thumbnail.medium && !urlPattern.test(thumbnail.medium)) {
      errors.push('thumbnail.medium must be a valid URL');
    }
    if (thumbnail.high && !urlPattern.test(thumbnail.high)) {
      errors.push('thumbnail.high must be a valid URL');
    }
    if (thumbnail.maxres && !urlPattern.test(thumbnail.maxres)) {
      errors.push('thumbnail.maxres must be a valid URL');
    }
  }

  // Numeric validation
  if (episode.viewCount !== undefined && episode.viewCount < 0) {
    errors.push('viewCount must be non-negative');
  }
  if (episode.likeCount !== undefined && episode.likeCount < 0) {
    errors.push('likeCount must be non-negative');
  }
  if (episode.commentCount !== undefined && episode.commentCount < 0) {
    errors.push('commentCount must be non-negative');
  }

  // Tags validation
  if (episode.tags) {
    if (episode.tags.length > 50) {
      errors.push('tags array must have max 50 items');
    }
    episode.tags.forEach((tag, index) => {
      if (typeof tag !== 'string' || tag.length > 100) {
        errors.push(`tag at index ${index} must be a string with max 100 characters`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function validateSyncStatus(syncStatus: Partial<SyncStatus>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Required fields validation
  if (!syncStatus._id) errors.push('_id is required');
  if (!syncStatus.lastSyncAt) errors.push('lastSyncAt is required');
  if (!syncStatus.nextSyncAt) errors.push('nextSyncAt is required');
  if (syncStatus.episodeCount === undefined) errors.push('episodeCount is required');
  if (!syncStatus.status) errors.push('status is required');

  // Status validation
  if (syncStatus.status && !['idle', 'syncing', 'error'].includes(syncStatus.status)) {
    errors.push('status must be one of: idle, syncing, error');
  }

  // Numeric validation
  if (syncStatus.episodeCount !== undefined && syncStatus.episodeCount < 0) {
    errors.push('episodeCount must be non-negative');
  }
  if (syncStatus.syncDurationMs !== undefined && syncStatus.syncDurationMs < 0) {
    errors.push('syncDurationMs must be non-negative');
  }
  if (syncStatus.newEpisodesCount !== undefined && syncStatus.newEpisodesCount < 0) {
    errors.push('newEpisodesCount must be non-negative');
  }
  if (syncStatus.updatedEpisodesCount !== undefined && syncStatus.updatedEpisodesCount < 0) {
    errors.push('updatedEpisodesCount must be non-negative');
  }
  if (syncStatus.retryCount !== undefined && syncStatus.retryCount < 0) {
    errors.push('retryCount must be non-negative');
  }
  if (syncStatus.maxRetries !== undefined && syncStatus.maxRetries < 0) {
    errors.push('maxRetries must be non-negative');
  }

  // String length validation
  if (syncStatus.errorMessage && syncStatus.errorMessage.length > 1000) {
    errors.push('errorMessage must be max 1000 characters');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Data transformation helpers
export function transformEpisodeForDatabase(episode: any): Episode {
  return {
    _id: episode.videoId,
    videoId: episode.videoId,
    title: episode.title,
    description: episode.description || '',
    thumbnail: {
      default: episode.thumbnail.default,
      medium: episode.thumbnail.medium,
      high: episode.thumbnail.high,
      maxres: episode.thumbnail.maxres,
    },
    publishedAt: new Date(episode.publishedAt),
    duration: episode.duration,
    viewCount: parseInt(episode.viewCount || '0'),
    likeCount: parseInt(episode.likeCount || '0'),
    commentCount: parseInt(episode.commentCount || '0'),
    syncedAt: new Date(),
    isActive: true,
    tags: episode.tags || [],
    categoryId: episode.categoryId,
  };
}

export function transformEpisodeForAPI(episode: Episode): any {
  return {
    ...episode,
    publishedAt: episode.publishedAt.toISOString(),
    syncedAt: episode.syncedAt.toISOString(),
  };
}

export function transformSyncStatusForAPI(syncStatus: SyncStatus): any {
  return {
    ...syncStatus,
    lastSyncAt: syncStatus.lastSyncAt?.toISOString() || null,
    nextSyncAt: syncStatus.nextSyncAt?.toISOString() || null,
  };
}
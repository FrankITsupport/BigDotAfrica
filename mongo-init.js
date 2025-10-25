// MongoDB initialization script
db = db.getSiblingDB('podcast-website');

// Create collections with validation
db.createCollection('episodes', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', 'videoId', 'title', 'thumbnail', 'publishedAt', 'duration', 'isActive'],
      properties: {
        _id: { bsonType: 'string' },
        videoId: { bsonType: 'string' },
        title: { bsonType: 'string' },
        description: { bsonType: 'string' },
        thumbnail: {
          bsonType: 'object',
          required: ['default', 'medium', 'high'],
          properties: {
            default: { bsonType: 'string' },
            medium: { bsonType: 'string' },
            high: { bsonType: 'string' },
            maxres: { bsonType: 'string' }
          }
        },
        publishedAt: { bsonType: 'date' },
        duration: { bsonType: 'string' },
        viewCount: { bsonType: 'number' },
        likeCount: { bsonType: 'number' },
        commentCount: { bsonType: 'number' },
        syncedAt: { bsonType: 'date' },
        isActive: { bsonType: 'bool' },
        tags: { bsonType: 'array' },
        categoryId: { bsonType: 'string' }
      }
    }
  }
});

db.createCollection('sync_status', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', 'status'],
      properties: {
        _id: { bsonType: 'string' },
        lastSyncAt: { bsonType: 'date' },
        nextSyncAt: { bsonType: 'date' },
        episodeCount: { bsonType: 'number' },
        status: { enum: ['idle', 'syncing', 'error'] },
        errorMessage: { bsonType: 'string' },
        syncDurationMs: { bsonType: 'number' },
        newEpisodesCount: { bsonType: 'number' },
        updatedEpisodesCount: { bsonType: 'number' },
        retryCount: { bsonType: 'number' },
        maxRetries: { bsonType: 'number' }
      }
    }
  }
});

// Create indexes for performance
db.episodes.createIndex({ videoId: 1 }, { unique: true });
db.episodes.createIndex({ publishedAt: -1 });
db.episodes.createIndex({ isActive: 1 });
db.episodes.createIndex({ isActive: 1, publishedAt: -1 });
db.episodes.createIndex({ 
  title: 'text', 
  description: 'text',
  tags: 'text'
}, {
  weights: { title: 10, description: 5, tags: 1 }
});
db.episodes.createIndex({ viewCount: -1 });
db.episodes.createIndex({ syncedAt: -1 });

db.sync_status.createIndex({ status: 1 });
db.sync_status.createIndex({ lastSyncAt: -1 });
db.sync_status.createIndex({ nextSyncAt: 1 });

print('Database initialized successfully with collections and indexes');
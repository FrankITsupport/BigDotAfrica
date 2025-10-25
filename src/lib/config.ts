export const config = {
  // YouTube API configuration
  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY,
    channelId: process.env.YOUTUBE_CHANNEL_ID,
    maxResults: 50,
  },
  
  // Database configuration
  database: {
    uri: process.env.MONGODB_URI,
    name: process.env.MONGODB_DB_NAME || 'podcast-website',
  },
  
  // Sync configuration
  sync: {
    intervalMinutes: 15,
    retryIntervalMinutes: 5,
    maxRetries: 3,
  },
  
  // Pagination configuration
  pagination: {
    defaultLimit: 10,
    maxLimit: 50,
  },
  
  // Cache configuration
  cache: {
    staleTimeMinutes: 5,
    gcTimeMinutes: 10,
  },
} as const;

export default config;
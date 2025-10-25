// Caching Service for Performance Optimization

interface CacheItem<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface CacheConfig {
  defaultTTL: number; // Time to live in milliseconds
  maxSize: number;    // Maximum number of items in cache
  cleanupInterval: number; // Cleanup interval in milliseconds
}

export class MemoryCache {
  private cache = new Map<string, CacheItem<any>>();
  private config: CacheConfig;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      defaultTTL: 5 * 60 * 1000, // 5 minutes
      maxSize: 1000,
      cleanupInterval: 60 * 1000, // 1 minute
      ...config,
    };

    this.startCleanup();
  }

  // Set cache item
  set<T>(key: string, data: T, ttl?: number): void {
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.defaultTTL,
    };

    // Remove oldest items if cache is full
    if (this.cache.size >= this.config.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, item);
  }

  // Get cache item
  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    // Check if item has expired
    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data as T;
  }

  // Check if key exists and is valid
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  // Delete cache item
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  // Clear all cache
  clear(): void {
    this.cache.clear();
  }

  // Get cache statistics
  getStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
    memoryUsage: number;
  } {
    return {
      size: this.cache.size,
      maxSize: this.config.maxSize,
      hitRate: 0, // Would need hit/miss tracking for accurate calculation
      memoryUsage: this.cache.size * 1024, // Rough estimate
    };
  }

  // Start automatic cleanup
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval);
  }

  // Clean up expired items
  private cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > item.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
    
    if (keysToDelete.length > 0) {
      console.log(`Cache cleanup: removed ${keysToDelete.length} expired items`);
    }
  }

  // Stop cleanup timer
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    this.clear();
  }
}

// Cache instances for different data types
export const episodeCache = new MemoryCache({
  defaultTTL: 10 * 60 * 1000, // 10 minutes for episodes
  maxSize: 500,
});

export const searchCache = new MemoryCache({
  defaultTTL: 5 * 60 * 1000, // 5 minutes for search results
  maxSize: 200,
});

export const syncCache = new MemoryCache({
  defaultTTL: 1 * 60 * 1000, // 1 minute for sync status
  maxSize: 50,
});

// Cache key generators
export const CacheKeys = {
  episode: (id: string) => `episode:${id}`,
  episodes: (page: number, limit: number, sortBy: string, sortOrder: string) => 
    `episodes:${page}:${limit}:${sortBy}:${sortOrder}`,
  latestEpisodes: (limit: number) => `latest:${limit}`,
  popularEpisodes: (limit: number) => `popular:${limit}`,
  search: (query: string, page: number, limit: number, sortBy: string, sortOrder: string) =>
    `search:${encodeURIComponent(query)}:${page}:${limit}:${sortBy}:${sortOrder}`,
  syncStatus: () => 'sync:status',
  episodeStats: () => 'episodes:stats',
  channelInfo: () => 'channel:info',
};

// Cache middleware for API responses
export function withCache<T>(
  cache: MemoryCache,
  key: string,
  fetcher: () => Promise<T>,
  ttl?: number
): Promise<T> {
  return new Promise(async (resolve, reject) => {
    try {
      // Try to get from cache first
      const cached = cache.get<T>(key);
      if (cached !== null) {
        resolve(cached);
        return;
      }

      // Fetch fresh data
      const data = await fetcher();
      
      // Store in cache
      cache.set(key, data, ttl);
      
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}

// Cache invalidation helpers
export const CacheInvalidation = {
  // Invalidate all episode-related caches
  episodes: () => {
    episodeCache.clear();
  },

  // Invalidate specific episode
  episode: (id: string) => {
    episodeCache.delete(CacheKeys.episode(id));
    // Also invalidate lists that might contain this episode
    episodeCache.clear(); // Simple approach - clear all episode lists
  },

  // Invalidate search caches
  search: () => {
    searchCache.clear();
  },

  // Invalidate sync-related caches
  sync: () => {
    syncCache.clear();
  },

  // Invalidate all caches
  all: () => {
    episodeCache.clear();
    searchCache.clear();
    syncCache.clear();
  },
};

// Performance monitoring
export class PerformanceMonitor {
  private metrics = new Map<string, number[]>();

  // Record timing for an operation
  recordTiming(operation: string, duration: number): void {
    if (!this.metrics.has(operation)) {
      this.metrics.set(operation, []);
    }
    
    const timings = this.metrics.get(operation)!;
    timings.push(duration);
    
    // Keep only last 100 measurements
    if (timings.length > 100) {
      timings.shift();
    }
  }

  // Get performance statistics
  getStats(operation: string): {
    count: number;
    average: number;
    min: number;
    max: number;
    p95: number;
  } | null {
    const timings = this.metrics.get(operation);
    if (!timings || timings.length === 0) {
      return null;
    }

    const sorted = [...timings].sort((a, b) => a - b);
    const count = sorted.length;
    const sum = sorted.reduce((a, b) => a + b, 0);
    
    return {
      count,
      average: sum / count,
      min: sorted[0],
      max: sorted[count - 1],
      p95: sorted[Math.floor(count * 0.95)],
    };
  }

  // Get all performance metrics
  getAllStats(): Record<string, any> {
    const stats: Record<string, any> = {};
    
    for (const [operation, timings] of this.metrics.entries()) {
      stats[operation] = this.getStats(operation);
    }
    
    return stats;
  }
}

// Global performance monitor
export const performanceMonitor = new PerformanceMonitor();

// Performance timing decorator
export function withTiming<T>(
  operation: string,
  fn: () => Promise<T>
): Promise<T> {
  return new Promise(async (resolve, reject) => {
    const start = Date.now();
    try {
      const result = await fn();
      const duration = Date.now() - start;
      performanceMonitor.recordTiming(operation, duration);
      resolve(result);
    } catch (error) {
      const duration = Date.now() - start;
      performanceMonitor.recordTiming(`${operation}_error`, duration);
      reject(error);
    }
  });
}

// Database query optimization helpers
export const QueryOptimization = {
  // Generate efficient MySQL WHERE clauses
  buildEpisodeQuery: (filters: any = {}) => {
    let whereClause = 'is_active = 1';
    const params: any[] = [];
    
    if (filters.search) {
      whereClause += ' AND (MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE) OR title LIKE ? OR description LIKE ?)';
      params.push(filters.search, `%${filters.search}%`, `%${filters.search}%`);
    }
    
    if (filters.dateFrom) {
      whereClause += ' AND published_at >= ?';
      params.push(new Date(filters.dateFrom).toISOString().slice(0, 19).replace('T', ' '));
    }
    
    if (filters.dateTo) {
      whereClause += ' AND published_at <= ?';
      params.push(new Date(filters.dateTo).toISOString().slice(0, 19).replace('T', ' '));
    }
    
    return { whereClause, params };
  },

  // Generate efficient sort options for MySQL
  buildSortOptions: (sortBy: string = 'published_at', sortOrder: string = 'desc') => {
    const validColumns = ['published_at', 'view_count', 'title', 'like_count', 'synced_at'];
    const column = validColumns.includes(sortBy) ? sortBy : 'published_at';
    const order = sortOrder === 'asc' ? 'ASC' : 'DESC';
    return `${column} ${order}`;
  },

  // Generate field selection for minimal data transfer
  buildProjection: (fields: string[]) => {
    const mysqlFields = fields.map(field => {
      // Map MongoDB field names to MySQL column names
      const fieldMap: Record<string, string> = {
        '_id': 'id',
        'videoId': 'video_id',
        'publishedAt': 'published_at',
        'viewCount': 'view_count',
        'likeCount': 'like_count',
        'commentCount': 'comment_count',
        'syncedAt': 'synced_at',
        'isActive': 'is_active',
        'categoryId': 'category_id',
      };
      return fieldMap[field] || field;
    });
    return mysqlFields.join(', ');
  },
};
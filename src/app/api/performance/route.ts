import { NextResponse } from 'next/server';
import { 
  performanceMonitor, 
  episodeCache, 
  searchCache, 
  syncCache 
} from '@/lib/cache';

export async function GET() {
  try {
    // Get performance metrics
    const performanceStats = performanceMonitor.getAllStats();
    
    // Get cache statistics
    const cacheStats = {
      episodes: episodeCache.getStats(),
      search: searchCache.getStats(),
      sync: syncCache.getStats(),
    };

    // Calculate overall cache hit rate (simplified)
    const totalCacheSize = cacheStats.episodes.size + cacheStats.search.size + cacheStats.sync.size;
    const maxCacheSize = cacheStats.episodes.maxSize + cacheStats.search.maxSize + cacheStats.sync.maxSize;
    const cacheUtilization = maxCacheSize > 0 ? (totalCacheSize / maxCacheSize) * 100 : 0;

    return NextResponse.json({
      success: true,
      data: {
        performance: performanceStats,
        cache: {
          ...cacheStats,
          overall: {
            totalSize: totalCacheSize,
            maxSize: maxCacheSize,
            utilization: Math.round(cacheUtilization * 100) / 100,
          }
        },
        system: {
          uptime: process.uptime(),
          memoryUsage: process.memoryUsage(),
          nodeVersion: process.version,
          platform: process.platform,
        }
      },
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error fetching performance data:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch performance data',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    // Clear all caches
    episodeCache.clear();
    searchCache.clear();
    syncCache.clear();

    return NextResponse.json({
      success: true,
      message: 'All caches cleared successfully',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error clearing caches:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to clear caches',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
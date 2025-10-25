import { NextResponse } from 'next/server';
import { checkDatabaseHealth, getDatabaseStats } from '@/lib/database';
import { episodeSyncService } from '@/lib/sync-service';
import { getYouTubeAPI } from '@/lib/youtube';

export async function GET() {
  const startTime = Date.now();
  
  try {
    // Check all service health in parallel
    const [
      databaseHealthy,
      youtubeHealthy,
      syncHealth,
      dbStats
    ] = await Promise.allSettled([
      checkDatabaseHealth(),
      getYouTubeAPI().checkHealth(),
      episodeSyncService.healthCheck(),
      getDatabaseStats().catch(() => null)
    ]);

    const responseTime = Date.now() - startTime;

    // Determine overall health status
    const dbHealthy = databaseHealthy.status === 'fulfilled' && databaseHealthy.value;
    const ytHealthy = youtubeHealthy.status === 'fulfilled' && youtubeHealthy.value;
    const syncHealthy = syncHealth.status === 'fulfilled' && syncHealth.value.healthy;

    const overallHealthy = dbHealthy && ytHealthy && syncHealthy;
    const status = overallHealthy ? 'healthy' : 'degraded';

    // Collect errors
    const errors: string[] = [];
    if (!dbHealthy) errors.push('Database connection failed');
    if (!ytHealthy) errors.push('YouTube API connection failed');
    if (!syncHealthy && syncHealth.status === 'fulfilled') {
      errors.push(...(syncHealth.value.errors || []));
    }

    return NextResponse.json({
      status,
      timestamp: new Date().toISOString(),
      responseTime,
      version: '1.0.0',
      services: {
        database: dbHealthy ? 'healthy' : 'unhealthy',
        youtube: ytHealthy ? 'healthy' : 'unhealthy',
        sync: syncHealthy ? 'healthy' : 'unhealthy',
      },
      metrics: dbStats.status === 'fulfilled' && dbStats.value ? {
        totalEpisodes: dbStats.value.episodes.total,
        activeEpisodes: dbStats.value.episodes.active,
        databaseSize: dbStats.value.database.dataSize,
        lastSync: syncHealth.status === 'fulfilled' ? syncHealth.value.lastSync?.toISOString() : null,
      } : null,
      errors: errors.length > 0 ? errors : undefined,
    }, {
      status: overallHealthy ? 200 : 503
    });

  } catch (error) {
    console.error('Health check failed:', error);
    
    const responseTime = Date.now() - startTime;
    
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      responseTime,
      version: '1.0.0',
      services: {
        database: 'unknown',
        youtube: 'unknown',
        sync: 'unknown',
      },
      errors: [error instanceof Error ? error.message : 'Health check failed'],
    }, {
      status: 503
    });
  }
}
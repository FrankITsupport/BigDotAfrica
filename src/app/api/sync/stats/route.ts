import { NextResponse } from 'next/server';
import { episodeSyncService } from '@/lib/sync-service';
import { getYouTubeAPI } from '@/lib/youtube';

export async function GET() {
  try {
    const syncStatus = await episodeSyncService.getSyncStatus();
    const currentStats = episodeSyncService.getCurrentStats();
    const isRunning = episodeSyncService.isCurrentlyRunning();
    const youtubeAPI = getYouTubeAPI();
    const apiStats = youtubeAPI.getAPIStats();
    const quotaInfo = youtubeAPI.getQuotaInfo();

    return NextResponse.json({
      success: true,
      data: {
        sync: {
          status: syncStatus?.status || 'unknown',
          isRunning,
          lastSync: syncStatus?.lastSyncAt?.toISOString() || null,
          nextSync: syncStatus?.nextSyncAt?.toISOString() || null,
          episodeCount: syncStatus?.episodeCount || 0,
          errorMessage: syncStatus?.errorMessage || null,
          retryCount: syncStatus?.retryCount || 0,
          maxRetries: syncStatus?.maxRetries || 3,
        },
        currentOperation: currentStats ? {
          startTime: currentStats.startTime.toISOString(),
          duration: currentStats.duration || null,
          episodesProcessed: currentStats.episodesProcessed,
          episodesCreated: currentStats.episodesCreated,
          episodesUpdated: currentStats.episodesUpdated,
          episodesSkipped: currentStats.episodesSkipped,
          errorCount: currentStats.errors.length,
        } : null,
        youtube: {
          channelId: apiStats.channelId,
          retryConfig: apiStats.retryConfig,
          quota: quotaInfo ? {
            dailyLimit: quotaInfo.dailyLimit,
            used: quotaInfo.used,
            remaining: quotaInfo.remaining,
            resetTime: quotaInfo.resetTime.toISOString(),
          } : null,
        },
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Error fetching sync statistics:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch sync statistics',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
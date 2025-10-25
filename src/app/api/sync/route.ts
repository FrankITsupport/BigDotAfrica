import { NextRequest, NextResponse } from 'next/server';
import { episodeSyncService } from '@/lib/sync-service';
import { transformSyncStatusForAPI } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  try {
    // Parse request body for sync options
    const body = await request.json().catch(() => ({}));
    const { 
      maxResults = 50, 
      forceFullSync = false,
      batchSize = 10 
    } = body;

    // Validate parameters
    if (maxResults < 1 || maxResults > 50) {
      return NextResponse.json(
        { error: 'maxResults must be between 1 and 50' },
        { status: 400 }
      );
    }

    if (batchSize < 1 || batchSize > 20) {
      return NextResponse.json(
        { error: 'batchSize must be between 1 and 20' },
        { status: 400 }
      );
    }

    // Trigger manual sync
    const result = await episodeSyncService.triggerManualSync({
      maxResults,
      forceFullSync,
      batchSize,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: `Sync completed: ${result.newEpisodes} new, ${result.updatedEpisodes} updated`,
    });

  } catch (error) {
    console.error('Sync API error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown sync error';
    
    // Return appropriate error status
    let status = 500;
    if (errorMessage.includes('already running') || errorMessage.includes('already in progress')) {
      status = 409; // Conflict
    } else if (errorMessage.includes('wait') && errorMessage.includes('minutes')) {
      status = 429; // Too Many Requests
    } else if (errorMessage.includes('quota exceeded')) {
      status = 429; // Too Many Requests
    }

    return NextResponse.json(
      { 
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status }
    );
  }
}

export async function GET() {
  try {
    const syncStatus = await episodeSyncService.getSyncStatus();
    const currentStats = episodeSyncService.getCurrentStats();
    const isRunning = episodeSyncService.isCurrentlyRunning();
    
    // Transform dates to ISO strings for JSON response
    const responseData = syncStatus ? transformSyncStatusForAPI(syncStatus) : {
      _id: 'sync_status',
      status: 'idle' as const,
      episodeCount: 0,
      lastSyncAt: null,
      nextSyncAt: null,
    };

    return NextResponse.json({
      success: true,
      data: {
        ...responseData,
        isRunning,
        currentStats: currentStats ? {
          ...currentStats,
          startTime: currentStats.startTime.toISOString(),
          endTime: currentStats.endTime?.toISOString(),
          errors: currentStats.errors.map(error => ({
            ...error,
            timestamp: error.timestamp.toISOString(),
          })),
        } : null,
      },
    });
  } catch (error) {
    console.error('Error fetching sync status:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch sync status',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
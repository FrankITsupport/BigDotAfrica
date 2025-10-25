import { NextRequest, NextResponse } from 'next/server';
import { episodeSyncService } from '@/lib/sync-service';
import { syncStatusRepository } from '@/lib/repositories';

// This endpoint will be called by external cron services (like Vercel Cron or GitHub Actions)
// or can be used for manual triggering of scheduled syncs
export async function POST(request: NextRequest) {
  try {
    // Verify the request is authorized (optional: add API key validation)
    const authHeader = request.headers.get('authorization');
    const expectedToken = process.env.CRON_SECRET || 'default-cron-secret';
    
    if (authHeader !== `Bearer ${expectedToken}`) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Unauthorized',
          timestamp: new Date().toISOString(),
        },
        { status: 401 }
      );
    }

    console.log('Cron sync job triggered');

    // Check if sync is due
    const isDue = await syncStatusRepository.isSyncDue();
    if (!isDue) {
      const status = await syncStatusRepository.getCurrentStatus();
      return NextResponse.json({
        success: true,
        message: 'Sync not due yet',
        data: {
          nextSyncAt: status?.nextSyncAt?.toISOString(),
          lastSyncAt: status?.lastSyncAt?.toISOString(),
        },
        timestamp: new Date().toISOString(),
      });
    }

    // Perform incremental sync
    const result = await episodeSyncService.incrementalSync();

    return NextResponse.json({
      success: true,
      message: 'Scheduled sync completed successfully',
      data: result,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Cron sync job failed:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// GET method to check sync status and schedule
export async function GET() {
  try {
    const syncStatus = await syncStatusRepository.getCurrentStatus();
    const isDue = await syncStatusRepository.isSyncDue();
    const isRunning = episodeSyncService.isCurrentlyRunning();

    return NextResponse.json({
      success: true,
      data: {
        status: syncStatus?.status || 'unknown',
        isRunning,
        isDue,
        lastSyncAt: syncStatus?.lastSyncAt?.toISOString() || null,
        nextSyncAt: syncStatus?.nextSyncAt?.toISOString() || null,
        episodeCount: syncStatus?.episodeCount || 0,
        errorMessage: syncStatus?.errorMessage || null,
      },
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error checking cron sync status:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check sync status',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
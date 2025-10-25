import { NextResponse } from 'next/server';
import { episodeSyncService } from '@/lib/sync-service';

export async function POST() {
  try {
    console.log('Triggering incremental sync...');
    
    const result = await episodeSyncService.incrementalSync();

    return NextResponse.json({
      success: true,
      data: result,
      message: `Incremental sync completed: ${result.newEpisodes} new, ${result.updatedEpisodes} updated`,
    });

  } catch (error) {
    console.error('Incremental sync error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown sync error';
    
    let status = 500;
    if (errorMessage.includes('already running')) {
      status = 409;
    } else if (errorMessage.includes('quota exceeded')) {
      status = 429;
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
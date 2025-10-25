import { NextResponse } from 'next/server';
import { episodeSyncService } from '@/lib/sync-service';

export async function POST() {
  try {
    console.log('Triggering full sync...');
    
    const result = await episodeSyncService.fullSync();

    return NextResponse.json({
      success: true,
      data: result,
      message: `Full sync completed: ${result.newEpisodes} new, ${result.updatedEpisodes} updated`,
    });

  } catch (error) {
    console.error('Full sync error:', error);
    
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
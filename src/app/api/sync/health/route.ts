import { NextResponse } from 'next/server';
import { episodeSyncService } from '@/lib/sync-service';

export async function GET() {
  try {
    const healthCheck = await episodeSyncService.healthCheck();

    return NextResponse.json({
      success: true,
      data: {
        ...healthCheck,
        lastSync: healthCheck.lastSync?.toISOString() || null,
        nextSync: healthCheck.nextSync?.toISOString() || null,
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Sync health check error:', error);
    
    return NextResponse.json(
      { 
        success: false,
        data: {
          healthy: false,
          errors: [error instanceof Error ? error.message : 'Health check failed'],
          timestamp: new Date().toISOString(),
        },
      },
      { status: 500 }
    );
  }
}
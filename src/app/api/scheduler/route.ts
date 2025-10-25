import { NextRequest, NextResponse } from 'next/server';
import { getScheduler } from '@/lib/scheduler';

export async function GET() {
  try {
    const scheduler = getScheduler();
    const status = scheduler.getStatus();

    return NextResponse.json({
      success: true,
      data: {
        ...status,
        environment: process.env.NODE_ENV,
        schedulerEnabled: process.env.ENABLE_SCHEDULER === 'true' || process.env.NODE_ENV === 'production',
      },
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error getting scheduler status:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get scheduler status',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, config } = body;

    const scheduler = getScheduler();

    switch (action) {
      case 'start':
        scheduler.start();
        return NextResponse.json({
          success: true,
          message: 'Scheduler started',
          data: scheduler.getStatus(),
          timestamp: new Date().toISOString(),
        });

      case 'stop':
        scheduler.stop();
        return NextResponse.json({
          success: true,
          message: 'Scheduler stopped',
          data: scheduler.getStatus(),
          timestamp: new Date().toISOString(),
        });

      case 'restart':
        scheduler.stop();
        scheduler.start();
        return NextResponse.json({
          success: true,
          message: 'Scheduler restarted',
          data: scheduler.getStatus(),
          timestamp: new Date().toISOString(),
        });

      case 'configure':
        if (config) {
          scheduler.updateConfig(config);
          return NextResponse.json({
            success: true,
            message: 'Scheduler configuration updated',
            data: scheduler.getStatus(),
            timestamp: new Date().toISOString(),
          });
        } else {
          return NextResponse.json(
            { 
              success: false,
              error: 'Configuration object is required',
              timestamp: new Date().toISOString(),
            },
            { status: 400 }
          );
        }

      default:
        return NextResponse.json(
          { 
            success: false,
            error: 'Invalid action. Supported actions: start, stop, restart, configure',
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Error managing scheduler:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to manage scheduler',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
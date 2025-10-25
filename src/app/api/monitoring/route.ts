import { NextRequest, NextResponse } from 'next/server';
import { syncMonitor } from '@/lib/sync-monitor';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAcknowledged = searchParams.get('includeAcknowledged') === 'true';
    const eventsLimit = parseInt(searchParams.get('eventsLimit') || '50');

    const [
      metrics,
      recentEvents,
      alerts,
      isHealthy
    ] = await Promise.all([
      syncMonitor.getMetrics(),
      syncMonitor.getRecentEvents(eventsLimit),
      syncMonitor.getActiveAlerts(),
      syncMonitor.isHealthy()
    ]);

    return NextResponse.json({
      success: true,
      data: {
        health: {
          status: isHealthy ? 'healthy' : 'unhealthy',
          isHealthy,
        },
        metrics: {
          ...metrics,
          lastSuccessfulSync: metrics.lastSuccessfulSync?.toISOString() || null,
          lastFailedSync: metrics.lastFailedSync?.toISOString() || null,
        },
        recentEvents: recentEvents.map((event: any) => ({
          ...event,
          timestamp: event.timestamp.toISOString(),
        })),
        alerts: alerts.map((alert: any) => ({
          ...alert,
          timestamp: alert.timestamp.toISOString(),
        })),
        summary: {
          totalAlerts: alerts.length,
          unacknowledgedAlerts: alerts.filter((a: any) => !a.acknowledged).length,
          recentErrors: syncMonitor.getErrorCount(new Date(Date.now() - 24 * 60 * 60 * 1000)),
        }
      },
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error fetching monitoring data:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch monitoring data',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, alertId } = body;

    switch (action) {
      case 'acknowledge_alert':
        if (!alertId) {
          return NextResponse.json(
            { 
              success: false,
              error: 'Alert ID is required',
              timestamp: new Date().toISOString(),
            },
            { status: 400 }
          );
        }

        const acknowledged = await syncMonitor.acknowledgeAlert(alertId);
        
        return NextResponse.json({
          success: acknowledged,
          message: acknowledged ? 'Alert acknowledged' : 'Alert not found or already acknowledged',
          timestamp: new Date().toISOString(),
        });

      case 'cleanup':
        const days = body.days || 30;
        await syncMonitor.cleanup(days);
        
        return NextResponse.json({
          success: true,
          message: `Cleanup completed for data older than ${days} days`,
          timestamp: new Date().toISOString(),
        });

      default:
        return NextResponse.json(
          { 
            success: false,
            error: 'Invalid action. Supported actions: acknowledge_alert, cleanup',
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Error processing monitoring action:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process monitoring action',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
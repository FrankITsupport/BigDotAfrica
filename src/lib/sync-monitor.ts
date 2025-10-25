// Sync Monitoring and Logging Service (Simplified for MySQL)

import { SyncEvent, SyncEventType } from '@/types';

export interface SyncMetrics {
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  averageSyncDuration: number;
  lastSuccessfulSync: Date | null;
  lastFailedSync: Date | null;
  errorRate: number;
  episodesAdded: number;
  episodesUpdated: number;
}

export interface SyncAlert {
  id: string;
  type: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  metadata?: Record<string, any>;
}

export class SyncMonitor {
  private events: SyncEvent[] = [];
  private alerts: SyncAlert[] = [];
  private maxEvents = 1000; // Keep last 1000 events in memory
  private maxAlerts = 100; // Keep last 100 alerts

  // Log a sync event
  async logEvent(event: SyncEvent): Promise<void> {
    try {
      // Add to in-memory storage
      this.events.unshift(event);
      if (this.events.length > this.maxEvents) {
        this.events = this.events.slice(0, this.maxEvents);
      }

      // For now, just log to console - we can add MySQL tables later if needed
      console.log(`[SYNC EVENT] ${event.type}: ${event.message}`, event.data);
      
      // Check for error patterns and create alerts
      if (event.type.includes('error') || event.type.includes('failed')) {
        await this.checkForAlerts(event);
      }

    } catch (error) {
      console.error('Failed to log sync event:', error);
      // Don't throw - logging failures shouldn't break sync
    }
  }

  // Get recent events
  async getRecentEvents(limit: number = 50): Promise<SyncEvent[]> {
    return this.events.slice(0, limit);
  }

  // Get sync metrics (simplified version)
  async getMetrics(since?: Date): Promise<SyncMetrics> {
    const sinceDate = since || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
    
    const recentEvents = this.events.filter(e => e.timestamp >= sinceDate);
    
    const totalSyncs = recentEvents.filter(e => e.type === 'sync_started').length;
    const successfulSyncs = recentEvents.filter(e => e.type === 'sync_completed').length;
    const failedSyncs = recentEvents.filter(e => e.type === 'sync_failed').length;
    
    const lastSuccessfulSync = recentEvents
      .filter(e => e.type === 'sync_completed')
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]?.timestamp || null;
    
    const lastFailedSync = recentEvents
      .filter(e => e.type === 'sync_failed')
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]?.timestamp || null;
    
    const errorRate = totalSyncs > 0 ? (failedSyncs / totalSyncs) * 100 : 0;
    
    const episodesAdded = recentEvents.filter(e => e.type === 'episode_added').length;
    const episodesUpdated = recentEvents.filter(e => e.type === 'episode_updated').length;

    return {
      totalSyncs,
      successfulSyncs,
      failedSyncs,
      averageSyncDuration: 0, // Would need duration tracking
      lastSuccessfulSync,
      lastFailedSync,
      errorRate,
      episodesAdded,
      episodesUpdated,
    };
  }

  // Check for patterns that should trigger alerts
  private async checkForAlerts(event: SyncEvent): Promise<void> {
    try {
      // Check for repeated failures in the last hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentFailures = this.events.filter(e => 
        e.timestamp >= oneHourAgo && 
        ['sync_failed', 'api_error', 'database_error'].includes(e.type)
      ).length;

      if (recentFailures >= 3) {
        await this.createAlert({
          type: 'error',
          title: 'Repeated Sync Failures',
          message: `${recentFailures} sync failures in the last hour`,
          metadata: { failureCount: recentFailures, lastError: event.message }
        });
      }

      // Check for quota exceeded errors
      if (event.message.toLowerCase().includes('quota') || 
          event.message.toLowerCase().includes('rate limit')) {
        await this.createAlert({
          type: 'warning',
          title: 'API Quota/Rate Limit Hit',
          message: event.message,
          metadata: { eventType: event.type }
        });
      }

    } catch (error) {
      console.error('Failed to check for alerts:', error);
    }
  }

  // Create an alert
  async createAlert(alert: Omit<SyncAlert, 'id' | 'timestamp' | 'acknowledged'>): Promise<void> {
    try {
      const newAlert: SyncAlert = {
        ...alert,
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        acknowledged: false,
      };

      // Add to in-memory storage
      this.alerts.unshift(newAlert);
      if (this.alerts.length > this.maxAlerts) {
        this.alerts = this.alerts.slice(0, this.maxAlerts);
      }

      console.warn(`[SYNC ALERT] ${newAlert.type.toUpperCase()}: ${newAlert.title} - ${newAlert.message}`);

    } catch (error) {
      console.error('Failed to create alert:', error);
    }
  }

  // Get active alerts
  async getActiveAlerts(): Promise<SyncAlert[]> {
    return this.alerts.filter(alert => !alert.acknowledged);
  }

  // Acknowledge an alert
  async acknowledgeAlert(alertId: string): Promise<boolean> {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      return true;
    }
    return false;
  }

  // Clean up old events and alerts (simplified)
  async cleanup(retentionDays: number = 30): Promise<void> {
    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
    
    this.events = this.events.filter(e => e.timestamp >= cutoffDate);
    this.alerts = this.alerts.filter(a => a.timestamp >= cutoffDate);
    
    console.log(`Cleaned up sync events and alerts older than ${retentionDays} days`);
  }

  // Check if sync monitoring is healthy
  isHealthy(): boolean {
    const recentEvents = this.events.slice(0, 10);
    const recentErrors = recentEvents.filter(e => 
      e.type.includes('error') || e.type.includes('failed')
    );
    
    // Consider unhealthy if more than 50% of recent events are errors
    return recentErrors.length < recentEvents.length * 0.5;
  }

  // Get error count since a specific date
  getErrorCount(since: Date = new Date(Date.now() - 24 * 60 * 60 * 1000)): number {
    return this.events.filter(e => 
      e.timestamp >= since && (e.type.includes('error') || e.type.includes('failed'))
    ).length;
  }
}

// Export singleton instance
export const syncMonitor = new SyncMonitor();
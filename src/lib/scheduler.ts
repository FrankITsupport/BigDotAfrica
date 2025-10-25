// Background Sync Scheduler Service

import { episodeSyncService } from './sync-service';
import { syncStatusRepository } from './repositories';

export interface SchedulerConfig {
  intervalMinutes: number;
  enableAutoSync: boolean;
  maxRetries: number;
  retryDelayMinutes: number;
}

export class SyncScheduler {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private config: SchedulerConfig;

  constructor(config: SchedulerConfig = {
    intervalMinutes: 15,
    enableAutoSync: true,
    maxRetries: 3,
    retryDelayMinutes: 5,
  }) {
    this.config = config;
  }

  // Start the scheduler
  start(): void {
    if (this.isRunning) {
      console.log('Scheduler is already running');
      return;
    }

    if (!this.config.enableAutoSync) {
      console.log('Auto sync is disabled');
      return;
    }

    console.log(`Starting sync scheduler with ${this.config.intervalMinutes} minute intervals`);
    
    this.isRunning = true;
    
    // Run initial sync check
    this.checkAndSync();
    
    // Set up recurring sync checks
    this.intervalId = setInterval(() => {
      this.checkAndSync();
    }, this.config.intervalMinutes * 60 * 1000);
  }

  // Stop the scheduler
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('Sync scheduler stopped');
  }

  // Check if sync is needed and perform it
  private async checkAndSync(): Promise<void> {
    try {
      console.log('Checking if sync is due...');
      
      // Check if sync is due
      const isDue = await syncStatusRepository.isSyncDue();
      if (!isDue) {
        const status = await syncStatusRepository.getCurrentStatus();
        console.log(`Sync not due yet. Next sync at: ${status?.nextSyncAt?.toISOString()}`);
        return;
      }

      // Check if sync is already running
      if (episodeSyncService.isCurrentlyRunning()) {
        console.log('Sync is already running, skipping...');
        return;
      }

      console.log('Sync is due, starting incremental sync...');
      
      // Perform incremental sync
      const result = await episodeSyncService.incrementalSync();
      
      console.log(`Scheduled sync completed: ${result.newEpisodes} new, ${result.updatedEpisodes} updated`);

    } catch (error) {
      console.error('Scheduled sync failed:', error);
      
      // Update sync status with error
      const errorMessage = error instanceof Error ? error.message : 'Unknown scheduler error';
      await syncStatusRepository.failSync(errorMessage).catch(err => {
        console.error('Failed to update sync status:', err);
      });
    }
  }

  // Get scheduler status
  getStatus(): {
    isRunning: boolean;
    config: SchedulerConfig;
    nextCheckIn?: number;
  } {
    const nextCheckIn = this.intervalId ? this.config.intervalMinutes * 60 * 1000 : undefined;
    
    return {
      isRunning: this.isRunning,
      config: this.config,
      nextCheckIn,
    };
  }

  // Update configuration
  updateConfig(newConfig: Partial<SchedulerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Restart if running and interval changed
    if (this.isRunning && newConfig.intervalMinutes) {
      this.stop();
      this.start();
    }
  }
}

// Singleton scheduler instance
let schedulerInstance: SyncScheduler | null = null;

export function getScheduler(): SyncScheduler {
  if (!schedulerInstance) {
    const config: SchedulerConfig = {
      intervalMinutes: parseInt(process.env.SYNC_INTERVAL_MINUTES || '15'),
      enableAutoSync: process.env.ENABLE_AUTO_SYNC !== 'false',
      maxRetries: parseInt(process.env.SYNC_MAX_RETRIES || '3'),
      retryDelayMinutes: parseInt(process.env.SYNC_RETRY_DELAY_MINUTES || '5'),
    };
    
    schedulerInstance = new SyncScheduler(config);
  }
  
  return schedulerInstance;
}

// Initialize scheduler (call this in your app startup)
export function initializeScheduler(): void {
  // Only run scheduler in production or when explicitly enabled
  const shouldRunScheduler = process.env.NODE_ENV === 'production' || 
                            process.env.ENABLE_SCHEDULER === 'true';
  
  if (!shouldRunScheduler) {
    console.log('Scheduler disabled in development mode');
    return;
  }

  const scheduler = getScheduler();
  scheduler.start();
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('Shutting down scheduler...');
    scheduler.stop();
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('Shutting down scheduler...');
    scheduler.stop();
    process.exit(0);
  });
}

// Vercel Cron Job Handler (for serverless environments)
export async function handleVercelCron(): Promise<{
  success: boolean;
  message: string;
  data?: any;
}> {
  try {
    console.log('Vercel cron job triggered');
    
    // Check if sync is due
    const isDue = await syncStatusRepository.isSyncDue();
    if (!isDue) {
      const status = await syncStatusRepository.getCurrentStatus();
      return {
        success: true,
        message: 'Sync not due yet',
        data: {
          nextSyncAt: status?.nextSyncAt?.toISOString(),
          lastSyncAt: status?.lastSyncAt?.toISOString(),
        },
      };
    }

    // Perform incremental sync
    const result = await episodeSyncService.incrementalSync();
    
    return {
      success: true,
      message: 'Vercel cron sync completed successfully',
      data: result,
    };

  } catch (error) {
    console.error('Vercel cron sync failed:', error);
    
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// GitHub Actions Handler (for CI/CD environments)
export async function handleGitHubAction(): Promise<void> {
  try {
    console.log('GitHub Actions sync triggered');
    
    const isDue = await syncStatusRepository.isSyncDue();
    if (!isDue) {
      console.log('Sync not due yet, skipping...');
      return;
    }

    const result = await episodeSyncService.incrementalSync();
    console.log(`GitHub Actions sync completed: ${result.newEpisodes} new, ${result.updatedEpisodes} updated`);

  } catch (error) {
    console.error('GitHub Actions sync failed:', error);
    process.exit(1); // Exit with error code for CI/CD
  }
}
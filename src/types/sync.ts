import type { Episode, ChannelInfo } from './episode';

// Re-export Episode and ChannelInfo from episode types
export type { Episode, ChannelInfo } from './episode';

// Sync Status for database storage
export interface SyncStatus {
  _id: string;
  lastSyncAt?: Date;
  nextSyncAt?: Date;
  episodeCount: number;
  status: 'idle' | 'syncing' | 'error';
  errorMessage?: string;
  syncDurationMs?: number;
  newEpisodesCount?: number;
  updatedEpisodesCount?: number;
  retryCount?: number;
  maxRetries?: number;
}

// Sync Status for API responses
export interface SyncStatusResponse {
  _id: string;
  lastSyncAt: string | null;
  nextSyncAt: string | null;
  episodeCount: number;
  status: 'idle' | 'syncing' | 'error';
  errorMessage?: string;
  syncDurationMs?: number;
  newEpisodesCount?: number;
  updatedEpisodesCount?: number;
  retryCount?: number;
  maxRetries?: number;
}

// Sync operation result
export interface SyncResult {
  success: boolean;
  newEpisodes: number;
  updatedEpisodes: number;
  totalEpisodes: number;
  duration: number;
  errors?: string[];
}

// Sync configuration
export interface SyncConfig {
  intervalMinutes: number;
  retryIntervalMinutes: number;
  maxRetries: number;
  batchSize: number;
  enableAutoSync: boolean;
}

// YouTube Sync Service interface
export interface YouTubeSyncService {
  fetchLatestEpisodes(maxResults?: number): Promise<Partial<Episode>[]>;
  syncNewEpisodes(): Promise<SyncResult>;
  getChannelInfo(): Promise<ChannelInfo>;
  getSyncStatus(): Promise<SyncStatus>;
  updateSyncStatus(status: Partial<SyncStatus>): Promise<void>;
}

// Sync event types for monitoring
export type SyncEventType = 
  | 'sync_started'
  | 'sync_completed'
  | 'sync_failed'
  | 'sync_retry'
  | 'episode_added'
  | 'episode_updated'
  | 'api_error'
  | 'database_error';

export interface SyncEvent {
  type: SyncEventType;
  timestamp: Date;
  message: string;
  data?: Record<string, any>;
  error?: Error;
}

// Sync monitoring interface
export interface SyncMonitor {
  logEvent(event: SyncEvent): void;
  getRecentEvents(limit?: number): SyncEvent[];
  getErrorCount(since?: Date): number;
  isHealthy(): boolean;
}
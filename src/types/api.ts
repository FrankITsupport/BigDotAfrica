// API Response Types

// Generic API response wrapper
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

// Error response structure
export interface ApiError {
  success: false;
  error: string;
  message?: string;
  code?: string;
  details?: Record<string, any>;
  timestamp: string;
}

// Success response structure
export interface ApiSuccess<T = any> {
  success: true;
  data: T;
  message?: string;
  timestamp: string;
}

// Pagination metadata
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Paginated API response
export interface PaginatedApiResponse<T> extends ApiSuccess<T[]> {
  pagination: PaginationMeta;
}

// Episodes API responses
export interface EpisodesListResponse extends PaginatedApiResponse<import('./episode').EpisodeResponse> {}

export interface EpisodeDetailResponse extends ApiSuccess<import('./episode').EpisodeResponse> {}

export interface EpisodeSearchResponse extends PaginatedApiResponse<import('./episode').EpisodeResponse> {
  query: string;
  searchTime: number;
}

// Sync API responses
export interface SyncTriggerResponse extends ApiSuccess<import('./sync').SyncResult> {}

export interface SyncStatusApiResponse extends ApiSuccess<import('./sync').SyncStatusResponse> {}

// Channel API responses
export interface ChannelInfoResponse extends ApiSuccess<import('./episode').ChannelInfo> {}

// Request types
export interface EpisodesListRequest {
  page?: number;
  limit?: number;
  sortBy?: 'publishedAt' | 'viewCount' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface EpisodeSearchRequest extends EpisodesListRequest {
  query: string;
  dateFrom?: string;
  dateTo?: string;
}

// HTTP method types
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

// API endpoint configuration
export interface ApiEndpoint {
  method: HttpMethod;
  path: string;
  requiresAuth?: boolean;
  rateLimit?: {
    requests: number;
    windowMs: number;
  };
}

// API client configuration
export interface ApiClientConfig {
  baseURL: string;
  timeout: number;
  retries: number;
  retryDelay: number;
  headers?: Record<string, string>;
}

// Request options
export interface RequestOptions {
  timeout?: number;
  retries?: number;
  headers?: Record<string, string>;
  params?: Record<string, any>;
  signal?: AbortSignal;
}

// Response interceptor types
export type ResponseInterceptor<T = any> = (response: T) => T | Promise<T>;
export type ErrorInterceptor = (error: any) => any | Promise<any>;

// API client interface
export interface ApiClient {
  get<T = any>(url: string, options?: RequestOptions): Promise<T>;
  post<T = any>(url: string, data?: any, options?: RequestOptions): Promise<T>;
  put<T = any>(url: string, data?: any, options?: RequestOptions): Promise<T>;
  delete<T = any>(url: string, options?: RequestOptions): Promise<T>;
  patch<T = any>(url: string, data?: any, options?: RequestOptions): Promise<T>;
}

// Validation error types
export interface ValidationError {
  field: string;
  message: string;
  code: string;
  value?: any;
}

export interface ValidationErrorResponse extends ApiError {
  errors: ValidationError[];
}

// Rate limiting types
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
  retryAfter?: number;
}

export interface RateLimitError extends ApiError {
  rateLimit: RateLimitInfo;
}

// Health check types
export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  services: {
    database: 'healthy' | 'unhealthy';
    youtube: 'healthy' | 'unhealthy';
    sync: 'healthy' | 'unhealthy';
  };
  metrics?: {
    totalEpisodes: number;
    lastSyncAt: string | null;
    syncStatus: string;
    errorRate: number;
  };
}
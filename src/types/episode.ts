// Core Episode interface for database storage
export interface Episode {
  _id: string;
  videoId: string;
  title: string;
  description: string;
  thumbnail: {
    default: string;
    medium: string;
    high: string;
    maxres?: string;
  };
  publishedAt: Date;
  duration: string;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  syncedAt: Date;
  isActive: boolean;
  tags?: string[];
  categoryId?: string;
}

// Episode data for API responses (with string dates for JSON serialization)
export interface EpisodeResponse {
  _id: string;
  videoId: string;
  title: string;
  description: string;
  thumbnail: {
    default: string;
    medium: string;
    high: string;
    maxres?: string;
  };
  publishedAt: string; // ISO string for API responses
  duration: string;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  syncedAt: string; // ISO string for API responses
  isActive: boolean;
  tags?: string[];
  categoryId?: string;
}

// Episode list item for display (minimal data)
export interface EpisodeListItem {
  _id: string;
  videoId: string;
  title: string;
  thumbnail: {
    medium: string;
    high: string;
  };
  publishedAt: string;
  duration: string;
  viewCount?: number;
}

// Component Props are now defined in components.ts

// Channel Information
export interface ChannelInfo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  subscriberCount: number;
  videoCount: number;
  customUrl?: string;
  publishedAt?: string;
  country?: string;
}

// Pagination types
export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationInfo;
}

// Search types
export interface SearchParams {
  query?: string;
  page?: number;
  limit?: number;
  sortBy?: 'publishedAt' | 'viewCount' | 'title';
  sortOrder?: 'asc' | 'desc';
  dateFrom?: string;
  dateTo?: string;
}
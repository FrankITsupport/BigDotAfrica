// YouTube Data API v3 Response Types

// Base YouTube API response structure
export interface YouTubeApiResponse<T> {
  kind: string;
  etag: string;
  nextPageToken?: string;
  prevPageToken?: string;
  pageInfo: {
    totalResults: number;
    resultsPerPage: number;
  };
  items: T[];
}

// YouTube Video Resource
export interface YouTubeVideo {
  kind: 'youtube#video';
  etag: string;
  id: string;
  snippet?: YouTubeVideoSnippet;
  contentDetails?: YouTubeVideoContentDetails;
  statistics?: YouTubeVideoStatistics;
  status?: YouTubeVideoStatus;
}

export interface YouTubeVideoSnippet {
  publishedAt: string;
  channelId: string;
  title: string;
  description: string;
  thumbnails: YouTubeThumbnails;
  channelTitle: string;
  tags?: string[];
  categoryId: string;
  liveBroadcastContent: 'none' | 'upcoming' | 'live';
  defaultLanguage?: string;
  defaultAudioLanguage?: string;
}

export interface YouTubeVideoContentDetails {
  duration: string; // ISO 8601 duration format (PT4M13S)
  dimension: '2d' | '3d';
  definition: 'hd' | 'sd';
  caption: 'true' | 'false';
  licensedContent: boolean;
  regionRestriction?: {
    allowed?: string[];
    blocked?: string[];
  };
}

export interface YouTubeVideoStatistics {
  viewCount: string;
  likeCount?: string;
  dislikeCount?: string;
  favoriteCount: string;
  commentCount?: string;
}

export interface YouTubeVideoStatus {
  uploadStatus: 'deleted' | 'failed' | 'processed' | 'rejected' | 'uploaded';
  privacyStatus: 'private' | 'public' | 'unlisted';
  license: 'youtube' | 'creativeCommon';
  embeddable: boolean;
  publicStatsViewable: boolean;
}

// YouTube Channel Resource
export interface YouTubeChannel {
  kind: 'youtube#channel';
  etag: string;
  id: string;
  snippet?: YouTubeChannelSnippet;
  contentDetails?: YouTubeChannelContentDetails;
  statistics?: YouTubeChannelStatistics;
  status?: YouTubeChannelStatus;
}

export interface YouTubeChannelSnippet {
  title: string;
  description: string;
  customUrl?: string;
  publishedAt: string;
  thumbnails: YouTubeThumbnails;
  defaultLanguage?: string;
  localized: {
    title: string;
    description: string;
  };
  country?: string;
}

export interface YouTubeChannelContentDetails {
  relatedPlaylists: {
    likes?: string;
    favorites?: string;
    uploads: string;
    watchHistory?: string;
    watchLater?: string;
  };
}

export interface YouTubeChannelStatistics {
  viewCount: string;
  subscriberCount: string;
  hiddenSubscriberCount: boolean;
  videoCount: string;
}

export interface YouTubeChannelStatus {
  privacyStatus: 'private' | 'public' | 'unlisted';
  isLinked: boolean;
  longUploadsStatus: 'allowed' | 'eligible' | 'disallowed';
}

// YouTube Playlist Item Resource (for uploads playlist)
export interface YouTubePlaylistItem {
  kind: 'youtube#playlistItem';
  etag: string;
  id: string;
  snippet?: YouTubePlaylistItemSnippet;
  contentDetails?: YouTubePlaylistItemContentDetails;
  status?: YouTubePlaylistItemStatus;
}

export interface YouTubePlaylistItemSnippet {
  publishedAt: string;
  channelId: string;
  title: string;
  description: string;
  thumbnails: YouTubeThumbnails;
  channelTitle: string;
  playlistId: string;
  position: number;
  resourceId: {
    kind: 'youtube#video';
    videoId: string;
  };
}

export interface YouTubePlaylistItemContentDetails {
  videoId: string;
  startAt?: string;
  endAt?: string;
  note?: string;
  videoPublishedAt: string;
}

export interface YouTubePlaylistItemStatus {
  privacyStatus: 'private' | 'public' | 'unlisted';
}

// YouTube Thumbnails
export interface YouTubeThumbnails {
  default?: YouTubeThumbnail;
  medium?: YouTubeThumbnail;
  high?: YouTubeThumbnail;
  standard?: YouTubeThumbnail;
  maxres?: YouTubeThumbnail;
}

export interface YouTubeThumbnail {
  url: string;
  width: number;
  height: number;
}

// YouTube Search Resource
export interface YouTubeSearchResult {
  kind: 'youtube#searchResult';
  etag: string;
  id: {
    kind: 'youtube#video' | 'youtube#channel' | 'youtube#playlist';
    videoId?: string;
    channelId?: string;
    playlistId?: string;
  };
  snippet: YouTubeSearchSnippet;
}

export interface YouTubeSearchSnippet {
  publishedAt: string;
  channelId: string;
  title: string;
  description: string;
  thumbnails: YouTubeThumbnails;
  channelTitle: string;
  liveBroadcastContent: 'none' | 'upcoming' | 'live';
}

// YouTube API Error Response
export interface YouTubeApiError {
  error: {
    code: number;
    message: string;
    errors: Array<{
      domain: string;
      reason: string;
      message: string;
      locationType?: string;
      location?: string;
    }>;
  };
}

// YouTube API Request Parameters
export interface YouTubeApiParams {
  part: string;
  key: string;
  [key: string]: string | number | boolean | undefined;
}

export interface YouTubeVideosParams extends YouTubeApiParams {
  id?: string;
  chart?: 'mostPopular';
  myRating?: 'like' | 'dislike';
  maxResults?: number;
  pageToken?: string;
  regionCode?: string;
  videoCategoryId?: string;
}

export interface YouTubeChannelsParams extends YouTubeApiParams {
  id?: string;
  forUsername?: string;
  mine?: boolean;
  maxResults?: number;
  pageToken?: string;
}

export interface YouTubePlaylistItemsParams extends YouTubeApiParams {
  playlistId: string;
  maxResults?: number;
  pageToken?: string;
}

export interface YouTubeSearchParams extends YouTubeApiParams {
  q?: string;
  channelId?: string;
  channelType?: 'any' | 'show';
  eventType?: 'completed' | 'live' | 'upcoming';
  maxResults?: number;
  order?: 'date' | 'rating' | 'relevance' | 'title' | 'videoCount' | 'viewCount';
  pageToken?: string;
  publishedAfter?: string;
  publishedBefore?: string;
  regionCode?: string;
  relevanceLanguage?: string;
  safeSearch?: 'moderate' | 'none' | 'strict';
  type?: 'channel' | 'playlist' | 'video';
  videoCategoryId?: string;
  videoDefinition?: 'any' | 'high' | 'standard';
  videoDimension?: 'any' | '2d' | '3d';
  videoDuration?: 'any' | 'long' | 'medium' | 'short';
  videoEmbeddable?: 'any' | 'true';
  videoLicense?: 'any' | 'creativeCommon' | 'youtube';
  videoSyndicated?: 'any' | 'true';
  videoType?: 'any' | 'episode' | 'movie';
}
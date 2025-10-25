import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';
import { Episode, ChannelInfo } from '@/types';
import type {
  YouTubeApiResponse,
  YouTubeVideo,
  YouTubeChannel,
  YouTubePlaylistItem,
  YouTubeApiError,
  YouTubeVideosParams,
  YouTubeChannelsParams,
  YouTubePlaylistItemsParams,
} from '@/types/youtube';

const YOUTUBE_API_BASE_URL = 'https://www.googleapis.com/youtube/v3';

// YouTube API Error Types
export class YouTubeAPIError extends Error {
  public code: number;
  public reason: string;
  public quotaExceeded: boolean;

  constructor(message: string, code: number = 500, reason: string = 'unknown') {
    super(message);
    this.name = 'YouTubeAPIError';
    this.code = code;
    this.reason = reason;
    this.quotaExceeded = reason === 'quotaExceeded';
  }
}

// Rate limiting and retry configuration
interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffFactor: number;
}

interface QuotaInfo {
  dailyLimit: number;
  used: number;
  remaining: number;
  resetTime: Date;
}

export class YouTubeAPI {
  private apiKey: string;
  private channelId: string;
  private httpClient: AxiosInstance;
  private retryConfig: RetryConfig;
  private quotaInfo: QuotaInfo | null = null;

  constructor(apiKey: string, channelId: string) {
    this.apiKey = apiKey;
    this.channelId = channelId;
    
    // Configure retry settings
    this.retryConfig = {
      maxRetries: 3,
      baseDelay: 1000, // 1 second
      maxDelay: 30000, // 30 seconds
      backoffFactor: 2,
    };

    // Create configured HTTP client
    this.httpClient = axios.create({
      baseURL: YOUTUBE_API_BASE_URL,
      timeout: 30000, // 30 seconds
      headers: {
        'User-Agent': 'PodcastWebsite/1.0',
        'Accept': 'application/json',
      },
    });

    // Add request interceptor for logging
    this.httpClient.interceptors.request.use(
      (config) => {
        console.log(`YouTube API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor for error handling
    this.httpClient.interceptors.response.use(
      (response) => {
        // Track quota usage if available in headers
        this.updateQuotaInfo(response.headers);
        return response;
      },
      (error) => {
        this.handleAPIError(error);
        return Promise.reject(error);
      }
    );
  }

  // Make API request with retry logic
  private async makeRequest<T>(
    endpoint: string,
    params: Record<string, any>,
    retryCount: number = 0
  ): Promise<T> {
    try {
      const config: AxiosRequestConfig = {
        params: {
          ...params,
          key: this.apiKey,
        },
      };

      const response = await this.httpClient.get<T>(endpoint, config);
      return response.data;
    } catch (error) {
      if (this.shouldRetry(error, retryCount)) {
        const delay = this.calculateRetryDelay(retryCount);
        console.log(`Retrying YouTube API request in ${delay}ms (attempt ${retryCount + 1}/${this.retryConfig.maxRetries})`);
        
        await this.sleep(delay);
        return this.makeRequest<T>(endpoint, params, retryCount + 1);
      }
      
      throw this.transformError(error);
    }
  }

  // Check if request should be retried
  private shouldRetry(error: any, retryCount: number): boolean {
    if (retryCount >= this.retryConfig.maxRetries) {
      return false;
    }

    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      
      // Retry on server errors and rate limits
      if (status && (status >= 500 || status === 429)) {
        return true;
      }
      
      // Retry on network errors
      if (!error.response) {
        return true;
      }
    }

    return false;
  }

  // Calculate exponential backoff delay
  private calculateRetryDelay(retryCount: number): number {
    const delay = this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffFactor, retryCount);
    return Math.min(delay, this.retryConfig.maxDelay);
  }

  // Sleep utility
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Transform axios error to YouTube API error
  private transformError(error: any): YouTubeAPIError {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<YouTubeApiError>;
      
      if (axiosError.response?.data?.error) {
        const apiError = axiosError.response.data.error;
        const firstError = apiError.errors[0];
        
        return new YouTubeAPIError(
          apiError.message || 'YouTube API error',
          apiError.code,
          firstError?.reason || 'unknown'
        );
      }
      
      if (axiosError.response?.status === 403) {
        return new YouTubeAPIError('YouTube API access forbidden - check API key', 403, 'forbidden');
      }
      
      if (axiosError.response?.status === 429) {
        return new YouTubeAPIError('YouTube API quota exceeded', 429, 'quotaExceeded');
      }
      
      return new YouTubeAPIError(
        axiosError.message || 'Network error',
        axiosError.response?.status || 500,
        'networkError'
      );
    }
    
    return new YouTubeAPIError(
      error.message || 'Unknown error',
      500,
      'unknown'
    );
  }

  // Handle API errors and update quota info
  private handleAPIError(error: AxiosError): void {
    if (error.response?.status === 403) {
      const errorData = error.response.data as YouTubeApiError;
      const quotaError = errorData?.error?.errors?.find(e => e.reason === 'quotaExceeded');
      
      if (quotaError) {
        console.error('YouTube API quota exceeded');
        // Update quota info to reflect exhaustion
        if (this.quotaInfo) {
          this.quotaInfo.remaining = 0;
        }
      }
    }
  }

  // Update quota information from response headers
  private updateQuotaInfo(headers: any): void {
    // YouTube API doesn't provide quota info in headers by default
    // This is a placeholder for potential future quota tracking
    const quotaUsed = headers['x-quota-used'];
    const quotaRemaining = headers['x-quota-remaining'];
    
    if (quotaUsed && quotaRemaining) {
      this.quotaInfo = {
        dailyLimit: 10000, // Default YouTube API quota
        used: parseInt(quotaUsed),
        remaining: parseInt(quotaRemaining),
        resetTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Reset in 24 hours
      };
    }
  }

  // Get channel information
  async getChannelInfo(): Promise<ChannelInfo> {
    try {
      const params: YouTubeChannelsParams = {
        part: 'snippet,statistics,contentDetails',
        id: this.channelId,
        key: this.apiKey,
      };

      const response = await this.makeRequest<YouTubeApiResponse<YouTubeChannel>>(
        '/channels',
        params
      );

      const channel = response.items[0];
      if (!channel) {
        throw new YouTubeAPIError(`Channel not found: ${this.channelId}`, 404, 'notFound');
      }

      return {
        id: channel.id,
        title: channel.snippet?.title || 'Unknown Channel',
        description: channel.snippet?.description || '',
        thumbnail: channel.snippet?.thumbnails?.high?.url || '',
        subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
        videoCount: parseInt(channel.statistics?.videoCount || '0'),
        customUrl: channel.snippet?.customUrl,
        publishedAt: channel.snippet?.publishedAt,
        country: channel.snippet?.country,
      };
    } catch (error) {
      console.error('Error fetching channel info:', error);
      throw error;
    }
  }

  // Get latest videos from channel
  async getLatestVideos(maxResults: number = 50, publishedAfter?: Date): Promise<Partial<Episode>[]> {
    try {
      // First, get the channel's uploads playlist ID
      const channelInfo = await this.getChannelInfo();
      const uploadsPlaylistId = await this.getUploadsPlaylistId();

      // Get videos from the uploads playlist
      const playlistItems = await this.getPlaylistItems(uploadsPlaylistId, maxResults, publishedAfter);
      
      if (playlistItems.length === 0) {
        return [];
      }

      // Get detailed video information
      const videoIds = playlistItems
        .map(item => item.snippet?.resourceId?.videoId)
        .filter((id): id is string => Boolean(id));
      const videos = await this.getVideoDetails(videoIds);

      return videos.map(video => this.transformVideoToEpisode(video));
    } catch (error) {
      console.error('Error fetching latest videos:', error);
      throw error;
    }
  }

  // Get uploads playlist ID for the channel
  private async getUploadsPlaylistId(): Promise<string> {
    const params: YouTubeChannelsParams = {
      part: 'contentDetails',
      id: this.channelId,
      key: this.apiKey,
    };

    const response = await this.makeRequest<YouTubeApiResponse<YouTubeChannel>>(
      '/channels',
      params
    );

    const uploadsPlaylistId = response.items[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsPlaylistId) {
      throw new YouTubeAPIError('Uploads playlist not found for channel', 404, 'notFound');
    }

    return uploadsPlaylistId;
  }

  // Get playlist items
  private async getPlaylistItems(
    playlistId: string,
    maxResults: number,
    publishedAfter?: Date
  ): Promise<YouTubePlaylistItem[]> {
    const params: YouTubePlaylistItemsParams = {
      part: 'snippet,contentDetails',
      playlistId,
      maxResults: Math.min(maxResults, 50), // YouTube API limit
      key: this.apiKey,
    };

    const response = await this.makeRequest<YouTubeApiResponse<YouTubePlaylistItem>>(
      '/playlistItems',
      params
    );

    let items = response.items;

    // Filter by publish date if specified
    if (publishedAfter) {
      items = items.filter(item => {
        const publishedAt = new Date(item.snippet?.publishedAt || 0);
        return publishedAt > publishedAfter;
      });
    }

    return items;
  }

  // Get detailed video information
  private async getVideoDetails(videoIds: string[]): Promise<YouTubeVideo[]> {
    if (videoIds.length === 0) {
      return [];
    }

    const params: YouTubeVideosParams = {
      part: 'snippet,contentDetails,statistics,status',
      id: videoIds.join(','),
      key: this.apiKey,
    };

    const response = await this.makeRequest<YouTubeApiResponse<YouTubeVideo>>(
      '/videos',
      params
    );

    // Filter out private or deleted videos
    return response.items.filter(video => 
      video.status?.privacyStatus === 'public' && 
      video.status?.uploadStatus === 'processed'
    );
  }

  // Transform YouTube video to Episode format
  private transformVideoToEpisode(video: YouTubeVideo): Partial<Episode> {
    const snippet = video.snippet;
    const statistics = video.statistics;
    const contentDetails = video.contentDetails;

    return {
      videoId: video.id,
      title: snippet?.title || 'Untitled',
      description: snippet?.description || '',
      thumbnail: {
        default: snippet?.thumbnails?.default?.url || '',
        medium: snippet?.thumbnails?.medium?.url || '',
        high: snippet?.thumbnails?.high?.url || '',
        maxres: snippet?.thumbnails?.maxres?.url,
      },
      publishedAt: new Date(snippet?.publishedAt || Date.now()),
      duration: contentDetails?.duration || 'PT0S',
      viewCount: parseInt(statistics?.viewCount || '0'),
      likeCount: parseInt(statistics?.likeCount || '0'),
      commentCount: parseInt(statistics?.commentCount || '0'),
      isActive: true,
      syncedAt: new Date(),
      tags: snippet?.tags || [],
      categoryId: snippet?.categoryId,
    };
  }

  // Get API quota information
  getQuotaInfo(): QuotaInfo | null {
    return this.quotaInfo;
  }

  // Check if API is healthy
  async checkHealth(): Promise<boolean> {
    try {
      await this.getChannelInfo();
      return true;
    } catch (error) {
      console.error('YouTube API health check failed:', error);
      return false;
    }
  }

  // Get API statistics
  getAPIStats(): {
    retryConfig: RetryConfig;
    quotaInfo: QuotaInfo | null;
    channelId: string;
  } {
    return {
      retryConfig: this.retryConfig,
      quotaInfo: this.quotaInfo,
      channelId: this.channelId,
    };
  }
}

// Create a singleton instance for server-side usage
export function createYouTubeAPI(): YouTubeAPI {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const channelId = process.env.YOUTUBE_CHANNEL_ID;

  if (!apiKey || !channelId) {
    throw new Error(
      'YouTube API configuration missing. Please set YOUTUBE_API_KEY and YOUTUBE_CHANNEL_ID environment variables.'
    );
  }

  return new YouTubeAPI(apiKey, channelId);
}

// Utility functions
export function isYouTubeAPIError(error: any): error is YouTubeAPIError {
  return error instanceof YouTubeAPIError;
}

export function isQuotaExceededError(error: any): boolean {
  return isYouTubeAPIError(error) && error.quotaExceeded;
}

// Export singleton instance
let youtubeAPIInstance: YouTubeAPI | null = null;

export function getYouTubeAPI(): YouTubeAPI {
  if (!youtubeAPIInstance) {
    youtubeAPIInstance = createYouTubeAPI();
  }
  return youtubeAPIInstance;
}
import { NextRequest, NextResponse } from 'next/server';
import { episodesRepository } from '@/lib/repositories';
import { transformEpisodeForAPI } from '@/lib/schemas';
import { episodeCache, CacheKeys, withCache, withTiming } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse and validate query parameters
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')));
    const sortBy = searchParams.get('sortBy') || 'publishedAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    // Validate sortBy parameter
    const validSortFields = ['publishedAt', 'viewCount', 'title', 'likeCount'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'publishedAt';

    // Validate sortOrder parameter
    const actualSortOrder = ['asc', 'desc'].includes(sortOrder) ? sortOrder : 'desc';

    console.log(`Fetching episodes: page=${page}, limit=${limit}, sortBy=${actualSortBy}, sortOrder=${actualSortOrder}`);

    // Generate cache key
    const cacheKey = CacheKeys.episodes(page, limit, actualSortBy, actualSortOrder);

    // Fetch episodes with caching and performance monitoring
    const result = await withCache(
      episodeCache,
      cacheKey,
      async () => {
        return await withTiming('episodes_fetch', async () => {
          return await episodesRepository.findActiveEpisodes(
            page,
            limit,
            actualSortBy,
            actualSortOrder
          );
        });
      },
      10 * 60 * 1000 // 10 minutes cache
    );

    // Transform episodes for API response (convert dates to ISO strings)
    const transformedEpisodes = (result as any).episodes.map((episode: any) => transformEpisodeForAPI(episode));

    const response = NextResponse.json({
      success: true,
      data: transformedEpisodes,
      pagination: {
        ...(result as any).pagination,
        hasNext: (result as any).pagination.hasNext,
        hasPrev: (result as any).pagination.hasPrev,
      },
      meta: {
        sortBy: actualSortBy,
        sortOrder: actualSortOrder,
        timestamp: new Date().toISOString(),
      },
    });

    // Add cache headers
    response.headers.set('Cache-Control', 'public, max-age=300, s-maxage=600'); // 5 min browser, 10 min CDN
    response.headers.set('ETag', `"episodes-${page}-${limit}-${actualSortBy}-${actualSortOrder}"`);

    return response;

  } catch (error) {
    console.error('Error fetching episodes:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch episodes';
    
    return NextResponse.json(
      { 
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
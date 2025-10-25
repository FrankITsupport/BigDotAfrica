import { NextRequest, NextResponse } from 'next/server';
import { episodesRepository } from '@/lib/repositories';
import { transformEpisodeForAPI } from '@/lib/schemas';
import { episodeCache, CacheKeys, withCache, withTiming } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse and validate limit parameter
    const limit = Math.min(20, Math.max(1, parseInt(searchParams.get('limit') || '10')));

    console.log(`Fetching latest ${limit} episodes`);

    // Generate cache key
    const cacheKey = CacheKeys.latestEpisodes(limit);

    // Fetch latest episodes with caching
    const episodes = await withCache(
      episodeCache,
      cacheKey,
      async () => {
        return await withTiming('latest_episodes_fetch', async () => {
          return await episodesRepository.findLatestEpisodes(limit);
        });
      },
      5 * 60 * 1000 // 5 minutes cache for latest episodes
    );

    // Transform episodes for API response
    const transformedEpisodes = (episodes as any[]).map((episode: any) => transformEpisodeForAPI(episode));

    const response = NextResponse.json({
      success: true,
      data: transformedEpisodes,
      meta: {
        count: transformedEpisodes.length,
        limit,
        timestamp: new Date().toISOString(),
      },
    });

    // Add cache headers
    response.headers.set('Cache-Control', 'public, max-age=300, s-maxage=600'); // 5 min browser, 10 min CDN
    response.headers.set('ETag', `"latest-${limit}"`);

    return response;

  } catch (error) {
    console.error('Error fetching latest episodes:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch latest episodes';
    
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
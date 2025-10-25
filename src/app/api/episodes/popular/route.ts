import { NextRequest, NextResponse } from 'next/server';
import { episodesRepository } from '@/lib/repositories';
import { transformEpisodeForAPI } from '@/lib/schemas';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse and validate limit parameter
    const limit = Math.min(20, Math.max(1, parseInt(searchParams.get('limit') || '10')));

    console.log(`Fetching top ${limit} popular episodes`);

    // Fetch popular episodes (sorted by view count)
    const episodes = await episodesRepository.findPopularEpisodes(limit);

    // Transform episodes for API response
    const transformedEpisodes = episodes.map(episode => transformEpisodeForAPI(episode));

    return NextResponse.json({
      success: true,
      data: transformedEpisodes,
      meta: {
        count: transformedEpisodes.length,
        limit,
        sortedBy: 'viewCount',
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Error fetching popular episodes:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch popular episodes';
    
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
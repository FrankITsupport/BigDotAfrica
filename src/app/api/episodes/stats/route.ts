import { NextResponse } from 'next/server';
import { episodesRepository } from '@/lib/repositories';
import { transformEpisodeForAPI } from '@/lib/schemas';

export async function GET() {
  try {
    console.log('Fetching episode statistics');

    // Get episode statistics
    const stats = await episodesRepository.getStatistics();

    // Transform latest episode for API response if it exists
    const latestEpisode = stats.latestEpisode ? transformEpisodeForAPI(stats.latestEpisode) : null;

    return NextResponse.json({
      success: true,
      data: {
        totalEpisodes: stats.total,
        activeEpisodes: stats.active,
        inactiveEpisodes: stats.inactive,
        totalViews: stats.totalViews,
        averageViews: stats.averageViews,
        latestEpisode,
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Error fetching episode statistics:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch episode statistics';
    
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
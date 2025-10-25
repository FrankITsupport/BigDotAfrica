import { NextRequest, NextResponse } from 'next/server';
import { episodesRepository } from '@/lib/repositories';
import { transformEpisodeForAPI } from '@/lib/schemas';
import { episodeCache, CacheKeys, withCache, withTiming } from '@/lib/cache';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Episode ID is required',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    console.log(`Fetching episode: ${id}`);

    // Generate cache key
    const cacheKey = CacheKeys.episode(id);

    // Fetch episode with caching and performance monitoring
    const episode = await withCache(
      episodeCache,
      cacheKey,
      async () => {
        return await withTiming('episode_fetch', async () => {
          // Try to find by videoId first (most common case)
          let ep = await episodesRepository.findByVideoId(id);
          
          // If not found by videoId, try by _id
          if (!ep) {
            ep = await episodesRepository.findById(id);
          }
          
          return ep;
        });
      },
      15 * 60 * 1000 // 15 minutes cache for individual episodes
    );

    if (!episode) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Episode not found',
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    // Check if episode is active
    if (!(episode as any)?.isActive) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Episode is not available',
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    // Transform episode for API response
    const transformedEpisode = transformEpisodeForAPI(episode as any);

    const response = NextResponse.json({
      success: true,
      data: transformedEpisode,
      meta: {
        timestamp: new Date().toISOString(),
      },
    });

    // Add cache headers for individual episodes (longer cache)
    response.headers.set('Cache-Control', 'public, max-age=900, s-maxage=1800'); // 15 min browser, 30 min CDN
    response.headers.set('ETag', `"episode-${id}"`);

    return response;

  } catch (error) {
    console.error('Error fetching episode:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch episode';
    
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

// Optional: Add PUT method for updating episodes (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Episode ID is required',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { isActive } = body;

    // For now, only allow updating isActive status
    if (typeof isActive !== 'boolean') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Only isActive field can be updated',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    console.log(`Updating episode ${id}: isActive=${isActive}`);

    // Find episode first
    let episode = await episodesRepository.findByVideoId(id);
    if (!episode) {
      episode = await episodesRepository.findById(id);
    }

    if (!episode) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Episode not found',
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    // Update episode
    const updated = await episodesRepository.updateOne(
      { videoId: episode.videoId },
      { 
        $set: { 
          isActive,
          syncedAt: new Date(),
        }
      }
    );

    if (!updated) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Failed to update episode',
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }

    // Fetch updated episode
    const updatedEpisode = await episodesRepository.findByVideoId(episode.videoId);
    const transformedEpisode = updatedEpisode ? transformEpisodeForAPI(updatedEpisode) : null;

    return NextResponse.json({
      success: true,
      data: transformedEpisode,
      message: `Episode ${isActive ? 'activated' : 'deactivated'} successfully`,
      meta: {
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Error updating episode:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to update episode';
    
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
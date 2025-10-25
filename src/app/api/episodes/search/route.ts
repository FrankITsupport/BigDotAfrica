import { NextRequest, NextResponse } from 'next/server';
import { episodesRepository } from '@/lib/repositories';
import { transformEpisodeForAPI } from '@/lib/schemas';
import { SearchParams } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse and validate query parameters
    const query = searchParams.get('q') || searchParams.get('query') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')));
    const sortBy = searchParams.get('sortBy') || 'publishedAt';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    // Validate required query parameter
    if (!query.trim()) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Search query is required. Use "q" or "query" parameter.',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Validate query length
    if (query.length < 2) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Search query must be at least 2 characters long',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    if (query.length > 100) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Search query must be less than 100 characters',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Validate date parameters
    let parsedDateFrom: Date | undefined;
    let parsedDateTo: Date | undefined;

    if (dateFrom) {
      parsedDateFrom = new Date(dateFrom);
      if (isNaN(parsedDateFrom.getTime())) {
        return NextResponse.json(
          { 
            success: false,
            error: 'Invalid dateFrom format. Use ISO 8601 format (YYYY-MM-DD)',
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        );
      }
    }

    if (dateTo) {
      parsedDateTo = new Date(dateTo);
      if (isNaN(parsedDateTo.getTime())) {
        return NextResponse.json(
          { 
            success: false,
            error: 'Invalid dateTo format. Use ISO 8601 format (YYYY-MM-DD)',
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        );
      }
    }

    // Validate date range
    if (parsedDateFrom && parsedDateTo && parsedDateFrom > parsedDateTo) {
      return NextResponse.json(
        { 
          success: false,
          error: 'dateFrom must be before dateTo',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Validate sortBy parameter
    const validSortFields = ['publishedAt', 'viewCount', 'title', 'likeCount'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'publishedAt';

    // Validate sortOrder parameter
    const actualSortOrder = ['asc', 'desc'].includes(sortOrder) ? sortOrder : 'desc';

    console.log(`Searching episodes: query="${query}", page=${page}, limit=${limit}`);

    // Build search parameters
    const searchParameters: SearchParams = {
      query: query.trim(),
      page,
      limit,
      sortBy: actualSortBy as 'publishedAt' | 'viewCount' | 'title',
      sortOrder: actualSortOrder,
      dateFrom: parsedDateFrom?.toISOString(),
      dateTo: parsedDateTo?.toISOString(),
    };

    // Perform search
    const startTime = Date.now();
    const result = await episodesRepository.searchEpisodes(searchParameters);
    const searchTime = Date.now() - startTime;

    // Transform episodes for API response
    const transformedEpisodes = result.episodes.map(episode => transformEpisodeForAPI(episode));

    return NextResponse.json({
      success: true,
      data: transformedEpisodes,
      pagination: {
        ...result.pagination,
        hasNext: result.pagination.hasNext,
        hasPrev: result.pagination.hasPrev,
      },
      meta: {
        query: query.trim(),
        searchTime,
        sortBy: actualSortBy,
        sortOrder: actualSortOrder,
        dateFrom: parsedDateFrom?.toISOString() || null,
        dateTo: parsedDateTo?.toISOString() || null,
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Error searching episodes:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to search episodes';
    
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

// POST method for advanced search with request body
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const {
      query = '',
      page = 1,
      limit = 10,
      sortBy = 'publishedAt',
      sortOrder = 'desc',
      dateFrom,
      dateTo,
      tags = [],
      minViewCount,
      maxViewCount,
    } = body;

    // Validate required query parameter
    if (!query || typeof query !== 'string' || !query.trim()) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Search query is required',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Validate query length
    if (query.length < 2 || query.length > 100) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Search query must be between 2 and 100 characters',
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Validate pagination parameters
    const validatedPage = Math.max(1, parseInt(page));
    const validatedLimit = Math.min(50, Math.max(1, parseInt(limit)));

    // Validate sort parameters
    const validSortFields = ['publishedAt', 'viewCount', 'title', 'likeCount'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'publishedAt';
    const actualSortOrder = ['asc', 'desc'].includes(sortOrder) ? sortOrder : 'desc';

    console.log(`Advanced search: query="${query}", tags=${JSON.stringify(tags)}`);

    // Build search parameters
    const searchParameters: SearchParams = {
      query: query.trim(),
      page: validatedPage,
      limit: validatedLimit,
      sortBy: actualSortBy as 'publishedAt' | 'viewCount' | 'title',
      sortOrder: actualSortOrder,
      dateFrom,
      dateTo,
    };

    // Perform search
    const startTime = Date.now();
    const result = await episodesRepository.searchEpisodes(searchParameters);
    const searchTime = Date.now() - startTime;

    // Additional filtering for advanced search parameters
    let filteredEpisodes = result.episodes;

    // Filter by tags if provided
    if (tags && Array.isArray(tags) && tags.length > 0) {
      filteredEpisodes = filteredEpisodes.filter(episode => 
        episode.tags && episode.tags.some(tag => 
          tags.some(searchTag => 
            tag.toLowerCase().includes(searchTag.toLowerCase())
          )
        )
      );
    }

    // Filter by view count range if provided
    if (minViewCount !== undefined || maxViewCount !== undefined) {
      filteredEpisodes = filteredEpisodes.filter(episode => {
        const viewCount = episode.viewCount || 0;
        if (minViewCount !== undefined && viewCount < minViewCount) return false;
        if (maxViewCount !== undefined && viewCount > maxViewCount) return false;
        return true;
      });
    }

    // Transform episodes for API response
    const transformedEpisodes = filteredEpisodes.map(episode => transformEpisodeForAPI(episode));

    return NextResponse.json({
      success: true,
      data: transformedEpisodes,
      pagination: {
        ...result.pagination,
        total: filteredEpisodes.length, // Update total after filtering
        pages: Math.ceil(filteredEpisodes.length / validatedLimit),
      },
      meta: {
        query: query.trim(),
        searchTime,
        sortBy: actualSortBy,
        sortOrder: actualSortOrder,
        filters: {
          tags: tags || [],
          minViewCount,
          maxViewCount,
          dateFrom,
          dateTo,
        },
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Error in advanced search:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Failed to perform advanced search';
    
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
'use client';

import { useState, useCallback } from 'react';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import EpisodeList from '@/components/EpisodeList';
import SearchBar from '@/components/SearchBar';
import { EpisodeListItem, PaginationInfo } from '@/types';
import { api } from '@/lib/api';

interface EpisodesResponse {
  data: EpisodeListItem[];
  pagination: PaginationInfo;
}

// Fetch episodes with pagination
async function fetchEpisodes(
  page: number = 1,
  limit: number = 12,
  sortBy: string = 'publishedAt',
  sortOrder: string = 'desc'
): Promise<EpisodesResponse> {
  const response = await api.get('/api/episodes', {
    params: { page, limit, sortBy, sortOrder }
  });
  return response.data;
}

export default function EpisodesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'publishedAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Infinite query for episodes
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
  } = useInfiniteQuery({
    queryKey: ['episodes', sortBy, sortOrder],
    queryFn: ({ pageParam = 1 }) => fetchEpisodes(pageParam, 12, sortBy, sortOrder),
    getNextPageParam: (lastPage) => {
      const { pagination } = lastPage;
      return pagination.hasNext ? pagination.page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  // Flatten episodes from all pages
  const episodes = data?.pages.flatMap(page => page.data) || [];
  const totalEpisodes = data?.pages[0]?.pagination.total || 0;

  // Handle episode click
  const handleEpisodeClick = (episode: EpisodeListItem) => {
    router.push(`/episodes/${episode.videoId}`);
  };

  // Handle search
  const handleSearch = (query: string) => {
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  // Handle sort change
  const handleSortChange = (newSortBy: string, newSortOrder: string) => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    
    // Update URL params
    const params = new URLSearchParams(searchParams);
    params.set('sortBy', newSortBy);
    params.set('sortOrder', newSortOrder);
    router.push(`/episodes?${params.toString()}`);
  };

  // Load more episodes
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            All Episodes
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            Browse through all our podcast episodes. Use the search bar to find specific topics or episodes.
          </p>

          {/* Search Bar */}
          <div className="mb-6">
            <SearchBar
              placeholder="Search episodes by title or description..."
              onSearch={handleSearch}
              className="max-w-2xl"
            />
          </div>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            {/* Episode count */}
            <div className="text-sm text-gray-600">
              {isLoading ? (
                <div className="h-4 bg-gray-300 rounded w-32 animate-pulse"></div>
              ) : (
                <span>
                  Showing {episodes.length} of {totalEpisodes} episodes
                </span>
              )}
            </div>

            {/* Sort and view controls */}
            <div className="flex items-center space-x-4">
              {/* Sort dropdown */}
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Sort by:</label>
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [newSortBy, newSortOrder] = e.target.value.split('-');
                    handleSortChange(newSortBy, newSortOrder);
                  }}
                  className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="publishedAt-desc">Newest First</option>
                  <option value="publishedAt-asc">Oldest First</option>
                  <option value="viewCount-desc">Most Popular</option>
                  <option value="title-asc">Title A-Z</option>
                  <option value="title-desc">Title Z-A</option>
                </select>
              </div>

              {/* View mode toggle */}
              <div className="flex items-center border border-gray-300 rounded-md">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${
                    viewMode === 'grid'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:text-gray-800'
                  } transition-colors`}
                  aria-label="Grid view"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 3h7v7H3V3zm0 11h7v7H3v-7zm11-11h7v7h-7V3zm0 11h7v7h-7v-7z"/>
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${
                    viewMode === 'list'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:text-gray-800'
                  } transition-colors`}
                  aria-label="List view"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Episodes List */}
        <EpisodeList
          episodes={episodes}
          variant={viewMode}
          columns={viewMode === 'grid' ? 3 : 1}
          loading={isFetchingNextPage}
          error={error instanceof Error ? error.message : undefined}
          hasMore={hasNextPage}
          onLoadMore={handleLoadMore}
          onEpisodeClick={handleEpisodeClick}
          emptyMessage="No episodes found. Try adjusting your search or check back later."
          loadingCount={12}
        />

        {/* Loading state for initial load */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-video bg-gray-300 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-300 rounded mb-2"></div>
                <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                <div className="flex justify-between">
                  <div className="h-3 bg-gray-300 rounded w-16"></div>
                  <div className="h-3 bg-gray-300 rounded w-20"></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && episodes.length === 0 && (
          <div className="text-center py-12">
            <div className="text-red-500 text-4xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Failed to load episodes
            </h3>
            <p className="text-gray-600 mb-4">
              {error instanceof Error ? error.message : 'Something went wrong while loading episodes.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
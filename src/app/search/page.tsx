'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import EpisodeList from '@/components/EpisodeList';
import { AdvancedSearchBar } from '@/components/SearchBar';
import { EpisodeListItem, PaginationInfo } from '@/types';
import { api } from '@/lib/api';

interface SearchResponse {
  data: EpisodeListItem[];
  pagination: PaginationInfo;
  meta: {
    query: string;
    searchTime: number;
    sortBy: string;
    sortOrder: string;
    dateFrom?: string;
    dateTo?: string;
  };
}

// Search episodes
async function searchEpisodes(
  query: string,
  page: number = 1,
  limit: number = 12,
  sortBy: string = 'publishedAt',
  sortOrder: string = 'desc',
  dateFrom?: string,
  dateTo?: string
): Promise<SearchResponse> {
  const params: any = { q: query, page, limit, sortBy, sortOrder };
  if (dateFrom) params.dateFrom = dateFrom;
  if (dateTo) params.dateTo = dateTo;
  
  const response = await api.get('/api/episodes/search', { params });
  return response.data;
}

export default function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('publishedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Initialize search from URL params
  useEffect(() => {
    const urlQuery = searchParams.get('q');
    if (urlQuery) {
      setQuery(urlQuery);
      setHasSearched(true);
    }
  }, [searchParams]);

  // Search query
  const {
    data: searchResults,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['search', query, page, sortBy, sortOrder, dateFrom, dateTo],
    queryFn: () => searchEpisodes(query, page, 12, sortBy, sortOrder, dateFrom, dateTo),
    enabled: !!query.trim() && hasSearched,
  });

  // Handle search
  const handleSearch = useCallback((filters: any) => {
    const newQuery = filters.query || filters;
    
    if (typeof newQuery === 'string') {
      // Simple search
      setQuery(newQuery);
      setPage(1);
      setHasSearched(true);
      
      // Update URL
      const params = new URLSearchParams();
      if (newQuery.trim()) {
        params.set('q', newQuery.trim());
      }
      router.push(`/search?${params.toString()}`);
    } else {
      // Advanced search with filters
      setQuery(filters.query || '');
      setPage(1);
      setSortBy(filters.sortBy || 'publishedAt');
      setSortOrder(filters.sortOrder || 'desc');
      setDateFrom(filters.dateFrom || '');
      setDateTo(filters.dateTo || '');
      setHasSearched(true);
      
      // Update URL
      const params = new URLSearchParams();
      if (filters.query?.trim()) {
        params.set('q', filters.query.trim());
      }
      if (filters.sortBy && filters.sortBy !== 'publishedAt') {
        params.set('sortBy', filters.sortBy);
      }
      if (filters.sortOrder && filters.sortOrder !== 'desc') {
        params.set('sortOrder', filters.sortOrder);
      }
      if (filters.dateFrom) {
        params.set('dateFrom', filters.dateFrom);
      }
      if (filters.dateTo) {
        params.set('dateTo', filters.dateTo);
      }
      router.push(`/search?${params.toString()}`);
    }
  }, [router]);

  // Handle episode click
  const handleEpisodeClick = (episode: EpisodeListItem) => {
    router.push(`/episodes/${episode.videoId}`);
  };

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Clear search
  const handleClearSearch = () => {
    setQuery('');
    setPage(1);
    setSortBy('publishedAt');
    setSortOrder('desc');
    setDateFrom('');
    setDateTo('');
    setHasSearched(false);
    router.push('/search');
  };

  const episodes = searchResults?.data || [];
  const pagination = searchResults?.pagination;
  const searchMeta = searchResults?.meta;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Search Episodes
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            Find episodes by title, description, or use advanced filters to narrow down your search.
          </p>

          {/* Advanced Search Bar */}
          <AdvancedSearchBar
            onSearch={handleSearch}
            className="mb-6"
          />
        </div>

        {/* Search Results */}
        {hasSearched && (
          <div>
            {/* Search Info */}
            <div className="mb-6">
              {isLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="text-gray-600">Searching...</span>
                </div>
              ) : searchResults ? (
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <p className="text-gray-900 font-medium">
                      {pagination?.total || 0} results for "{searchMeta?.query}"
                    </p>
                    {searchMeta?.searchTime && (
                      <p className="text-sm text-gray-500">
                        Search completed in {searchMeta.searchTime}ms
                      </p>
                    )}
                  </div>
                  
                  <button
                    onClick={handleClearSearch}
                    className="text-sm text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    Clear search
                  </button>
                </div>
              ) : null}
            </div>

            {/* Results */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 9 }, (_, i) => (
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
            ) : error ? (
              <div className="text-center py-12">
                <div className="text-red-500 text-4xl mb-4">⚠️</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Search Failed
                </h3>
                <p className="text-gray-600 mb-4">
                  {error instanceof Error ? error.message : 'Something went wrong while searching.'}
                </p>
                <button
                  onClick={() => refetch()}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Try Again
                </button>
              </div>
            ) : episodes.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 text-4xl mb-4">🔍</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No Results Found
                </h3>
                <p className="text-gray-600 mb-4">
                  We couldn't find any episodes matching "{query}". Try different keywords or check your spelling.
                </p>
                <div className="space-y-2 text-sm text-gray-500">
                  <p>Suggestions:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Try broader or different keywords</li>
                    <li>Check your spelling</li>
                    <li>Use fewer words in your search</li>
                    <li>Try searching for topics instead of exact phrases</li>
                  </ul>
                </div>
              </div>
            ) : (
              <>
                <EpisodeList
                  episodes={episodes}
                  variant="grid"
                  columns={3}
                  loading={false}
                  onEpisodeClick={handleEpisodeClick}
                  emptyMessage="No episodes found for your search."
                />

                {/* Pagination */}
                {pagination && pagination.pages > 1 && (
                  <div className="mt-8 flex justify-center">
                    <nav className="flex items-center space-x-2">
                      {/* Previous button */}
                      <button
                        onClick={() => handlePageChange(page - 1)}
                        disabled={!pagination.hasPrev}
                        className={`px-3 py-2 rounded-md text-sm font-medium ${
                          pagination.hasPrev
                            ? 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                            : 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
                        }`}
                      >
                        Previous
                      </button>

                      {/* Page numbers */}
                      {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                        const pageNum = Math.max(1, Math.min(pagination.pages - 4, page - 2)) + i;
                        if (pageNum > pagination.pages) return null;
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            className={`px-3 py-2 rounded-md text-sm font-medium ${
                              pageNum === page
                                ? 'text-white bg-blue-600 border border-blue-600'
                                : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      {/* Next button */}
                      <button
                        onClick={() => handlePageChange(page + 1)}
                        disabled={!pagination.hasNext}
                        className={`px-3 py-2 rounded-md text-sm font-medium ${
                          pagination.hasNext
                            ? 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                            : 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
                        }`}
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* No search state */}
        {!hasSearched && (
          <div className="text-center py-16">
            <div className="text-gray-400 text-6xl mb-6">🔍</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Search Our Episodes
            </h2>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
              Use the search bar above to find episodes by title, description, or keywords. 
              You can also use advanced filters to narrow down your search by date and sorting options.
            </p>
            
            {/* Popular searches or suggestions could go here */}
            <div className="max-w-md mx-auto">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Popular Topics:</h3>
              <div className="flex flex-wrap gap-2 justify-center">
                {['Technology', 'Business', 'Health', 'Education', 'Entertainment'].map((topic) => (
                  <button
                    key={topic}
                    onClick={() => handleSearch(topic)}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
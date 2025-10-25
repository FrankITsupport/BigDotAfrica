'use client';

import { useEffect, useRef, useCallback } from 'react';
import { EpisodeListProps } from '@/types';
import EpisodeCard from './EpisodeCard';

export default function EpisodeList({
  episodes,
  variant = 'grid',
  columns = 3,
  hasMore = false,
  onLoadMore,
  onEpisodeClick,
  emptyMessage = 'No episodes found',
  loadingCount = 6,
  loading = false,
  error,
  className = '',
  'data-testid': testId,
}: EpisodeListProps) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Intersection Observer for infinite scroll
  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (loading) return;
    
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && onLoadMore) {
        onLoadMore();
      }
    }, {
      threshold: 0.1,
      rootMargin: '100px',
    });
    
    if (node) {
      observerRef.current.observe(node);
    }
  }, [loading, hasMore, onLoadMore]);

  // Cleanup observer on unmount
  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  // Grid column classes
  const getGridClasses = () => {
    const baseClasses = 'grid gap-6';
    switch (columns) {
      case 1:
        return `${baseClasses} grid-cols-1`;
      case 2:
        return `${baseClasses} grid-cols-1 md:grid-cols-2`;
      case 3:
        return `${baseClasses} grid-cols-1 md:grid-cols-2 lg:grid-cols-3`;
      case 4:
        return `${baseClasses} grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`;
      default:
        return `${baseClasses} grid-cols-1 md:grid-cols-2 lg:grid-cols-3`;
    }
  };

  // Render loading skeletons
  const renderLoadingSkeletons = () => {
    return Array.from({ length: loadingCount }, (_, index) => (
      <EpisodeCard
        key={`skeleton-${index}`}
        episode={{} as any}
        loading={true}
        variant={variant === 'list' ? 'compact' : 'default'}
      />
    ));
  };

  // Error state
  if (error && !loading && episodes.length === 0) {
    return (
      <div className={`episode-list-error ${className}`} data-testid={testId}>
        <div className="text-center py-12">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Failed to load episodes
          </h3>
          <p className="text-gray-600 mb-4">{error}</p>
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
      </div>
    );
  }

  // Empty state
  if (!loading && episodes.length === 0) {
    return (
      <div className={`episode-list-empty ${className}`} data-testid={testId}>
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">🎬</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Episodes Available
          </h3>
          <p className="text-gray-600">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  // List variant (compact cards)
  if (variant === 'list') {
    return (
      <div className={`episode-list-container ${className}`} data-testid={testId}>
        <div className="space-y-2">
          {episodes.map((episode, index) => (
            <div
              key={episode._id}
              ref={index === episodes.length - 1 ? lastElementRef : undefined}
            >
              <EpisodeCard
                episode={episode}
                variant="compact"
                onClick={onEpisodeClick}
              />
            </div>
          ))}
          
          {/* Loading skeletons for infinite scroll */}
          {loading && renderLoadingSkeletons()}
        </div>

        {/* Load more trigger for infinite scroll */}
        {hasMore && !loading && (
          <div ref={loadMoreRef} className="py-8 text-center">
            <div className="text-gray-500">Loading more episodes...</div>
          </div>
        )}

        {/* End of list indicator */}
        {!hasMore && episodes.length > 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">You've reached the end of the episodes</p>
          </div>
        )}
      </div>
    );
  }

  // Grid variant (default)
  return (
    <div className={`episode-list-container ${className}`} data-testid={testId}>
      <div className={getGridClasses()}>
        {episodes.map((episode, index) => (
          <div
            key={episode._id}
            ref={index === episodes.length - 1 ? lastElementRef : undefined}
          >
            <EpisodeCard
              episode={episode}
              variant="default"
              onClick={onEpisodeClick}
            />
          </div>
        ))}
        
        {/* Loading skeletons for infinite scroll */}
        {loading && renderLoadingSkeletons()}
      </div>

      {/* Load more button (alternative to infinite scroll) */}
      {hasMore && !loading && onLoadMore && (
        <div className="text-center mt-8">
          <button
            onClick={onLoadMore}
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
            Load More Episodes
          </button>
        </div>
      )}

      {/* Loading indicator */}
      {loading && episodes.length > 0 && (
        <div className="text-center py-8">
          <div className="inline-flex items-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-3"></div>
            <span className="text-gray-600">Loading more episodes...</span>
          </div>
        </div>
      )}

      {/* End of list indicator */}
      {!hasMore && episodes.length > 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">You've reached the end of the episodes</p>
        </div>
      )}
    </div>
  );
}

// Utility component for featured episode showcase
export function FeaturedEpisode({
  episode,
  onEpisodeClick,
  className = '',
}: {
  episode: any;
  onEpisodeClick?: (episode: any) => void;
  className?: string;
}) {
  return (
    <div className={`featured-episode ${className}`}>
      <EpisodeCard
        episode={episode}
        variant="featured"
        onClick={onEpisodeClick}
        showDescription={true}
      />
    </div>
  );
}
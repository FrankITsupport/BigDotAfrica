'use client';

import { useState } from 'react';
import Image from 'next/image';
import { EpisodeCardProps } from '@/types';

export default function EpisodeCard({
  episode,
  variant = 'default',
  showDescription = true,
  showDuration = true,
  showViewCount = true,
  showPublishDate = true,
  onClick,
  onThumbnailClick,
  loading = false,
  className = '',
  'data-testid': testId,
}: EpisodeCardProps) {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Format duration from ISO 8601 format (PT4M13S) to readable format
  const formatDuration = (duration: string): string => {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return duration;

    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Format view count to readable format
  const formatViewCount = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M views`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K views`;
    }
    return `${count} views`;
  };

  // Format publish date
  const formatPublishDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.ceil(diffDays / 30)} months ago`;
    return `${Math.ceil(diffDays / 365)} years ago`;
  };

  // Handle card click
  const handleCardClick = () => {
    if (!loading) {
      onClick?.(episode);
    }
  };

  // Handle thumbnail click
  const handleThumbnailClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!loading) {
      onThumbnailClick?.(episode);
    }
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className={`episode-card-skeleton ${className}`} data-testid={testId}>
        <div className="bg-white rounded-lg shadow-md overflow-hidden animate-pulse">
          <div className="aspect-video bg-gray-300"></div>
          <div className="p-4">
            <div className="h-4 bg-gray-300 rounded mb-2"></div>
            <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
            <div className="flex justify-between items-center">
              <div className="h-3 bg-gray-300 rounded w-16"></div>
              <div className="h-3 bg-gray-300 rounded w-20"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Compact variant
  if (variant === 'compact') {
    return (
      <div 
        className={`episode-card-compact ${className} cursor-pointer hover:bg-gray-50 transition-colors`}
        onClick={handleCardClick}
        data-testid={testId}
      >
        <div className="flex items-center space-x-4 p-4">
          {/* Thumbnail */}
          <div className="relative flex-shrink-0">
            <div className="w-20 h-12 bg-gray-200 rounded overflow-hidden">
              {!imageError ? (
                <Image
                  src={episode.thumbnail.medium}
                  alt={episode.title}
                  width={80}
                  height={48}
                  className="w-full h-full object-cover"
                  onLoad={() => setImageLoading(false)}
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-300">
                  <svg className="w-6 h-6 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                </div>
              )}
            </div>
            {showDuration && (
              <div className="absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 rounded">
                {formatDuration(episode.duration)}
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium text-gray-900 truncate">
              {episode.title}
            </h3>
            <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
              {showPublishDate && (
                <span>{formatPublishDate(episode.publishedAt)}</span>
              )}
              {showViewCount && episode.viewCount && (
                <>
                  <span>•</span>
                  <span>{formatViewCount(episode.viewCount)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Featured variant
  if (variant === 'featured') {
    return (
      <div 
        className={`episode-card-featured ${className} cursor-pointer group`}
        onClick={handleCardClick}
        data-testid={testId}
      >
        <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
          {/* Thumbnail */}
          <div className="relative aspect-video bg-gray-200">
            {!imageError ? (
              <Image
                src={episode.thumbnail.high}
                alt={episode.title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                onLoad={() => setImageLoading(false)}
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-300">
                <svg className="w-12 h-12 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              </div>
            )}
            
            {/* Play button overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300">
              <div className="w-16 h-16 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all duration-300">
                <svg className="w-6 h-6 text-gray-800 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z"/>
                </svg>
              </div>
            </div>

            {/* Duration badge */}
            {showDuration && (
              <div className="absolute bottom-3 right-3 bg-black bg-opacity-75 text-white text-sm px-2 py-1 rounded">
                {formatDuration(episode.duration)}
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
              {episode.title}
            </h2>
            
            <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
              {showPublishDate && (
                <span>{formatPublishDate(episode.publishedAt)}</span>
              )}
              {showViewCount && episode.viewCount && (
                <span>{formatViewCount(episode.viewCount)}</span>
              )}
            </div>

            <button
              onClick={handleThumbnailClick}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Watch Episode
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default variant
  return (
    <div 
      className={`episode-card ${className} cursor-pointer group`}
      onClick={handleCardClick}
      data-testid={testId}
    >
      <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-200">
        {/* Thumbnail */}
        <div className="relative aspect-video bg-gray-200">
          {!imageError ? (
            <Image
              src={episode.thumbnail.medium}
              alt={episode.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-200"
              onLoad={() => setImageLoading(false)}
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-300">
              <svg className="w-8 h-8 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
          )}
          
          {/* Duration badge */}
          {showDuration && (
            <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
              {formatDuration(episode.duration)}
            </div>
          )}

          {/* Play button overlay */}
          <div 
            className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200"
            onClick={handleThumbnailClick}
          >
            <div className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all duration-200">
              <svg className="w-5 h-5 text-gray-800 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
            {episode.title}
          </h3>
          
          <div className="flex items-center justify-between text-sm text-gray-600">
            {showPublishDate && (
              <span>{formatPublishDate(episode.publishedAt)}</span>
            )}
            {showViewCount && episode.viewCount && (
              <span>{formatViewCount(episode.viewCount)}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
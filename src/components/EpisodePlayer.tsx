'use client';

import { useState, useEffect, useRef } from 'react';
import { EpisodePlayerProps } from '@/types';
import { a11yManager, AriaUtils } from '@/lib/accessibility';

export default function EpisodePlayer({
  videoId,
  title,
  autoplay = false,
  width = '100%',
  height = 315,
  controls = true,
  modestbranding = true,
  rel = false,
  showinfo = false,
  onReady,
  onPlay,
  onPause,
  onEnd,
  onError,
  onStateChange,
  className = '',
  'data-testid': testId,
}: EpisodePlayerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const playerId = useRef(AriaUtils.generateId('episode-player'));

  // YouTube player states
  const PLAYER_STATES = {
    UNSTARTED: -1,
    ENDED: 0,
    PLAYING: 1,
    PAUSED: 2,
    BUFFERING: 3,
    CUED: 5,
  };

  // Build YouTube embed URL with parameters
  const buildEmbedUrl = () => {
    const baseUrl = `https://www.youtube.com/embed/${videoId}`;
    const params = new URLSearchParams({
      autoplay: autoplay ? '1' : '0',
      controls: controls ? '1' : '0',
      modestbranding: modestbranding ? '1' : '0',
      rel: rel ? '1' : '0',
      showinfo: showinfo ? '1' : '0',
      enablejsapi: '1', // Enable JavaScript API for event handling
      origin: typeof window !== 'undefined' ? window.location.origin : '',
    });

    return `${baseUrl}?${params.toString()}`;
  };

  // Handle iframe load
  const handleIframeLoad = () => {
    setIsLoading(false);
    setHasError(false);
    a11yManager.announce(`Video player loaded for ${title}`);
    onReady?.();
  };

  // Handle iframe error
  const handleIframeError = () => {
    setIsLoading(false);
    setHasError(true);
    const error = 'Failed to load video player';
    setErrorMessage(error);
    a11yManager.announce(`Error: ${error}`, 'assertive');
    onError?.(error);
  };

  // YouTube API message handler
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only handle messages from YouTube
      if (event.origin !== 'https://www.youtube.com') return;

      try {
        const data = JSON.parse(event.data);
        
        if (data.event === 'video-progress') {
          // Handle video progress events
          return;
        }

        if (data.event === 'onStateChange') {
          const state = data.info;
          onStateChange?.(state);

          // Trigger specific event callbacks
          switch (state) {
            case PLAYER_STATES.PLAYING:
              onPlay?.();
              break;
            case PLAYER_STATES.PAUSED:
              onPause?.();
              break;
            case PLAYER_STATES.ENDED:
              onEnd?.();
              break;
          }
        }

        if (data.event === 'onError') {
          const errorCode = data.info;
          let errorMsg = 'Video playback error';
          
          switch (errorCode) {
            case 2:
              errorMsg = 'Invalid video ID';
              break;
            case 5:
              errorMsg = 'HTML5 player error';
              break;
            case 100:
              errorMsg = 'Video not found or private';
              break;
            case 101:
            case 150:
              errorMsg = 'Video not available for embedding';
              break;
          }
          
          setHasError(true);
          setErrorMessage(errorMsg);
          onError?.(errorMsg);
        }
      } catch (error) {
        // Ignore parsing errors for non-JSON messages
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onPlay, onPause, onEnd, onError, onStateChange]);

  // Reset state when videoId changes
  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    setErrorMessage('');
  }, [videoId]);

  // Validate videoId
  if (!videoId || typeof videoId !== 'string') {
    return (
      <div className={`episode-player-error ${className}`} data-testid={testId}>
        <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
          <div className="text-center">
            <div className="text-red-500 text-xl mb-2">⚠️</div>
            <p className="text-gray-600">Invalid video ID</p>
          </div>
        </div>
      </div>
    );
  }

  // YouTube video ID validation (11 characters, alphanumeric + _ -)
  const videoIdPattern = /^[a-zA-Z0-9_-]{11}$/;
  if (!videoIdPattern.test(videoId)) {
    return (
      <div className={`episode-player-error ${className}`} data-testid={testId}>
        <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
          <div className="text-center">
            <div className="text-red-500 text-xl mb-2">⚠️</div>
            <p className="text-gray-600">Invalid YouTube video ID format</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`episode-player ${className}`} 
      data-testid={testId}
      ref={playerContainerRef}
      role="region"
      aria-labelledby={`${playerId.current}-title`}
      aria-describedby={hasError ? `${playerId.current}-error` : undefined}
    >
      <div className="relative w-full">
        {/* Loading state */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-gray-600 text-sm">Loading video...</p>
            </div>
          </div>
        )}

        {/* Error state */}
        {hasError && (
          <div 
            className="flex items-center justify-center h-64 bg-gray-100 rounded-lg"
            role="alert"
            aria-live="assertive"
            id={`${playerId.current}-error`}
          >
            <div className="text-center">
              <div className="text-red-500 text-xl mb-2" aria-hidden="true">⚠️</div>
              <p className="text-gray-600 mb-3">{errorMessage}</p>
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
                Watch on YouTube
              </a>
            </div>
          </div>
        )}

        {/* YouTube iframe */}
        {!hasError && (
          <div className="relative" style={{ paddingBottom: '56.25%', height: 0 }}>
            <iframe
              ref={iframeRef}
              src={buildEmbedUrl()}
              title={title || `YouTube video ${videoId}`}
              width={width}
              height={height}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              onLoad={handleIframeLoad}
              onError={handleIframeError}
              className="absolute top-0 left-0 w-full h-full rounded-lg"
            />
          </div>
        )}

        {/* Watch on YouTube button */}
        <div className="mt-4 flex justify-between items-center">
          <div className="flex-1">
            {title && (
              <h3 
                className="text-lg font-semibold text-gray-900 truncate"
                id={`${playerId.current}-title`}
              >
                {title}
              </h3>
            )}
          </div>
          
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-4 inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
            aria-label={`Watch ${title || 'this video'} on YouTube`}
          >
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
            YouTube
            <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}

// Utility function to extract video ID from YouTube URL
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/v\/([^&\n?#]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

// Utility function to validate YouTube video ID
export function isValidVideoId(videoId: string): boolean {
  return /^[a-zA-Z0-9_-]{11}$/.test(videoId);
}
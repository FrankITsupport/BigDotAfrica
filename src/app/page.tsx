'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import EpisodeList, { FeaturedEpisode } from '@/components/EpisodeList';
import { EpisodeListItem } from '@/types';
import { api } from '@/lib/api';

// Fetch latest episodes
async function fetchLatestEpisodes(): Promise<EpisodeListItem[]> {
  const response = await api.get('/api/episodes/latest?limit=6');
  return response.data.data;
}

// Fetch featured episode (most recent)
async function fetchFeaturedEpisode(): Promise<EpisodeListItem | null> {
  const response = await api.get('/api/episodes/latest?limit=1');
  return response.data.data[0] || null;
}

export default function Home() {
  const [selectedEpisode, setSelectedEpisode] = useState<EpisodeListItem | null>(null);

  // Fetch featured episode
  const { data: featuredEpisode, isLoading: featuredLoading } = useQuery({
    queryKey: ['featured-episode'],
    queryFn: fetchFeaturedEpisode,
  });

  // Fetch latest episodes
  const { data: latestEpisodes = [], isLoading: episodesLoading } = useQuery({
    queryKey: ['latest-episodes'],
    queryFn: fetchLatestEpisodes,
  });

  const handleEpisodeClick = (episode: EpisodeListItem) => {
    window.location.href = `/episodes/${episode.videoId}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="text-center">
            <div className="flex items-center justify-center mb-6">
              <img 
                src="/logo.jpg" 
                alt="BigDotAfrica Logo" 
                className="w-20 h-20 rounded-xl object-cover mr-4"
              />
              <h1 className="text-4xl md:text-6xl font-bold">
                BigDotAfrica
              </h1>
            </div>
            <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-3xl mx-auto">
              Discover inspiring stories, insights, and conversations from across Africa. 
              Join us for engaging episodes covering technology, business, culture, and innovation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/episodes"
                className="inline-flex items-center px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z"/>
                </svg>
                Browse All Episodes
              </Link>
              <Link
                href="/search"
                className="inline-flex items-center px-8 py-3 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-blue-600 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search Episodes
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Episode Section */}
      {featuredEpisode && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Latest Episode
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Check out our most recent episode and dive into the conversation.
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              {featuredLoading ? (
                <div className="animate-pulse">
                  <div className="aspect-video bg-gray-300 rounded-xl mb-6"></div>
                  <div className="h-8 bg-gray-300 rounded mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                </div>
              ) : (
                <FeaturedEpisode
                  episode={featuredEpisode}
                  onEpisodeClick={handleEpisodeClick}
                />
              )}
            </div>
          </div>
        </section>
      )}

      {/* Recent Episodes Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Recent Episodes
              </h2>
              <p className="text-lg text-gray-600">
                Catch up on our latest conversations and stories.
              </p>
            </div>
            <Link
              href="/episodes"
              className="hidden sm:inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              View All Episodes
              <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {episodesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-video bg-gray-300 rounded-lg mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : (
            <EpisodeList
              episodes={latestEpisodes}
              variant="grid"
              columns={3}
              loading={false}
              onEpisodeClick={handleEpisodeClick}
              emptyMessage="No episodes available yet. Check back soon!"
            />
          )}

          {/* Mobile View All Button */}
          <div className="text-center mt-8 sm:hidden">
            <Link
              href="/episodes"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              View All Episodes
              <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="py-16 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Never Miss an Episode
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Subscribe to our YouTube channel to get notified when new episodes are released.
          </p>
          <a
            href="https://www.youtube.com/@bigdotafrica"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-8 py-4 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors text-lg"
          >
            <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
            Subscribe on YouTube
          </a>
        </div>
      </section>
    </div>
  );
}

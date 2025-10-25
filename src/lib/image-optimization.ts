// Image Optimization Utilities

export interface ImageConfig {
  quality: number;
  format: 'webp' | 'jpeg' | 'png';
  sizes: string;
  priority: boolean;
}

// Optimized image configurations for different use cases
export const ImageConfigs = {
  // Episode thumbnails in lists
  thumbnail: {
    quality: 75,
    format: 'webp' as const,
    sizes: '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
    priority: false,
  },

  // Featured episode images
  featured: {
    quality: 85,
    format: 'webp' as const,
    sizes: '(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 60vw',
    priority: true,
  },

  // Episode player thumbnails
  player: {
    quality: 90,
    format: 'webp' as const,
    sizes: '100vw',
    priority: true,
  },

  // Small thumbnails (related episodes, etc.)
  small: {
    quality: 70,
    format: 'webp' as const,
    sizes: '(max-width: 768px) 25vw, 20vw',
    priority: false,
  },
};

// Generate responsive image URLs for YouTube thumbnails
export function generateResponsiveImageUrls(baseUrl: string): {
  default: string;
  medium: string;
  high: string;
  maxres?: string;
} {
  // YouTube thumbnail URLs are already optimized, but we can add parameters
  const addParams = (url: string, params: Record<string, string>) => {
    const urlObj = new URL(url);
    Object.entries(params).forEach(([key, value]) => {
      urlObj.searchParams.set(key, value);
    });
    return urlObj.toString();
  };

  return {
    default: addParams(baseUrl.replace('hqdefault', 'default'), { 'format': 'webp' }),
    medium: addParams(baseUrl.replace('hqdefault', 'mqdefault'), { 'format': 'webp' }),
    high: addParams(baseUrl, { 'format': 'webp' }),
    maxres: addParams(baseUrl.replace('hqdefault', 'maxresdefault'), { 'format': 'webp' }),
  };
}

// Lazy loading configuration
export const LazyLoadingConfig = {
  // Intersection Observer options for lazy loading
  observerOptions: {
    root: null,
    rootMargin: '50px',
    threshold: 0.1,
  },

  // Placeholder configurations
  placeholders: {
    blur: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=',
    
    skeleton: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIwIiBoZWlnaHQ9IjE4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+CiAgPHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNza2VsZXRvbikiLz4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ic2tlbGV0b24iPgogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjZjNmNGY2Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iNTAlIiBzdG9wLWNvbG9yPSIjZTVlN2ViIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iI2YzZjRmNiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+Cjwvc3ZnPg==',
  },
};

// Performance optimization utilities
export const PerformanceOptimizations = {
  // Preload critical images
  preloadImage: (src: string, as: 'image' = 'image') => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = as;
      link.href = src;
      document.head.appendChild(link);
    }
  },

  // Prefetch images for better UX
  prefetchImage: (src: string) => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = src;
      document.head.appendChild(link);
    }
  },

  // Generate srcSet for responsive images
  generateSrcSet: (baseUrl: string, sizes: number[]) => {
    return sizes
      .map(size => `${baseUrl}&w=${size} ${size}w`)
      .join(', ');
  },

  // Optimize image loading based on viewport
  getOptimalImageSize: (containerWidth: number, devicePixelRatio: number = 1) => {
    const targetWidth = containerWidth * devicePixelRatio;
    
    // Common YouTube thumbnail sizes
    const availableSizes = [120, 320, 480, 640, 1280];
    
    // Find the smallest size that's larger than target
    const optimalSize = availableSizes.find(size => size >= targetWidth) || 
                       availableSizes[availableSizes.length - 1];
    
    return optimalSize;
  },
};

// Image loading states and error handling
export const ImageLoadingStates = {
  loading: 'loading',
  loaded: 'loaded',
  error: 'error',
} as const;

export type ImageLoadingState = typeof ImageLoadingStates[keyof typeof ImageLoadingStates];

// Image error fallbacks
export const ImageFallbacks = {
  // Generate a placeholder based on episode title
  generatePlaceholder: (title: string, width: number = 320, height: number = 180) => {
    const canvas = typeof window !== 'undefined' ? document.createElement('canvas') : null;
    if (!canvas) return LazyLoadingConfig.placeholders.skeleton;
    
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Create gradient background
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#667eea');
      gradient.addColorStop(1, '#764ba2');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      
      // Add title text
      ctx.fillStyle = 'white';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Wrap text if too long
      const maxWidth = width - 40;
      const words = title.split(' ');
      let line = '';
      const lines = [];
      
      for (const word of words) {
        const testLine = line + word + ' ';
        const metrics = ctx.measureText(testLine);
        
        if (metrics.width > maxWidth && line !== '') {
          lines.push(line);
          line = word + ' ';
        } else {
          line = testLine;
        }
      }
      lines.push(line);
      
      // Draw lines
      const lineHeight = 20;
      const startY = height / 2 - (lines.length * lineHeight) / 2;
      
      lines.forEach((line, index) => {
        ctx.fillText(line.trim(), width / 2, startY + index * lineHeight);
      });
    }
    
    return canvas.toDataURL('image/jpeg', 0.8);
  },

  // Default fallback image
  defaultFallback: LazyLoadingConfig.placeholders.skeleton,
};

// Critical resource hints
export const ResourceHints = {
  // Add DNS prefetch for external domains
  addDNSPrefetch: (domain: string) => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'dns-prefetch';
      link.href = `//${domain}`;
      document.head.appendChild(link);
    }
  },

  // Add preconnect for critical external resources
  addPreconnect: (url: string, crossorigin: boolean = false) => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = url;
      if (crossorigin) {
        link.crossOrigin = 'anonymous';
      }
      document.head.appendChild(link);
    }
  },

  // Initialize critical resource hints for YouTube
  initializeYouTubeHints: () => {
    ResourceHints.addDNSPrefetch('i.ytimg.com');
    ResourceHints.addDNSPrefetch('www.youtube.com');
    ResourceHints.addPreconnect('https://i.ytimg.com', true);
  },
};
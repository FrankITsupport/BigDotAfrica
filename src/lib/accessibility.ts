// Accessibility Utilities and Helpers

export interface A11yConfig {
  announceChanges: boolean;
  respectReducedMotion: boolean;
  highContrastMode: boolean;
  focusManagement: boolean;
}

// Screen reader announcements
export class ScreenReaderAnnouncer {
  private announcer: HTMLElement | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.createAnnouncer();
    }
  }

  private createAnnouncer(): void {
    this.announcer = document.createElement('div');
    this.announcer.setAttribute('aria-live', 'polite');
    this.announcer.setAttribute('aria-atomic', 'true');
    this.announcer.setAttribute('class', 'sr-only');
    this.announcer.style.cssText = `
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0, 0, 0, 0) !important;
      white-space: nowrap !important;
      border: 0 !important;
    `;
    document.body.appendChild(this.announcer);
  }

  announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    if (!this.announcer) return;

    this.announcer.setAttribute('aria-live', priority);
    this.announcer.textContent = message;

    // Clear after announcement
    setTimeout(() => {
      if (this.announcer) {
        this.announcer.textContent = '';
      }
    }, 1000);
  }

  announcePageChange(title: string): void {
    this.announce(`Navigated to ${title}`, 'assertive');
  }

  announceLoadingState(isLoading: boolean, context: string = ''): void {
    const message = isLoading 
      ? `Loading ${context}...` 
      : `${context} loaded successfully`;
    this.announce(message);
  }

  announceError(error: string): void {
    this.announce(`Error: ${error}`, 'assertive');
  }
}

// Focus management utilities
export class FocusManager {
  private focusStack: HTMLElement[] = [];

  // Save current focus and move to new element
  pushFocus(element: HTMLElement): void {
    const currentFocus = document.activeElement as HTMLElement;
    if (currentFocus && currentFocus !== document.body) {
      this.focusStack.push(currentFocus);
    }
    element.focus();
  }

  // Restore previous focus
  popFocus(): void {
    const previousFocus = this.focusStack.pop();
    if (previousFocus) {
      previousFocus.focus();
    }
  }

  // Trap focus within container
  trapFocus(container: HTMLElement): () => void {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    };

    container.addEventListener('keydown', handleTabKey);

    // Return cleanup function
    return () => {
      container.removeEventListener('keydown', handleTabKey);
    };
  }

  // Find next focusable element
  findNextFocusable(current: HTMLElement, direction: 'next' | 'prev' = 'next'): HTMLElement | null {
    const focusableElements = Array.from(
      document.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ) as HTMLElement[];

    const currentIndex = focusableElements.indexOf(current);
    if (currentIndex === -1) return null;

    const nextIndex = direction === 'next' 
      ? (currentIndex + 1) % focusableElements.length
      : (currentIndex - 1 + focusableElements.length) % focusableElements.length;

    return focusableElements[nextIndex];
  }
}

// Keyboard navigation helpers
export const KeyboardNavigation = {
  // Handle arrow key navigation in grids/lists
  handleArrowKeys: (
    event: KeyboardEvent,
    items: HTMLElement[],
    currentIndex: number,
    columns: number = 1
  ): number => {
    let newIndex = currentIndex;

    switch (event.key) {
      case 'ArrowUp':
        newIndex = Math.max(0, currentIndex - columns);
        break;
      case 'ArrowDown':
        newIndex = Math.min(items.length - 1, currentIndex + columns);
        break;
      case 'ArrowLeft':
        newIndex = Math.max(0, currentIndex - 1);
        break;
      case 'ArrowRight':
        newIndex = Math.min(items.length - 1, currentIndex + 1);
        break;
      case 'Home':
        newIndex = 0;
        break;
      case 'End':
        newIndex = items.length - 1;
        break;
      default:
        return currentIndex;
    }

    event.preventDefault();
    items[newIndex]?.focus();
    return newIndex;
  },

  // Handle search/filter keyboard shortcuts
  handleSearchKeys: (event: KeyboardEvent, searchInput: HTMLInputElement): boolean => {
    // Ctrl/Cmd + F to focus search
    if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
      event.preventDefault();
      searchInput.focus();
      return true;
    }

    // Escape to clear search
    if (event.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.value = '';
      searchInput.blur();
      return true;
    }

    return false;
  },
};

// Color contrast utilities
export const ColorContrast = {
  // Calculate contrast ratio between two colors
  calculateRatio: (color1: string, color2: string): number => {
    const getLuminance = (color: string): number => {
      // Simplified luminance calculation
      const rgb = color.match(/\d+/g);
      if (!rgb) return 0;

      const [r, g, b] = rgb.map(c => {
        const val = parseInt(c) / 255;
        return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
      });

      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    const lum1 = getLuminance(color1);
    const lum2 = getLuminance(color2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);

    return (brightest + 0.05) / (darkest + 0.05);
  },

  // Check if contrast meets WCAG standards
  meetsWCAG: (ratio: number, level: 'AA' | 'AAA' = 'AA'): boolean => {
    return level === 'AA' ? ratio >= 4.5 : ratio >= 7;
  },
};

// Reduced motion utilities
export const ReducedMotion = {
  // Check if user prefers reduced motion
  prefersReducedMotion: (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  },

  // Apply animation only if motion is not reduced
  conditionalAnimation: (element: HTMLElement, animation: string): void => {
    if (!ReducedMotion.prefersReducedMotion()) {
      element.style.animation = animation;
    }
  },

  // Get appropriate transition duration
  getTransitionDuration: (defaultDuration: string = '300ms'): string => {
    return ReducedMotion.prefersReducedMotion() ? '0ms' : defaultDuration;
  },
};

// ARIA utilities
export const AriaUtils = {
  // Generate unique IDs for ARIA relationships
  generateId: (prefix: string = 'aria'): string => {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },

  // Set up ARIA relationships
  linkElements: (trigger: HTMLElement, target: HTMLElement, relationship: 'controls' | 'describedby' | 'labelledby'): void => {
    const id = target.id || AriaUtils.generateId();
    target.id = id;
    trigger.setAttribute(`aria-${relationship}`, id);
  },

  // Update ARIA live region
  updateLiveRegion: (element: HTMLElement, message: string, priority: 'polite' | 'assertive' = 'polite'): void => {
    element.setAttribute('aria-live', priority);
    element.textContent = message;
  },

  // Set expanded state for collapsible elements
  setExpanded: (trigger: HTMLElement, target: HTMLElement, expanded: boolean): void => {
    trigger.setAttribute('aria-expanded', expanded.toString());
    target.setAttribute('aria-hidden', (!expanded).toString());
  },
};

// Skip links utility
export const SkipLinks = {
  // Create skip link
  createSkipLink: (targetId: string, text: string = 'Skip to main content'): HTMLElement => {
    const skipLink = document.createElement('a');
    skipLink.href = `#${targetId}`;
    skipLink.textContent = text;
    skipLink.className = 'skip-link';
    skipLink.style.cssText = `
      position: absolute;
      top: -40px;
      left: 6px;
      background: #000;
      color: #fff;
      padding: 8px;
      text-decoration: none;
      z-index: 9999;
      border-radius: 4px;
    `;

    // Show on focus
    skipLink.addEventListener('focus', () => {
      skipLink.style.top = '6px';
    });

    skipLink.addEventListener('blur', () => {
      skipLink.style.top = '-40px';
    });

    return skipLink;
  },

  // Add skip links to page
  addSkipLinks: (links: Array<{ target: string; text: string }>): void => {
    const container = document.createElement('div');
    container.className = 'skip-links';

    links.forEach(({ target, text }) => {
      const skipLink = SkipLinks.createSkipLink(target, text);
      container.appendChild(skipLink);
    });

    document.body.insertBefore(container, document.body.firstChild);
  },
};

// Global accessibility manager
export class AccessibilityManager {
  private announcer: ScreenReaderAnnouncer;
  private focusManager: FocusManager;
  private config: A11yConfig;

  constructor(config: Partial<A11yConfig> = {}) {
    this.config = {
      announceChanges: true,
      respectReducedMotion: true,
      highContrastMode: false,
      focusManagement: true,
      ...config,
    };

    this.announcer = new ScreenReaderAnnouncer();
    this.focusManager = new FocusManager();

    this.initialize();
  }

  private initialize(): void {
    if (typeof window === 'undefined') return;

    // Add skip links
    SkipLinks.addSkipLinks([
      { target: 'main-content', text: 'Skip to main content' },
      { target: 'navigation', text: 'Skip to navigation' },
    ]);

    // Handle global keyboard shortcuts
    document.addEventListener('keydown', this.handleGlobalKeyboard.bind(this));

    // Monitor focus for debugging (development only)
    if (process.env.NODE_ENV === 'development') {
      document.addEventListener('focusin', (e) => {
        console.log('Focus moved to:', e.target);
      });
    }
  }

  private handleGlobalKeyboard(event: KeyboardEvent): void {
    // Escape key to close modals/dropdowns
    if (event.key === 'Escape') {
      const activeModal = document.querySelector('[role="dialog"][aria-hidden="false"]');
      if (activeModal) {
        const closeButton = activeModal.querySelector('[aria-label*="close"], [aria-label*="Close"]') as HTMLElement;
        closeButton?.click();
      }
    }
  }

  // Public methods
  announce(message: string, priority?: 'polite' | 'assertive'): void {
    if (this.config.announceChanges) {
      this.announcer.announce(message, priority);
    }
  }

  manageFocus(): FocusManager {
    return this.focusManager;
  }

  updateConfig(newConfig: Partial<A11yConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

// Export singleton instance
export const a11yManager = new AccessibilityManager();
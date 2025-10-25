import { ReactNode } from 'react';
import type { 
  Episode, 
  EpisodeResponse, 
  EpisodeListItem, 
  PaginationInfo,
  SearchParams 
} from './episode';
import type { SyncStatusResponse } from './sync';

// Base component props
export interface BaseComponentProps {
  className?: string;
  children?: ReactNode;
  id?: string;
  'data-testid'?: string;
}

// Loading and error states
export interface LoadingState {
  loading: boolean;
  error?: string | null;
}

export interface AsyncComponentProps extends BaseComponentProps, LoadingState {}

// Episode Player Component Props
export interface EpisodePlayerProps extends BaseComponentProps {
  videoId: string;
  title: string;
  autoplay?: boolean;
  width?: number | string;
  height?: number | string;
  controls?: boolean;
  modestbranding?: boolean;
  rel?: boolean;
  showinfo?: boolean;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
  onStateChange?: (state: number) => void;
}

// Episode Card Component Props
export interface EpisodeCardProps extends BaseComponentProps {
  episode: EpisodeListItem;
  variant?: 'default' | 'compact' | 'featured';
  showDescription?: boolean;
  showDuration?: boolean;
  showViewCount?: boolean;
  showPublishDate?: boolean;
  onClick?: (episode: EpisodeListItem) => void;
  onThumbnailClick?: (episode: EpisodeListItem) => void;
  loading?: boolean;
}

// Episode List Component Props
export interface EpisodeListProps extends AsyncComponentProps {
  episodes: EpisodeListItem[];
  variant?: 'grid' | 'list';
  columns?: 1 | 2 | 3 | 4;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onEpisodeClick?: (episode: EpisodeListItem) => void;
  emptyMessage?: string;
  loadingCount?: number;
}

// Search Bar Component Props
export interface SearchBarProps extends BaseComponentProps {
  value?: string;
  placeholder?: string;
  onSearch?: (query: string) => void;
  onChange?: (value: string) => void;
  onClear?: () => void;
  debounceMs?: number;
  showClearButton?: boolean;
  showSearchButton?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

// Pagination Component Props
export interface PaginationProps extends BaseComponentProps {
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
  showInfo?: boolean;
  showFirstLast?: boolean;
  maxVisiblePages?: number;
  size?: 'sm' | 'md' | 'lg';
}

// Navigation Component Props
export interface NavigationProps extends BaseComponentProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
  variant?: 'header' | 'footer' | 'sidebar';
}

// Layout Component Props
export interface LayoutProps extends BaseComponentProps {
  title?: string;
  description?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  showSidebar?: boolean;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

// Modal Component Props
export interface ModalProps extends BaseComponentProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
}

// Button Component Props
export interface ButtonProps extends BaseComponentProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

// Input Component Props
export interface InputProps extends BaseComponentProps {
  type?: 'text' | 'email' | 'password' | 'number' | 'search' | 'url';
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  onFocus?: () => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  error?: string;
  helperText?: string;
  label?: string;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
}

// Sync Status Component Props
export interface SyncStatusProps extends AsyncComponentProps {
  status?: SyncStatusResponse;
  onTriggerSync?: () => void;
  showDetails?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

// Episode Navigation Props
export interface EpisodeNavigationProps extends BaseComponentProps {
  currentEpisode: EpisodeResponse;
  previousEpisode?: EpisodeListItem;
  nextEpisode?: EpisodeListItem;
  onNavigate?: (episode: EpisodeListItem) => void;
  showThumbnails?: boolean;
}

// Search Results Props
export interface SearchResultsProps extends AsyncComponentProps {
  query: string;
  results: EpisodeListItem[];
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
  onEpisodeClick?: (episode: EpisodeListItem) => void;
  searchTime?: number;
}

// Filter Component Props
export interface FilterProps extends BaseComponentProps {
  filters: SearchParams;
  onFiltersChange: (filters: SearchParams) => void;
  onReset?: () => void;
  showDateRange?: boolean;
  showSorting?: boolean;
  collapsed?: boolean;
}

// Breadcrumb Component Props
export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface BreadcrumbProps extends BaseComponentProps {
  items: BreadcrumbItem[];
  separator?: ReactNode;
  onItemClick?: (item: BreadcrumbItem) => void;
}

// Toast/Notification Props
export interface ToastProps extends BaseComponentProps {
  type?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  duration?: number;
  onClose?: () => void;
  showCloseButton?: boolean;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

// Loading Skeleton Props
export interface SkeletonProps extends BaseComponentProps {
  width?: number | string;
  height?: number | string;
  variant?: 'text' | 'rectangular' | 'circular';
  animation?: 'pulse' | 'wave' | 'none';
  count?: number;
}

// Error Boundary Props
export interface ErrorBoundaryProps extends BaseComponentProps {
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
  resetOnPropsChange?: boolean;
}

// Theme Provider Props
export interface ThemeProviderProps extends BaseComponentProps {
  theme?: 'light' | 'dark' | 'auto';
  onThemeChange?: (theme: 'light' | 'dark') => void;
}

// Responsive Props
export interface ResponsiveProps {
  xs?: any;
  sm?: any;
  md?: any;
  lg?: any;
  xl?: any;
}

// Animation Props
export interface AnimationProps {
  animate?: boolean;
  duration?: number;
  delay?: number;
  easing?: string;
}

// Accessibility Props
export interface A11yProps {
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-expanded'?: boolean;
  'aria-hidden'?: boolean;
  role?: string;
  tabIndex?: number;
}
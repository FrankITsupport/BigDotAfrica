'use client';

import { useState, useEffect, useRef } from 'react';
import { SearchBarProps } from '@/types';

export default function SearchBar({
  value = '',
  placeholder = 'Search episodes...',
  onSearch,
  onChange,
  onClear,
  debounceMs = 300,
  showClearButton = true,
  showSearchButton = false,
  disabled = false,
  autoFocus = false,
  className = '',
  'data-testid': testId,
}: SearchBarProps) {
  const [inputValue, setInputValue] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update input value when prop changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Auto focus if requested
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      if (inputValue !== value && onSearch) {
        onSearch(inputValue);
      }
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [inputValue, value, onSearch, debounceMs]);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    onChange?.(newValue);
  };

  // Handle clear
  const handleClear = () => {
    setInputValue('');
    onChange?.('');
    onClear?.();
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // Handle search button click
  const handleSearchClick = () => {
    onSearch?.(inputValue);
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSearch?.(inputValue);
    }
    if (e.key === 'Escape') {
      handleClear();
    }
  };

  // Handle focus
  const handleFocus = () => {
    setIsFocused(true);
  };

  // Handle blur
  const handleBlur = () => {
    setIsFocused(false);
  };

  return (
    <div className={`search-bar ${className}`} data-testid={testId}>
      <div className={`relative flex items-center ${disabled ? 'opacity-50' : ''}`}>
        {/* Search icon */}
        <div className="absolute left-3 flex items-center pointer-events-none">
          <svg 
            className={`w-5 h-5 transition-colors ${
              isFocused ? 'text-blue-500' : 'text-gray-400'
            }`} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            />
          </svg>
        </div>

        {/* Input field */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyPress}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={`
            w-full pl-10 pr-${showClearButton && inputValue ? '20' : showSearchButton ? '20' : '4'}
            py-3 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            disabled:bg-gray-100 disabled:cursor-not-allowed
            transition-all duration-200
            ${isFocused ? 'shadow-lg' : 'shadow-sm'}
          `}
          aria-label="Search episodes"
        />

        {/* Clear button */}
        {showClearButton && inputValue && !disabled && (
          <button
            onClick={handleClear}
            className="absolute right-3 p-1 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Clear search"
            type="button"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* Search button */}
        {showSearchButton && !showClearButton && (
          <button
            onClick={handleSearchClick}
            disabled={disabled}
            className="absolute right-3 p-1 text-gray-400 hover:text-blue-500 transition-colors disabled:cursor-not-allowed"
            aria-label="Search"
            type="button"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
        )}
      </div>

      {/* Search suggestions (optional enhancement) */}
      {isFocused && inputValue.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="p-2">
            <div className="text-xs text-gray-500 mb-2">Search suggestions:</div>
            <div className="space-y-1">
              <button
                onClick={() => onSearch?.(inputValue)}
                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center"
              >
                <svg className="w-4 h-4 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search for "{inputValue}"
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Advanced search component with filters
export function AdvancedSearchBar({
  onSearch,
  className = '',
}: {
  onSearch?: (filters: any) => void;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState({
    query: '',
    dateFrom: '',
    dateTo: '',
    sortBy: 'publishedAt',
    sortOrder: 'desc',
  });

  const handleSearch = () => {
    onSearch?.(filters);
    setIsOpen(false);
  };

  const handleReset = () => {
    setFilters({
      query: '',
      dateFrom: '',
      dateTo: '',
      sortBy: 'publishedAt',
      sortOrder: 'desc',
    });
  };

  return (
    <div className={`advanced-search-bar ${className}`}>
      {/* Main search bar */}
      <div className="flex items-center space-x-2">
        <div className="flex-1">
          <SearchBar
            value={filters.query}
            onChange={(value) => setFilters(prev => ({ ...prev, query: value }))}
            onSearch={(value) => onSearch?.({ ...filters, query: value })}
            placeholder="Search episodes..."
          />
        </div>
        
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`
            px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors
            ${isOpen ? 'bg-gray-50 text-blue-600' : 'bg-white text-gray-700'}
          `}
          aria-label="Advanced search options"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
          </svg>
        </button>
      </div>

      {/* Advanced filters */}
      {isOpen && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Date from */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Date to */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Sort by */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort By
              </label>
              <select
                value={filters.sortBy}
                onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="publishedAt">Publish Date</option>
                <option value="viewCount">View Count</option>
                <option value="title">Title</option>
              </select>
            </div>

            {/* Sort order */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort Order
              </label>
              <select
                value={filters.sortOrder}
                onChange={(e) => setFilters(prev => ({ ...prev, sortOrder: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end space-x-3 mt-4">
            <button
              onClick={handleReset}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Reset
            </button>
            <button
              onClick={handleSearch}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
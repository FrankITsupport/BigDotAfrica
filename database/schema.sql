-- BigDotAfrica Podcast Database Schema
-- MySQL/MariaDB compatible

-- Create database (run this manually in your MySQL client)
-- CREATE DATABASE bigdotafrica_podcast CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE bigdotafrica_podcast;

-- Episodes table
CREATE TABLE IF NOT EXISTS episodes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    video_id VARCHAR(50) NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    thumbnail_default VARCHAR(500),
    thumbnail_medium VARCHAR(500),
    thumbnail_high VARCHAR(500),
    thumbnail_maxres VARCHAR(500),
    published_at DATETIME NOT NULL,
    duration VARCHAR(20),
    view_count INT DEFAULT 0,
    like_count INT DEFAULT 0,
    comment_count INT DEFAULT 0,
    synced_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    tags JSON,
    category_id VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes for performance
    INDEX idx_video_id (video_id),
    INDEX idx_published_at (published_at DESC),
    INDEX idx_is_active (is_active),
    INDEX idx_active_published (is_active, published_at DESC),
    INDEX idx_view_count (view_count DESC),
    INDEX idx_synced_at (synced_at DESC),
    
    -- Full-text search index
    FULLTEXT INDEX idx_search (title, description)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Sync status table
CREATE TABLE IF NOT EXISTS sync_status (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status ENUM('idle', 'syncing', 'error') DEFAULT 'idle',
    last_sync_at DATETIME,
    next_sync_at DATETIME,
    episode_count INT DEFAULT 0,
    new_episodes_count INT DEFAULT 0,
    updated_episodes_count INT DEFAULT 0,
    sync_duration_ms INT DEFAULT 0,
    retry_count INT DEFAULT 0,
    max_retries INT DEFAULT 3,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes
    INDEX idx_status (status),
    INDEX idx_last_sync (last_sync_at DESC),
    INDEX idx_next_sync (next_sync_at ASC)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insert initial sync status record
INSERT IGNORE INTO sync_status (id, status) VALUES (1, 'idle');
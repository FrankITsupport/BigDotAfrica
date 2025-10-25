# BigDotAfrica Podcast Website

The official podcast website for BigDotAfrica - a modern, responsive platform built with Next.js 16, TypeScript, and MySQL. Features YouTube integration for automatic episode synchronization, full-text search, and a clean, accessible design showcasing inspiring African stories and conversations.

## 🚀 Features

- **YouTube Integration**: Automatic episode sync from YouTube channels
- **MySQL Database**: Reliable, structured data storage
- **Full-Text Search**: Search episodes by title and description
- **Responsive Design**: Works on all devices
- **Performance Optimized**: Caching, lazy loading, and optimized queries
- **Accessibility**: WCAG compliant with screen reader support
- **TypeScript**: Full type safety throughout the application

## 🛠️ Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Database**: MySQL 8.0+ / MariaDB 10.5+
- **API Integration**: YouTube Data API v3
- **State Management**: TanStack Query (React Query)
- **Deployment**: Vercel, cPanel, or any Node.js hosting

## 📋 Prerequisites

- Node.js 18+ 
- MySQL 8.0+ or MariaDB 10.5+
- YouTube Data API key

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd podcast-website
npm install
```

### 2. Set up MySQL Database

**Option A: Using WAMP (Windows)**
1. Install WAMP from https://www.wampserver.com/
2. Start WAMP server
3. MySQL will be available on `localhost:3306`

**Option B: Direct MySQL Installation**
1. Download MySQL from https://dev.mysql.com/downloads/mysql/
2. Follow installation wizard
3. Note your root password

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and update:

```env
# MySQL Configuration
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=bigdotafrica_podcast

# YouTube API Configuration
YOUTUBE_API_KEY=your_youtube_api_key_here
YOUTUBE_CHANNEL_ID=your_youtube_channel_id_here
YOUTUBE_CHANNEL_URL=https://www.youtube.com/@your_channel

# Next.js Configuration
NEXTAUTH_SECRET=your_nextauth_secret_here
NEXTAUTH_URL=http://localhost:3000
```

### 4. Set up Database

Run the automated setup:

```bash
npm run setup-mysql
```

Or manually create the database:

```sql
CREATE DATABASE bigdotafrica_podcast CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then run the schema:

```bash
mysql -u root -p bigdotafrica_podcast < database/schema.sql
```

### 5. Start Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` to see your podcast website!

### 6. Sync Episodes

Trigger your first sync:

```bash
npm run sync
```

Or visit `http://localhost:3000/api/sync` in your browser.

## 📁 Project Structure

```
podcast-website/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/            # API routes
│   │   ├── episodes/       # Episode pages
│   │   └── search/         # Search page
│   ├── components/         # React components
│   ├── lib/               # Utilities and services
│   │   ├── database.ts    # MySQL connection
│   │   ├── repositories.ts # Data access layer
│   │   ├── youtube.ts     # YouTube API client
│   │   └── sync-service.ts # Episode sync service
│   ├── types/             # TypeScript definitions
│   └── utils/             # Helper functions
├── database/
│   └── schema.sql         # MySQL database schema
├── public/                # Static assets
└── scripts/               # Deployment scripts
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript compiler
- `npm run sync` - Trigger episode sync
- `npm run setup-mysql` - Set up MySQL database
- `npm run health` - Check application health

## 🌐 API Endpoints

- `GET /api/episodes` - List episodes with pagination
- `GET /api/episodes/latest` - Get latest episodes
- `GET /api/episodes/popular` - Get popular episodes
- `GET /api/episodes/search` - Search episodes
- `GET /api/episodes/[id]` - Get specific episode
- `POST /api/sync` - Trigger manual sync
- `GET /api/sync` - Get sync status
- `GET /api/health` - Health check

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repo to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically

### cPanel Hosting

1. Build the application: `npm run build`
2. Upload files to your hosting
3. Set up MySQL database in cPanel
4. Configure environment variables
5. Start the application

### Docker

```bash
npm run docker:build
npm run docker:run
```

## 🔍 Features Deep Dive

### YouTube Integration

- Automatic episode discovery from YouTube channels
- Metadata extraction (title, description, thumbnails, etc.)
- View count and engagement metrics
- Configurable sync intervals

### Search & Discovery

- Full-text search across episode titles and descriptions
- Filter by date range
- Sort by publish date, view count, or relevance
- Pagination for large result sets

### Performance

- MySQL query optimization with proper indexing
- Response caching with configurable TTL
- Image optimization and lazy loading
- Efficient pagination

### Accessibility

- WCAG 2.1 AA compliant
- Screen reader support
- Keyboard navigation
- High contrast support
- Semantic HTML structure

## 🛠️ Configuration

### MySQL Optimization

The application includes optimized MySQL configuration:

- Connection pooling (max 10 connections)
- Proper indexing for search and sorting
- Full-text search indexes
- UTF8MB4 character set for emoji support

### Caching Strategy

- In-memory caching for frequently accessed data
- HTTP cache headers for browser caching
- Configurable TTL for different data types

### Environment Variables

See `.env.example` for all available configuration options.

## 🐛 Troubleshooting

### Database Connection Issues

```bash
# Check if MySQL is running
mysql -u root -p

# Test application connection
npm run health
```

### YouTube API Issues

- Verify your API key is valid
- Check quota limits in Google Cloud Console
- Ensure YouTube Data API v3 is enabled

### Build Issues

```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support and questions:

- Check the troubleshooting section
- Review the MySQL setup guide
- Open an issue on GitHub

---

Built with ❤️ using Next.js, TypeScript, and MySQL
#!/bin/bash

# Deployment script for podcast website
set -e

echo "🚀 Starting deployment process..."

# Check if required environment variables are set
required_vars=("YOUTUBE_API_KEY" "YOUTUBE_CHANNEL_ID" "MONGODB_URI")
for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Error: $var environment variable is not set"
        exit 1
    fi
done

echo "✅ Environment variables validated"

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --only=production

# Run type checking
echo "🔍 Running type checks..."
npm run type-check

# Run linting
echo "🧹 Running linter..."
npm run lint

# Build the application
echo "🏗️ Building application..."
npm run build

# Run database migrations/setup if needed
echo "🗄️ Setting up database..."
# Add any database setup commands here

echo "✅ Deployment completed successfully!"

# Optional: Run health check
if [ "$1" = "--health-check" ]; then
    echo "🏥 Running health check..."
    sleep 5
    curl -f http://localhost:3000/api/health || exit 1
    echo "✅ Health check passed!"
fi
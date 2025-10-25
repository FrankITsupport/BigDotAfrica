#!/bin/bash

# Development environment setup script
set -e

echo "🛠️ Setting up development environment..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18 or later."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18 or later is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version check passed: $(node -v)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Copy environment file if it doesn't exist
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local from example..."
    cp .env.example .env.local
    echo "⚠️ Please update .env.local with your actual API keys and configuration"
fi

# Check if MongoDB is running (optional)
if command -v mongosh &> /dev/null; then
    echo "🗄️ Checking MongoDB connection..."
    if mongosh --eval "db.runCommand('ping')" --quiet > /dev/null 2>&1; then
        echo "✅ MongoDB is running"
    else
        echo "⚠️ MongoDB is not running. You can start it with Docker:"
        echo "   docker-compose up mongodb -d"
    fi
else
    echo "ℹ️ MongoDB CLI not found. Using Docker is recommended for development."
fi

# Run type checking
echo "🔍 Running initial type check..."
npm run type-check

echo "✅ Development environment setup completed!"
echo ""
echo "🚀 To start development:"
echo "   1. Update .env.local with your API keys"
echo "   2. Start MongoDB: docker-compose up mongodb -d"
echo "   3. Start development server: npm run dev"
echo ""
echo "📚 Useful commands:"
echo "   npm run dev          - Start development server"
echo "   npm run build        - Build for production"
echo "   npm run type-check   - Run TypeScript checks"
echo "   npm run lint         - Run ESLint"
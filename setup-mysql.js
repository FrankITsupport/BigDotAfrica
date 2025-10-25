#!/usr/bin/env node

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
  console.log('🚀 Setting up MySQL database for Podcast Website...\n');

  // Read environment variables
  require('dotenv').config({ path: '.env.local' });

  const config = {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306'),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
  };

  const databaseName = process.env.MYSQL_DATABASE || 'bigdotafrica_podcast';

  try {
    console.log(`📡 Connecting to MySQL at ${config.host}:${config.port}...`);
    
    // Connect to MySQL (without specifying database)
    const connection = await mysql.createConnection(config);
    
    console.log('✅ Connected to MySQL server');

    // Create database if it doesn't exist
    console.log(`📊 Creating database '${databaseName}' if it doesn't exist...`);
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`✅ Database '${databaseName}' ready`);

    // Switch to the database
    await connection.execute(`USE \`${databaseName}\``);

    // Read and execute schema
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      console.log('📋 Creating tables from schema...');
      const schema = fs.readFileSync(schemaPath, 'utf8');
      
      // Split by semicolon and execute each statement
      const statements = schema.split(';').filter(stmt => stmt.trim());
      
      for (const statement of statements) {
        if (statement.trim()) {
          await connection.execute(statement);
        }
      }
      
      console.log('✅ Database tables created successfully');
    } else {
      console.log('⚠️  Schema file not found, skipping table creation');
    }

    // Test the connection with our app's connection method
    console.log('🧪 Testing application database connection...');
    
    // Close the setup connection
    await connection.end();
    
    // Test with app connection
    const { checkDatabaseHealth } = require('./src/lib/database');
    const isHealthy = await checkDatabaseHealth();
    
    if (isHealthy) {
      console.log('✅ Application database connection test passed');
    } else {
      console.log('❌ Application database connection test failed');
      process.exit(1);
    }

    console.log('\n🎉 BigDotAfrica Podcast MySQL setup completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Configure your YouTube API credentials in .env.local');
    console.log('2. Start your application: npm run dev');
    console.log('3. Visit http://localhost:3000/api/health to verify everything is working');
    console.log('4. Run your first sync: npm run sync');
    console.log('5. Visit http://localhost:3000 to see your BigDotAfrica podcast website!');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Troubleshooting:');
      console.log('- Make sure MySQL/WAMP is running');
      console.log('- Check if MySQL is running on the correct port (3306)');
      console.log('- Verify your connection settings in .env.local');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n💡 Troubleshooting:');
      console.log('- Check your MySQL username and password in .env.local');
      console.log('- Make sure the user has permission to create databases');
    }
    
    process.exit(1);
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupDatabase();
}

module.exports = { setupDatabase };
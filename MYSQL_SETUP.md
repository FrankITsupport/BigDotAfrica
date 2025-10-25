# BigDotAfrica Podcast MySQL Setup Guide

This guide will help you set up MySQL for your BigDotAfrica podcast website.

## Prerequisites

- MySQL 8.0+ or MariaDB 10.5+
- Node.js 18+
- Access to create databases and users

## Step 1: Install MySQL

### Windows (using WAMP)
1. Download and install WAMP from https://www.wampserver.com/
2. Start WAMP server
3. MySQL will be available on `localhost:3306`
4. Default credentials: `root` with no password (change this!)

### Alternative: Direct MySQL Installation
1. Download MySQL from https://dev.mysql.com/downloads/mysql/
2. Follow installation wizard
3. Set root password during installation

## Step 2: Create Database and User

1. Open MySQL command line or phpMyAdmin
2. Create the database:
```sql
CREATE DATABASE bigdotafrica_podcast CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

3. Create a dedicated user (recommended):
```sql
CREATE USER 'bigdotafrica_user'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON bigdotafrica_podcast.* TO 'bigdotafrica_user'@'localhost';
FLUSH PRIVILEGES;
```

## Step 3: Configure Environment Variables

Update your `.env.local` file:

```env
# MySQL Configuration
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=bigdotafrica_user
MYSQL_PASSWORD=your_secure_password
MYSQL_DATABASE=bigdotafrica_podcast
```

## Step 4: Install Dependencies

```bash
cd podcast-website
npm install
```

This will install `mysql2` instead of `mongodb`.

## Step 5: Initialize Database Schema

The application will automatically create tables on first run, but you can also run the schema manually:

```bash
# Connect to MySQL and run:
mysql -u bigdotafrica_user -p bigdotafrica_podcast < database/schema.sql
```

## Step 6: Test the Connection

Start your application:

```bash
npm run dev
```

Visit `http://localhost:3000/api/health` to check if the database connection is working.

## Troubleshooting

### Connection Refused
- Make sure MySQL/WAMP is running
- Check if the port 3306 is correct
- Verify firewall settings

### Access Denied
- Check username and password in `.env.local`
- Verify user has correct permissions
- Try connecting with MySQL command line first

### Database Not Found
- Make sure you created the database
- Check the database name in `.env.local`

### Character Set Issues
- Ensure database uses `utf8mb4` character set
- This supports full Unicode including emojis

## Performance Tips

1. **Indexes**: The schema includes optimized indexes for common queries
2. **Connection Pooling**: The app uses connection pooling (max 10 connections)
3. **Query Optimization**: Full-text search is enabled for episode titles and descriptions

## Security Recommendations

1. **Change Default Passwords**: Never use default MySQL passwords
2. **Create Dedicated User**: Don't use root for the application
3. **Limit Permissions**: Only grant necessary database permissions
4. **Use Strong Passwords**: Use complex passwords for database users
5. **Regular Backups**: Set up automated database backups

## Backup and Restore

### Create Backup
```bash
mysqldump -u podcast_user -p podcast_website > backup.sql
```

### Restore Backup
```bash
mysql -u podcast_user -p podcast_website < backup.sql
```

## Migration from MongoDB

If you're migrating from MongoDB, you'll need to:

1. Export your MongoDB data
2. Transform the data format (MongoDB documents → MySQL rows)
3. Import into MySQL tables
4. Update your application configuration

The data structure is similar, but field names have changed:
- `_id` → `id` (auto-increment)
- `videoId` → `video_id`
- `publishedAt` → `published_at`
- `isActive` → `is_active`
- etc.

## Next Steps

Once MySQL is set up and running:

1. Configure your YouTube API credentials
2. Run your first sync: `npm run sync`
3. Check the admin dashboard for sync status
4. Set up automated syncing if needed

For production deployment, consider:
- Using a managed MySQL service (AWS RDS, Google Cloud SQL)
- Setting up SSL connections
- Implementing proper monitoring and alerting
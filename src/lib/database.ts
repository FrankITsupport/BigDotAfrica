import mysql from 'mysql2/promise';

// Validate required environment variables
if (!process.env.MYSQL_HOST) {
    throw new Error('Invalid/Missing environment variable: "MYSQL_HOST"');
}
if (!process.env.MYSQL_USER) {
    throw new Error('Invalid/Missing environment variable: "MYSQL_USER"');
}
if (!process.env.MYSQL_PASSWORD) {
    throw new Error('Invalid/Missing environment variable: "MYSQL_PASSWORD"');
}
if (!process.env.MYSQL_DATABASE) {
    throw new Error('Invalid/Missing environment variable: "MYSQL_DATABASE"');
}

// MySQL connection configuration
const connectionConfig = {
    host: process.env.MYSQL_HOST,
    port: parseInt(process.env.MYSQL_PORT || '3306'),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    // Connection pool settings
    connectionLimit: 10,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true,
    charset: 'utf8mb4',
    timezone: 'Z', // Use UTC
};

// Connection pool instance
let pool: mysql.Pool | null = null;

// Get database connection pool
export function getDatabase(): mysql.Pool {
    if (!pool) {
        pool = mysql.createPool(connectionConfig);
        console.log('MySQL connection pool created');
    }
    return pool;
}

// Get a single connection from the pool
export async function getConnection(): Promise<mysql.PoolConnection> {
    const db = getDatabase();
    return await db.getConnection();
}

// Execute a query with automatic connection management
export async function executeQuery<T = any>(
    query: string,
    params: any[] = []
): Promise<T[]> {
    const connection = await getConnection();
    try {
        const [rows] = await connection.execute(query, params);
        return rows as T[];
    } finally {
        connection.release();
    }
}

// Execute a single query and return first result
export async function executeQuerySingle<T = any>(
    query: string,
    params: any[] = []
): Promise<T | null> {
    const results = await executeQuery<T>(query, params);
    return results.length > 0 ? results[0] : null;
}

// Execute an insert query and return the inserted ID
export async function executeInsert(
    query: string,
    params: any[] = []
): Promise<number> {
    const connection = await getConnection();
    try {
        const [result] = await connection.execute(query, params);
        return (result as mysql.ResultSetHeader).insertId;
    } finally {
        connection.release();
    }
}

// Execute an update/delete query and return affected rows
export async function executeUpdate(
    query: string,
    params: any[] = []
): Promise<number> {
    const connection = await getConnection();
    try {
        const [result] = await connection.execute(query, params);
        return (result as mysql.ResultSetHeader).affectedRows;
    } finally {
        connection.release();
    }
}

// Database health check
export async function checkDatabaseHealth(): Promise<boolean> {
    try {
        await executeQuery('SELECT 1 as health');
        return true;
    } catch (error) {
        console.error('Database health check failed:', error);
        return false;
    }
}

// Close database connection pool
export async function closeDatabaseConnection(): Promise<void> {
    try {
        if (pool) {
            await pool.end();
            pool = null;
            console.log('MySQL connection pool closed');
        }
    } catch (error) {
        console.error('Error closing database connection:', error);
    }
}

// Database statistics
export async function getDatabaseStats(): Promise<any> {
    try {
        // Get table statistics
        const tableStats = await executeQuery(`
      SELECT 
        table_name,
        table_rows,
        data_length,
        index_length
      FROM information_schema.tables 
      WHERE table_schema = ?
    `, [process.env.MYSQL_DATABASE]);

        // Get episode counts
        const episodeStats = await executeQuerySingle(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive,
        SUM(view_count) as total_views,
        AVG(view_count) as average_views
      FROM episodes
    `);

        return {
            database: {
                name: process.env.MYSQL_DATABASE,
                tables: tableStats.length,
                totalSize: tableStats.reduce((sum: number, table: any) =>
                    sum + (table.data_length || 0) + (table.index_length || 0), 0
                ),
            },
            episodes: {
                total: episodeStats?.total || 0,
                active: episodeStats?.active || 0,
                inactive: episodeStats?.inactive || 0,
                totalViews: episodeStats?.total_views || 0,
                averageViews: Math.round(episodeStats?.average_views || 0),
            },
            tables: tableStats,
        };
    } catch (error) {
        console.error('Error getting database stats:', error);
        throw error;
    }
}

// Initialize database (create tables if they don't exist)
export async function initializeDatabase(): Promise<void> {
    try {
        console.log('Initializing MySQL database...');

        // Check if tables exist, create if they don't
        const tablesExist = await executeQuery(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = ? AND table_name IN ('episodes', 'sync_status')
    `, [process.env.MYSQL_DATABASE]);

        if (tablesExist.length < 2) {
            console.log('Creating database tables...');

            // Read and execute schema file
            const fs = require('fs');
            const path = require('path');
            const schemaPath = path.join(process.cwd(), 'database', 'schema.sql');

            if (fs.existsSync(schemaPath)) {
                const schema = fs.readFileSync(schemaPath, 'utf8');
                const statements = schema.split(';').filter((stmt: string) => stmt.trim());

                for (const statement of statements) {
                    if (statement.trim()) {
                        await executeQuery(statement);
                    }
                }
                console.log('Database tables created successfully');
            } else {
                console.warn('Schema file not found, skipping table creation');
            }
        }

        console.log('MySQL database initialized successfully');
    } catch (error) {
        console.error('Error initializing database:', error);
        // Don't throw error to prevent app from crashing
    }
}

// Helper function to convert MySQL datetime to JavaScript Date
export function mysqlDateToJs(mysqlDate: string | Date): Date {
    if (mysqlDate instanceof Date) return mysqlDate;
    return new Date(mysqlDate);
}

// Helper function to convert JavaScript Date to MySQL datetime
export function jsDateToMysql(jsDate: Date): string {
    return jsDate.toISOString().slice(0, 19).replace('T', ' ');
}
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

const pool = new Pool(
    process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: {
                rejectUnauthorized: false
            }
        }
        : {
            user: process.env.DB_USER,
            host: process.env.DB_HOST,
            database: process.env.DB_NAME,
            password: process.env.DB_PASSWORD,
            port: process.env.DB_PORT
        }
);


async function createMigrationsTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS migrations (
            id SERIAL PRIMARY KEY,
            filename VARCHAR(255) NOT NULL UNIQUE,
            executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);
}


async function getPendingMigrations() {
    const migrationsPath = path.join(__dirname, 'migrations');

    const files = fs.readdirSync(migrationsPath)
        .filter(file => file.endsWith('.sql'))
        .sort();

    const result = await pool.query(
        'SELECT filename FROM migrations'
    );

    const executedFiles = result.rows.map(row => row.filename);

    return files.filter(file => !executedFiles.includes(file));
}


async function runMigrations() {
    const pendingMigrations = await getPendingMigrations();

    for (const file of pendingMigrations) {
        const filePath = path.join(__dirname, 'migrations', file);

        const sql = fs.readFileSync(filePath, 'utf8');

        await pool.query('BEGIN');

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            await client.query(sql);

            await client.query(
                'INSERT INTO migrations (filename) VALUES ($1)',
                [file]
            );

            await client.query('COMMIT');

            console.log(`Migration completed: ${file}`);

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;

        } finally {
            client.release();
        }
    }
}






async function main() {
    try {
        await createMigrationsTable();

        const pendingMigrations = await getPendingMigrations();

        if (pendingMigrations.length === 0) {
            console.log('No pending migrations.');
            return;
        }

        await runMigrations();

    } catch (error) {
        console.error('Migration failed:', error);
        process.exitCode = 1;

    } finally {
        await pool.end();
    }
}

main();
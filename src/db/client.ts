import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema.js';

// DATABASE_URL looks like mysql://user:password@host:3306/dbname
// Set DATABASE_SSL=true for hosts that require TLS (TiDB Cloud, most managed MySQL).
const pool = mysql.createPool({
    uri: process.env.DATABASE_URL!,
    charset: 'utf8mb4',
    connectionLimit: 5,
    ssl: process.env.DATABASE_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});
export const db = drizzle(pool, { schema, mode: 'default' });

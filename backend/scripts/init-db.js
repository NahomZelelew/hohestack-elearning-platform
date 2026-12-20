// Creates the database and all tables from database/schema.sql.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const force = process.argv.includes('--force');
const schemaPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../database/schema.sql');
const sql = fs.readFileSync(schemaPath, 'utf8');

const conn = await mysql.createConnection({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  ssl: env.DB_SSL ? { rejectUnauthorized: false } : undefined,
  multipleStatements: true,
});

try {
  const [[{ total }]] = await conn.query(
    'SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = ?',
    [env.DB_NAME],
  );
  if (total > 0 && !force) {
    console.error(`⚠️  Database "${env.DB_NAME}" already has ${total} tables. Nothing was changed.`);
    console.error('   Re-run with --force to DROP and recreate them (all data will be lost):');
    console.error('   npm run db:init -- --force');
    process.exit(1);
  }
  await conn.query(sql);
  console.log(`✅ Database "${env.DB_NAME}" is ready (schema applied).`);
} catch (err) {
  console.error('❌ Failed to apply schema:', err.message);
  process.exit(1);
} finally {
  await conn.end();
}

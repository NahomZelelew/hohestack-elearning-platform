// Run from backend/:  node scripts/migrate-phase6b.js
import 'dotenv/config';
import mysql from 'mysql2/promise';

const COLUMNS = [
  ['courses', 'audience', "ENUM('kids','adults') NOT NULL DEFAULT 'adults'"],
  ['courses', 'story_theme', 'VARCHAR(60) NULL'],
  ['lessons', 'video_url', 'VARCHAR(255) NULL'],
  ['lessons', 'story_intro', 'TEXT NULL'],
  ['users', 'audience_track', "ENUM('kids','adults') NULL"],
  ['users', 'age_group', 'VARCHAR(20) NULL'],
  ['users', 'parent_pin_hash', 'VARCHAR(255) NULL'],
  ['users', 'daily_limit_minutes', 'INT UNSIGNED NULL'],
];
const INDEXES = [['courses', 'idx_courses_audience', 'audience']];

async function exists(db, view, column, table, name) {
  // view and column are constants from this file; values are parameterized
  const [rows] = await db.execute(
    `SELECT 1 FROM INFORMATION_SCHEMA.${view}
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND ${column} = ? LIMIT 1`,
    [table, name]
  );
  return rows.length > 0;
}

const db = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
});

try {
  if (!process.env.DB_NAME) throw new Error('DB_NAME is not set in .env');
  for (const [table, column, definition] of COLUMNS) {
    if (await exists(db, 'COLUMNS', 'COLUMN_NAME', table, column)) {
      console.log(`skip  ${table}.${column}`);
      continue;
    }
    await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    console.log(`added ${table}.${column}`);
  }
  for (const [table, index, column] of INDEXES) {
    if (await exists(db, 'STATISTICS', 'INDEX_NAME', table, index)) continue;
    await db.query(`ALTER TABLE \`${table}\` ADD INDEX \`${index}\` (\`${column}\`)`);
    console.log(`added index ${index}`);
  }
  console.log('Phase 6B migration complete.');
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exitCode = 1;
} finally {
  await db.end();
}

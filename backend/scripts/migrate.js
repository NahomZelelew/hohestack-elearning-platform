import { pool } from '../src/config/db.js';

async function columnExists(table, column) {
  const [rows] = await pool.query(
    `SELECT 1
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND COLUMN_NAME = ?
      LIMIT 1`,
    [table, column]
  );
  return rows.length > 0;
}

async function tableExists(table) {
  const [rows] = await pool.query(
    `SELECT 1
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
      LIMIT 1`,
    [table]
  );
  return rows.length > 0;
}

async function getColumnType(table, column) {
  const [rows] = await pool.query(
    `SELECT COLUMN_TYPE AS columnType
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND COLUMN_NAME = ?
      LIMIT 1`,
    [table, column]
  );
  if (!rows.length) {
    throw new Error(`Column ${table}.${column} not found`);
  }
  return rows[0].columnType;
}

async function addCoursesIsFeatured() {
  if (await columnExists('courses', 'is_featured')) {
    console.log('[skip] courses.is_featured already exists');
    return;
  }
  await pool.query(
    `ALTER TABLE courses
    ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0 AFTER status`
  );
  console.log('[ok]   added courses.is_featured');
}

async function createContentReports() {
  if (await tableExists('content_reports')) {
    if (await columnExists('content_reports', 'target_type')) {
      console.log('[skip] content_reports already exists');
      return;
    }
    await pool.query('DROP TABLE content_reports');
    console.log('[ok]   dropped legacy content_reports table');
  }

  const userIdType = await getColumnType('users', 'id');

  await pool.query(
    `CREATE TABLE content_reports (
      id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      reporter_id  ${userIdType} NOT NULL,
      target_type  ENUM('course','lesson','exercise','quiz') NOT NULL,
      target_id    BIGINT UNSIGNED NOT NULL,
      reason       VARCHAR(255) NOT NULL,
      details      TEXT NULL,
      status       ENUM('open','resolved','dismissed') NOT NULL DEFAULT 'open',
      admin_notes  TEXT NULL,
      resolved_by  ${userIdType} NULL,
      resolved_at  TIMESTAMP NULL DEFAULT NULL,
      created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_content_reports_status (status, created_at),
      KEY idx_content_reports_target (target_type, target_id),
      KEY idx_content_reports_reporter (reporter_id),
      CONSTRAINT fk_content_reports_reporter
        FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_content_reports_resolver
        FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  );
  console.log('[ok]   created content_reports');
}

async function main() {
  try {
    console.log('Phase 6D migration starting...');
    await addCoursesIsFeatured();
    await createContentReports();
    console.log('Phase 6D migration complete.');
  } catch (err) {
    console.error('Phase 6D migration failed:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
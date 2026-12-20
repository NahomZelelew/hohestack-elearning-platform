import { pool } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { revokeAllUserSessions } from '../auth/auth.service.js';

const LIST_LIMIT = 200;

const TARGET_TABLES = {
  course: 'courses',
  lesson: 'lessons',
  exercise: 'exercises',
  quiz: 'quizzes',
};

const num = (v) => Number(v ?? 0);

// Escape LIKE wildcards so user input is matched literally.
const like = (q) => `%${String(q).trim().replace(/[\\%_]/g, '\\$&')}%`;

// Stats

export async function getPlatformStats() {
  const [[users]] = await pool.query(
    `SELECT COUNT(*)                             AS total,
      COALESCE(SUM(r.name = 'student'), 0)       AS students,
      COALESCE(SUM(r.name = 'instructor'), 0)    AS instructors,
      COALESCE(SUM(r.name = 'admin'), 0)         AS admins,
      COALESCE(SUM(u.status = 'active'), 0)      AS active,
      COALESCE(SUM(u.status = 'suspended'), 0)   AS suspended
      FROM users u
      JOIN roles r ON r.id = u.role_id`
  );

  const [[courses]] = await pool.query(
    `SELECT COUNT(*)                             AS total,
      COALESCE(SUM(status = 'published'), 0)     AS published,
      COALESCE(SUM(status = 'draft'), 0)         AS draft,
      COALESCE(SUM(status = 'archived'), 0)      AS archived,
      COALESCE(SUM(is_featured = 1), 0)          AS featured
      FROM courses`
  );

  const [[certs]] = await pool.query(
    `SELECT COUNT(*)                           AS total,
    COALESCE(SUM(revoked_at IS NULL), 0)       AS active,
    COALESCE(SUM(revoked_at IS NOT NULL), 0)   AS revoked
    FROM certificates`
  );

  const [[reports]] = await pool.query(
    `SELECT COALESCE(SUM(status = 'open'), 0) AS open,
      COUNT(*)                          AS total
      FROM content_reports`
  );

  return {
    users: {
      total: num(users.total),
      students: num(users.students),
      instructors: num(users.instructors),
      admins: num(users.admins),
      active: num(users.active),
      suspended: num(users.suspended),
    },
    courses: {
      total: num(courses.total),
      published: num(courses.published),
      draft: num(courses.draft),
      archived: num(courses.archived),
      featured: num(courses.featured),
    },
    certificates: {
      total: num(certs.total),
      active: num(certs.active),
      revoked: num(certs.revoked),
    },
    reports: {
      open: num(reports.open),
      total: num(reports.total),
    },
  };
}

// Users 

async function getUserById(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.email, u.full_name AS fullName, r.name AS role,
    u.status, u.audience_track AS audienceTrack, u.created_at AS createdAt
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE u.id = ?
    LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function listUsers({ q, role, status } = {}) {
  const where = [];
  const params = [];

  if (q && String(q).trim()) {
    where.push('(u.email LIKE ? OR u.full_name LIKE ?)');
    params.push(like(q), like(q));
  }
  if (role) {
    where.push('r.name = ?');
    params.push(role);
  }
  if (status) {
    where.push('u.status = ?');
    params.push(status);
  }

  const [rows] = await pool.query(
    `SELECT u.id, u.email, u.full_name AS fullName, r.name AS role,
    u.status, u.audience_track AS audienceTrack, u.created_at AS createdAt
    FROM users u
    JOIN roles r ON r.id = u.role_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY u.created_at DESC, u.id DESC
    LIMIT ${LIST_LIMIT}`,
    params
  );
  return rows;
}

export async function updateUserByAdmin(adminId, targetUserId, patch) {
  if (Number(adminId) === Number(targetUserId)) {
    throw ApiError.forbidden('You cannot modify your own account from the admin panel');
  }

  const target = await getUserById(targetUserId);
  if (!target) throw ApiError.notFound('User not found');

  const sets = [];
  const params = [];

  if (patch.role !== undefined) {
    const [roleRows] = await pool.query('SELECT id FROM roles WHERE name = ? LIMIT 1', [
      patch.role,
    ]);
    if (!roleRows.length) throw ApiError.badRequest(`Unknown role: ${patch.role}`);
    sets.push('role_id = ?');
    params.push(roleRows[0].id);
  }
  if (patch.status !== undefined) {
    sets.push('status = ?');
    params.push(patch.status);
  }
  if (!sets.length) throw ApiError.badRequest('No valid fields to update');

  params.push(targetUserId);
  await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);

  if (patch.status === 'suspended') {
    await revokeAllUserSessions(targetUserId);
  }

  return getUserById(targetUserId);
}
// Courses

const COURSE_SELECT = `
  SELECT c.id, c.title, c.slug, c.status, c.is_featured AS isFeatured,
  c.audience, c.difficulty, c.created_at    AS createdAt,
  c.instructor_id AS instructorId,
  iu.full_name AS instructorName, iu.email  AS instructorEmail,
  (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollmentCount FROM courses c LEFT JOIN users iu ON iu.id = c.instructor_id`;

const mapCourse = (row) => ({
  ...row,
  isFeatured: Boolean(row.isFeatured),
  enrollmentCount: num(row.enrollmentCount),
});

async function getCourseById(courseId) {
  const [rows] = await pool.query(`${COURSE_SELECT} WHERE c.id = ? LIMIT 1`, [courseId]);
  return rows[0] ? mapCourse(rows[0]) : null;
}

export async function listCourses({ q, status } = {}) {
  const where = [];
  const params = [];

  if (q && String(q).trim()) {
    where.push('(c.title LIKE ? OR c.slug LIKE ? OR iu.full_name LIKE ?)');
    params.push(like(q), like(q), like(q));
  }
  if (status) {
    where.push('c.status = ?');
    params.push(status);
  }

  const [rows] = await pool.query(
    `${COURSE_SELECT}
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY c.created_at DESC, c.id DESC
      LIMIT ${LIST_LIMIT}`,
    params
  );
  return rows.map(mapCourse);
}

export async function updateCourseByAdmin(courseId, patch) {
  const current = await getCourseById(courseId);
  if (!current) throw ApiError.notFound('Course not found');

  const nextStatus = patch.status ?? current.status;
  let nextFeatured = patch.isFeatured ?? current.isFeatured;

  if (patch.isFeatured === true && nextStatus !== 'published') {
    throw ApiError.badRequest('Only published courses can be featured');
  }
  // A course that leaves "published" is automatically un-featured.
  if (nextStatus !== 'published') nextFeatured = false;

  await pool.query('UPDATE courses SET status = ?, is_featured = ? WHERE id = ?', [
    nextStatus,
    nextFeatured ? 1 : 0,
    courseId,
  ]);

  return getCourseById(courseId);
}
// Certificates 

const CERT_SELECT = `
  SELECT ce.id, ce.certificate_code AS certificateCode, ce.issued_at AS issuedAt,
  ce.revoked_at AS revokedAt, ce.revoked_reason AS revokedReason,
  e.user_id AS userId, u.full_name AS userName, u.email AS userEmail,
  e.course_id AS courseId, c.title AS courseTitle,
  CASE WHEN ce.revoked_at IS NULL THEN 'active' ELSE 'revoked' END AS status
  FROM certificates ce
  JOIN enrollments e ON e.id = ce.enrollment_id
  JOIN users u ON u.id = e.user_id
  JOIN courses c ON c.id = e.course_id`;

export async function listCertificates({ q } = {}) {
  const params = [];
  let whereSql = '';

  if (q && String(q).trim()) {
    whereSql = `WHERE (ce.certificate_code LIKE ? OR u.email LIKE ?
                    OR u.full_name LIKE ? OR c.title LIKE ?)`;
    const pattern = like(q);
    params.push(pattern, pattern, pattern, pattern);
  }

  const [rows] = await pool.query(
    `${CERT_SELECT}
      ${whereSql}
      ORDER BY ce.issued_at DESC, ce.id DESC
      LIMIT ${LIST_LIMIT}`,
    params
  );
  return rows;
}

export async function toggleCertificateRevoke(code, { revoke, reason }) {
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';

  if (revoke === true && !cleanReason) {
    throw ApiError.badRequest('A reason is required when revoking a certificate');
  }

  const [existing] = await pool.query(
    'SELECT id FROM certificates WHERE certificate_code = ? LIMIT 1',
    [code]
  );
  if (!existing.length) throw ApiError.notFound('Certificate not found');

  if (revoke === true) {
    await pool.query(
      'UPDATE certificates SET revoked_at = NOW(), revoked_reason = ? WHERE certificate_code = ?',
      [cleanReason, code]
    );
  } else {
    await pool.query(
      'UPDATE certificates SET revoked_at = NULL, revoked_reason = NULL WHERE certificate_code = ?',
      [code]
    );
  }

  const [rows] = await pool.query(`${CERT_SELECT} WHERE ce.certificate_code = ? LIMIT 1`, [code]);
  return rows[0];
}

// Content reports

const REPORT_SELECT = `
  SELECT cr.id, cr.reporter_id AS reporterId,
  ru.full_name AS reporterName, ru.email AS reporterEmail,
  cr.target_type AS targetType, cr.target_id AS targetId,
  CASE cr.target_type
    WHEN 'course'   THEN tc.title
    WHEN 'lesson'   THEN tl.title
    WHEN 'exercise' THEN te.title
    WHEN 'quiz'     THEN tq.title
    END AS targetTitle,
    cr.reason, cr.details, cr.status,
    cr.admin_notes AS adminNotes,
    cr.resolved_by AS resolvedBy, au.full_name AS resolvedByName,
    cr.resolved_at AS resolvedAt, cr.created_at AS createdAt
    FROM content_reports cr
    JOIN users ru ON ru.id = cr.reporter_id
    LEFT JOIN users au ON au.id = cr.resolved_by
    LEFT JOIN courses   tc ON cr.target_type = 'course'   AND tc.id = cr.target_id
    LEFT JOIN lessons   tl ON cr.target_type = 'lesson'   AND tl.id = cr.target_id
    LEFT JOIN exercises te ON cr.target_type = 'exercise' AND te.id = cr.target_id
    LEFT JOIN quizzes   tq ON cr.target_type = 'quiz'     AND tq.id = cr.target_id`;

async function getReportById(reportId) {
  const [rows] = await pool.query(`${REPORT_SELECT} WHERE cr.id = ? LIMIT 1`, [reportId]);
  return rows[0] || null;
}

export async function createContentReport(reporterId, data) {
  const table = TARGET_TABLES[data.targetType];
  if (!table) throw ApiError.badRequest('Invalid target type');

  const [targets] = await pool.query(`SELECT id FROM ${table} WHERE id = ? LIMIT 1`, [
    data.targetId,
  ]);
  if (!targets.length) throw ApiError.notFound(`${data.targetType} not found`);

  const [dupes] = await pool.query(
    `SELECT id FROM content_reports
      WHERE reporter_id = ? AND target_type = ? AND target_id = ? AND status = 'open'
      LIMIT 1`,
    [reporterId, data.targetType, data.targetId]
  );
  if (dupes.length) {
    throw ApiError.badRequest('You already have an open report for this content');
  }

  const [result] = await pool.query(
    `INSERT INTO content_reports (reporter_id, target_type, target_id, reason, details)
    VALUES (?, ?, ?, ?, ?)`,
    [reporterId, data.targetType, data.targetId, data.reason, data.details ?? null]
  );

  return getReportById(result.insertId);
}

export async function listContentReports({ status } = {}) {
  const params = [];
  let whereSql = '';
  if (status) {
    whereSql = 'WHERE cr.status = ?';
    params.push(status);
  }

  const [rows] = await pool.query(
    `${REPORT_SELECT}
      ${whereSql}
      ORDER BY (cr.status = 'open') DESC, cr.created_at DESC, cr.id DESC
      LIMIT ${LIST_LIMIT}`,
    params
  );
  return rows;
}

export async function resolveContentReport(adminId, reportId, patch) {
  const report = await getReportById(reportId);
  if (!report) throw ApiError.notFound('Report not found');
  if (report.status !== 'open') {
    throw ApiError.badRequest(`Report was already ${report.status}`);
  }

  await pool.query(
    `UPDATE content_reports
        SET status = ?, admin_notes = ?, resolved_by = ?, resolved_at = NOW()
      WHERE id = ? AND status = 'open'`,
    [patch.status, patch.adminNotes ?? null, adminId, reportId]
  );

  return getReportById(reportId);
}
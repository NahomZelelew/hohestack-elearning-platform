import { Router } from 'express';
import { pool } from '../../config/db.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize, ROLES } from '../../middleware/authorize.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.get('/student/overview', authorize(ROLES.STUDENT), asyncHandler(async (req, res) => {
  const [[row]] = await pool.execute('SELECT COUNT(*) AS enrolledCourses FROM enrollments WHERE user_id = ?', [req.user.id]);
  res.json({ role: 'student', enrolledCourses: row.enrolledCourses });
}));

router.get('/instructor/overview', authorize(ROLES.INSTRUCTOR), asyncHandler(async (req, res) => {
  const [[row]] = await pool.execute('SELECT COUNT(*) AS courses FROM courses WHERE instructor_id = ?', [req.user.id]);
  res.json({ role: 'instructor', courses: row.courses });
}));

router.get('/admin/overview', authorize(ROLES.ADMIN), asyncHandler(async (_req, res) => {
  const [roleRows] = await pool.execute(
    `SELECT r.name, COUNT(u.id) AS total FROM roles r LEFT JOIN users u ON u.role_id = r.id GROUP BY r.id, r.name`,
  );
  const [[courses]] = await pool.execute('SELECT COUNT(*) AS total FROM courses');
  const counts = Object.fromEntries(roleRows.map((r) => [r.name.toLowerCase(), r.total]));
  res.json({
    role: 'admin',
    students: counts.student ?? 0,
    instructors: counts.instructor ?? 0,
    admins: counts.admin ?? 0,
    courses: courses.total,
  });
}));

export default router;

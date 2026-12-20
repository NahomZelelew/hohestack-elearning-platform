import { pool } from '../../config/db.js';

export async function recalculateCourseProgress(userId, courseId, db = pool) {
  const [enrollments] = await db.query(
    `SELECT id, status FROM enrollments
      WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')
      LIMIT 1`,
    [userId, courseId]
  );
  if (!enrollments.length) return null;
  const enrollment = enrollments[0];

  const [[lessonStats]] = await db.query(
    `SELECT (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ? AND          l.status = 'published') AS total,
    (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id JOIN course_modules m ON m.id = l.module_id WHERE lp.enrollment_id = ? AND lp.status = 'completed'  AND m.course_id = ? AND l.status = 'published') AS done`,
    [courseId, enrollment.id, courseId]
  );

  const [[exerciseStats]] = await db.query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END), 0) AS passed, COALESCE(SUM(CASE WHEN is_required = 1 AND passed = 0 THEN 1 ELSE 0 END), 0) AS reqRemaining FROM (
    SELECT e.id, e.is_required, EXISTS(
    SELECT 1 FROM exercise_submissions s WHERE s.exercise_id = e.id AND s.user_id = ? AND s.is_correct = 1) AS passed FROM exercises e WHERE e.course_id = ? AND e.status = 'published') t`,
    [userId, courseId]
  );

  const [[quizStats]] = await db.query(
    `SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END), 0) AS passed,
      COALESCE(SUM(CASE WHEN is_required = 1 AND passed = 0 THEN 1 ELSE 0 END), 0) AS reqRemaining
      FROM (
      SELECT q.id, q.is_required,EXISTS(
      SELECT 1 FROM quiz_attempts a
      WHERE a.quiz_id = q.id AND a.user_id = ? AND a.status = 'submitted' AND a.passed = 1) AS passed FROM quizzes q
      WHERE q.course_id = ? AND q.status = 'published') t`,
    [userId, courseId]
  );

  const lessonsTotal = Number(lessonStats.total);
  const lessonsDone = Number(lessonStats.done);
  const exercisesTotal = Number(exerciseStats.total);
  const exercisesPassed = Number(exerciseStats.passed);
  const quizzesTotal = Number(quizStats.total);
  const quizzesPassed = Number(quizStats.passed);

  const totalItems = lessonsTotal + exercisesTotal + quizzesTotal;
  const completedItems = lessonsDone + exercisesPassed + quizzesPassed;
  const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const eligible =
    lessonsTotal > 0 &&
    lessonsDone >= lessonsTotal &&
    Number(exerciseStats.reqRemaining) === 0 &&
    Number(quizStats.reqRemaining) === 0;

  if (eligible) {
    await db.query(
      `UPDATE enrollments
          SET status = 'completed', completed_at = COALESCE(completed_at, NOW())
        WHERE id = ?`,
      [enrollment.id]
    );
    await db.query('INSERT IGNORE INTO certificates (enrollment_id) VALUES (?)', [enrollment.id]);
  } else if (enrollment.status === 'completed') {
    await db.query(
      `UPDATE enrollments SET status = 'active', completed_at = NULL WHERE id = ?`,
      [enrollment.id]
    );
  }

  const [[certRow]] = await db.query(
    `SELECT certificate_code FROM certificates
      WHERE enrollment_id = ? AND revoked_at IS NULL
      LIMIT 1`,
    [enrollment.id]
  );

  return {
    lessons: { completed: lessonsDone, total: lessonsTotal },
    exercises: { passed: exercisesPassed, total: exercisesTotal },
    quizzes: { passed: quizzesPassed, total: quizzesTotal },
    percent,
    eligible,
    certificateCode: certRow?.certificate_code ?? null,
  };
}

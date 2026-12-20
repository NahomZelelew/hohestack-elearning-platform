import { pool } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { recalculateCourseProgress } from '../certificates/progress.service.js';

function toPercent(done, total) {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

function formatEnrollment(row) {
  return {
    id: row.id,
    courseId: row.course_id,
    status: row.status,
    lastLessonId: row.last_lesson_id,
    lastAccessedAt: row.last_accessed_at,
    enrolledAt: row.enrolled_at,
    completedAt: row.completed_at,
  };
}

// Returns the enrollment if the user is actively enrolled, otherwise throws.
async function getActiveEnrollment(db, userId, courseId) {
  const [rows] = await db.query(
    'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?',
    [userId, courseId]
  );
  if (rows.length === 0 || rows[0].status === 'dropped') {
    throw new ApiError(403, 'You are not enrolled in this course');
  }
  return rows[0];
}

async function findPublishedLesson(db, courseId, lessonId) {
  const [rows] = await db.query(
    `SELECT l.id, l.title, l.slug, l.content, l.video_url, l.story_intro, l.position, l.estimated_minutes, l.module_id, m.title AS module_title FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE l.id = ? AND m.course_id = ? AND l.status = 'published'`,
    [lessonId, courseId]
  );
  if (rows.length === 0) {
    throw new ApiError(404, 'Lesson not found');
  }
  return rows[0];
}

async function syncEnrollmentStatus(db, enrollmentId, courseId) {
  const [[counts]] = await db.query(
    `SELECT
      (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ? AND l.status = 'published') AS total,
      (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id JOIN course_modules m ON m.id = l.module_id WHERE lp.enrollment_id = ? AND lp.status = 'completed'  AND m.course_id = ? AND l.status = 'published') AS done`,
    [courseId, enrollmentId, courseId]
  );

  const total = Number(counts.total);
  const done = Number(counts.done);
  const finished = total > 0 && done >= total;

  if (finished) {
    await db.query(
      `UPDATE enrollments
          SET status = 'completed', completed_at = COALESCE(completed_at, NOW())
        WHERE id = ? AND status <> 'dropped'`,
      [enrollmentId]
    );
  } else {
    await db.query(
      `UPDATE enrollments
          SET status = 'active', completed_at = NULL
        WHERE id = ? AND status = 'completed'`,
      [enrollmentId]
    );
  }

  return {
    completed: done,
    total,
    percent: toPercent(done, total),
    enrollmentStatus: finished ? 'completed' : 'active',
  };
}

export async function enrollInCourse(userId, courseId) {
  const [courses] = await pool.query(
    "SELECT id FROM courses WHERE id = ? AND status = 'published'",
    [courseId]
  );
  if (courses.length === 0) {
    throw new ApiError(404, 'Course not found');
  }

  const [result] = await pool.query(
    `INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)
    ON DUPLICATE KEY UPDATE status = IF(status = 'dropped', 'active', status)`,
    [userId, courseId]
  );
  const created = result.affectedRows === 1;

  let [[enrollment]] = await pool.query(
    'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?',
    [userId, courseId]
  );

  if (!created) {
    await syncEnrollmentStatus(pool, enrollment.id, courseId);
    [[enrollment]] = await pool.query('SELECT * FROM enrollments WHERE id = ?', [enrollment.id]);
  }

  return { enrollment: formatEnrollment(enrollment), created };
}

export async function listMyEnrollments(userId) {
  const [rows] = await pool.query(
    `SELECT e.id, e.course_id, e.status, e.last_lesson_id, e.last_accessed_at, e.enrolled_at, e.completed_at, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, c.estimated_duration_minutes, u.full_name AS instructor_name, ll.title AS last_lesson_title, ll.slug AS last_lesson_slug,
    (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = c.id AND l.status = 'published') AS total_lessons,                          (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id JOIN course_modules m ON m.id = l.module_id WHERE lp.enrollment_id = e.id AND lp.status = 'completed' AND m.course_id = c.id AND l.status = 'published') AS completed_lessons FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN users u ON u.id = c.instructor_id LEFT JOIN lessons ll ON ll.id = e.last_lesson_id WHERE e.user_id = ? AND e.status <> 'dropped' ORDER BY COALESCE(e.last_accessed_at, e.enrolled_at) DESC`, [userId]
  );

  return rows.map((row) => {
    const total = Number(row.total_lessons);
    const done = Number(row.completed_lessons);
    return {
      enrollmentId: row.id,
      status: row.status,
      enrolledAt: row.enrolled_at,
      lastAccessedAt: row.last_accessed_at,
      completedAt: row.completed_at,
      course: {
        id: row.course_id,
        title: row.title,
        slug: row.slug,
        shortDescription: row.short_description,
        thumbnailUrl: row.thumbnail_url,
        difficulty: row.difficulty,
        estimatedDurationMinutes: row.estimated_duration_minutes,
        instructorName: row.instructor_name,
      },
      progress: {
        completed: done,
        total,
        percent: toPercent(done, total),
      },
      lastLesson: row.last_lesson_id
        ? { id: row.last_lesson_id, title: row.last_lesson_title, slug: row.last_lesson_slug }
        : null,
    };
  });
}

export async function getCourseOutline(userId, courseId) {
  const enrollment = await getActiveEnrollment(pool, userId, courseId);

  const [courses] = await pool.query(
    `SELECT id, title, slug, short_description, thumbnail_url, difficulty, audience, story_theme, estimated_duration_minutes, pass_percentage FROM courses WHERE id = ?`,
    [courseId]
  );
  if (courses.length === 0) {
    throw new ApiError(404, 'Course not found');
  }
  const course = courses[0];

  const [modules] = await pool.query(
    `SELECT id, title, description, position
      FROM course_modules
      WHERE course_id = ?
      ORDER BY position, id`,
    [courseId]
  );

  const [lessons] = await pool.query(
    `SELECT l.id, l.module_id, l.title, l.slug, l.position, l.estimated_minutes, l.is_preview
      FROM lessons l
      JOIN course_modules m ON m.id = l.module_id
      WHERE m.course_id = ? AND l.status = 'published'
      ORDER BY m.position, m.id, l.position, l.id`,
    [courseId]
  );

  const [progressRows] = await pool.query(
    'SELECT lesson_id, status FROM lesson_progress WHERE enrollment_id = ?',
    [enrollment.id]
  );
  const statusByLesson = new Map(progressRows.map((p) => [p.lesson_id, p.status]));

  let completedCount = 0;
  const lessonsByModule = new Map();
  for (const lesson of lessons) {
    const status = statusByLesson.get(lesson.id) ?? 'not_started';
    if (status === 'completed') completedCount += 1;

    if (!lessonsByModule.has(lesson.module_id)) {
      lessonsByModule.set(lesson.module_id, []);
    }
    lessonsByModule.get(lesson.module_id).push({
      id: lesson.id,
      title: lesson.title,
      slug: lesson.slug,
      position: lesson.position,
      estimatedMinutes: lesson.estimated_minutes,
      isPreview: Boolean(lesson.is_preview),
      status,
    });
  }

  const progressSummary = await recalculateCourseProgress(userId, courseId);

  return {
    course: {
      id: course.id,
      title: course.title,
      slug: course.slug,
      shortDescription: course.short_description,
      thumbnailUrl: course.thumbnail_url,
      difficulty: course.difficulty,
      audience: course.audience,
      storyTheme: course.story_theme,
      estimatedDurationMinutes: course.estimated_duration_minutes,
      passPercentage: course.pass_percentage,
    },
    enrollment: {
      id: enrollment.id,
      status: progressSummary?.eligible ? 'completed' : enrollment.status,
      lastLessonId: enrollment.last_lesson_id,
      progress: {
        completed: completedCount,
        total: lessons.length,
        percent: progressSummary?.percent ?? toPercent(completedCount, lessons.length),
      },
    },
    progressSummary,
    modules: modules.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      position: m.position,
      lessons: lessonsByModule.get(m.id) ?? [],
    })),
  };
}

export async function getLesson(userId, courseId, lessonId) {
  const enrollment = await getActiveEnrollment(pool, userId, courseId);
  const lesson = await findPublishedLesson(pool, courseId, lessonId);

  const [resources] = await pool.query(
    `SELECT id, title, file_url, mime_type, size_bytes
      FROM lesson_resources
      WHERE lesson_id = ?
      ORDER BY id`,
    [lessonId]
  );

  const [orderedLessons] = await pool.query(
    `SELECT l.id, l.title, l.slug
      FROM lessons l
      JOIN course_modules m ON m.id = l.module_id
      WHERE m.course_id = ? AND l.status = 'published'
      ORDER BY m.position, m.id, l.position, l.id`,
    [courseId]
  );
  const index = orderedLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = index > 0 ? orderedLessons[index - 1] : null;
  const nextLesson = index >= 0 && index < orderedLessons.length - 1 ? orderedLessons[index + 1] : null;

  await pool.query(
    `INSERT INTO lesson_progress (enrollment_id, lesson_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE last_viewed_at = NOW()`,
    [enrollment.id, lessonId]
  );
  await pool.query(
    'UPDATE enrollments SET last_lesson_id = ?, last_accessed_at = NOW() WHERE id = ?',
    [lessonId, enrollment.id]
  );

  const [[progress]] = await pool.query(
    `SELECT status, first_viewed_at, last_viewed_at, completed_at FROM lesson_progress
      WHERE enrollment_id = ? AND lesson_id = ?`,
    [enrollment.id, lessonId]
  );

  return {
    lesson: {
      id: lesson.id,
      title: lesson.title,
      slug: lesson.slug,
      content: lesson.content,
      videoUrl: lesson.video_url,
      storyIntro: lesson.story_intro,
      position: lesson.position,
      estimatedMinutes: lesson.estimated_minutes,
      moduleId: lesson.module_id,
      moduleTitle: lesson.module_title,
    },
    resources: resources.map((r) => ({
      id: r.id,
      title: r.title,
      fileUrl: r.file_url,
      mimeType: r.mime_type,
      sizeBytes: r.size_bytes,
    })),
    progress: {
      status: progress.status,
      firstViewedAt: progress.first_viewed_at,
      lastViewedAt: progress.last_viewed_at,
      completedAt: progress.completed_at,
    },
    prevLesson: prevLesson ? { id: prevLesson.id, title: prevLesson.title, slug: prevLesson.slug } : null,
    nextLesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title, slug: nextLesson.slug } : null,
  };
}

export async function setLessonCompletion(userId, courseId, lessonId, completed) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const enrollment = await getActiveEnrollment(conn, userId, courseId);
    await findPublishedLesson(conn, courseId, lessonId);

    const [existing] = await conn.query(
      'SELECT status FROM lesson_progress WHERE enrollment_id = ? AND lesson_id = ? FOR UPDATE',
      [enrollment.id, lessonId]
    );

    const markCompleted =
      completed !== undefined ? completed : !(existing.length > 0 && existing[0].status === 'completed');
    const status = markCompleted ? 'completed' : 'in_progress';

    await conn.query(
      `INSERT INTO lesson_progress (enrollment_id, lesson_id, status, completed_at) VALUES (?, ?, ?, IF(? = 'completed', NOW(), NULL)) ON DUPLICATE KEY UPDATE   status = VALUES(status),   completed_at = IF(VALUES(status) = 'completed', COALESCE(completed_at, NOW()), NULL),   last_viewed_at = NOW()`,
      [enrollment.id, lessonId, status, status]
    );

    await conn.query(
      'UPDATE enrollments SET last_lesson_id = ?, last_accessed_at = NOW() WHERE id = ?',
      [lessonId, enrollment.id]
    );

    const progress = await syncEnrollmentStatus(conn, enrollment.id, courseId);

    await conn.commit();

    const progressSummary = await recalculateCourseProgress(userId, courseId);

    return {
      lessonId,
      status,
      enrollmentStatus: progressSummary?.eligible ? 'completed' : progress.enrollmentStatus,
      progress: {
        completed: progress.completed,
        total: progress.total,
        percent: progressSummary?.percent ?? progress.percent,
      },
      progressSummary,
      certificateCode: progressSummary?.certificateCode ?? null,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function dropEnrollment(userId, courseId) {
  const [result] = await pool.query(
    `UPDATE enrollments SET status = 'dropped'
      WHERE user_id = ? AND course_id = ? AND status <> 'dropped'`,
    [userId, courseId]
  );
  if (result.affectedRows === 0) {
    throw new ApiError(404, 'Enrollment not found');
  }
  return { courseId, status: 'dropped' };
}
import { pool } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { recalculateCourseProgress } from '../certificates/progress.service.js';

const COLUMNS = {
  lessonId: 'lesson_id',
  title: 'title',
  instructions: 'instructions',
  exerciseType: 'exercise_type',
  starterHtml: 'starter_html',
  starterCss: 'starter_css',
  starterJs: 'starter_js',
  solutionHtml: 'solution_html',
  solutionCss: 'solution_css',
  solutionJs: 'solution_js',
  checkConfig: 'check_config',
  hint: 'hint',
  points: 'points',
  position: 'position',
  isRequired: 'is_required',
  status: 'status',
};

const select = (keys) => keys.map((k) => `e.${COLUMNS[k]} AS ${k}`).join(', ');
const BASE = 'e.id, e.course_id AS courseId';
const STUDENT_COLS = `${BASE}, ${select(Object.keys(COLUMNS).filter((k) => !k.startsWith('solution')))}`;
const INSTRUCTOR_COLS = `${BASE}, ${select(Object.keys(COLUMNS))}`;
const ENROLLED = `SELECT id FROM enrollments
  WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')`;

function parseJson(value) {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

const format = (row) => ({
  ...row,
  checkConfig: parseJson(row.checkConfig),
  isRequired: Boolean(row.isRequired),
});

function toColumns(data) {
  const row = {};
  for (const [key, column] of Object.entries(COLUMNS)) {
    if (data[key] === undefined) continue;
    row[column] =
      key === 'checkConfig' && data[key] !== null ? JSON.stringify(data[key]) : data[key];
  }
  return row;
}

async function assertEnrolled(userId, courseId) {
  const [rows] = await pool.execute(`${ENROLLED} LIMIT 1`, [userId, courseId]);
  if (!rows.length) throw ApiError.forbidden('You are not enrolled in this course');
}

async function assertCourseOwner(courseId, user) {
  const [[course]] = await pool.execute('SELECT instructor_id FROM courses WHERE id = ?', [courseId]);
  if (!course) throw ApiError.notFound('Course not found');
  if (user.role !== 'admin' && Number(course.instructor_id) !== Number(user.id)) {
    throw ApiError.forbidden('You do not own this course');
  }
}

async function assertLessonInCourse(lessonId, courseId) {
  if (lessonId === undefined || lessonId === null) return;
  const [rows] = await pool.execute(
    `SELECT l.id FROM lessons l
     JOIN course_modules m ON m.id = l.module_id
     WHERE l.id = ? AND m.course_id = ?`,
    [lessonId, courseId]
  );
  if (!rows.length) throw ApiError.badRequest('Lesson does not belong to this course');
}

async function getOwnedExercise(exerciseId, user) {
  const [[exercise]] = await pool.execute('SELECT course_id FROM exercises WHERE id = ?', [exerciseId]);
  if (!exercise) throw ApiError.notFound('Exercise not found');
  await assertCourseOwner(exercise.course_id, user);
  return exercise;
}

async function getForInstructor(exerciseId) {
  const [[row]] = await pool.execute(
    `SELECT ${INSTRUCTOR_COLS} FROM exercises e WHERE e.id = ?`,
    [exerciseId]
  );
  return format(row);
}

export async function listForStudent(userId, courseId, lessonId) {
  await assertEnrolled(userId, courseId);

  const params = [userId, userId, courseId];
  if (lessonId) params.push(lessonId);

  const [rows] = await pool.execute(
    `SELECT ${STUDENT_COLS},
       p.attemptsCount, p.bestScore, p.passed,
       s.submitted_html AS submittedHtml,
       s.submitted_css AS submittedCss,
       s.submitted_js AS submittedJs
     FROM exercises e
     LEFT JOIN (
       SELECT exercise_id, COUNT(*) AS attemptsCount, MAX(score) AS bestScore,
              MAX(is_correct) AS passed, MAX(attempt_no) AS lastAttempt
       FROM exercise_submissions
       WHERE user_id = ?
       GROUP BY exercise_id
     ) p ON p.exercise_id = e.id
     LEFT JOIN exercise_submissions s
       ON s.exercise_id = e.id AND s.user_id = ? AND s.attempt_no = p.lastAttempt
     WHERE e.course_id = ? AND e.status = 'published'
      ${lessonId ? 'AND e.lesson_id = ?' : ''}
     ORDER BY e.position ASC, e.id ASC`,
    params
  );

  return rows.map((row) => ({
    ...format(row),
    passed: Boolean(Number(row.passed)),
    bestScore: row.bestScore === null ? null : Number(row.bestScore),
    attemptsCount: Number(row.attemptsCount ?? 0),
  }));
}

export async function submit(userId, exerciseId, body) {
  const [[exercise]] = await pool.execute(
    `SELECT course_id, points FROM exercises WHERE id = ? AND status = 'published'`,
    [exerciseId]
  );
  if (!exercise) throw ApiError.notFound('Exercise not found');

  const maxPoints = Number(exercise.points);
  const testResults = body.testResults ?? null;
  let score = 0;
  if (Array.isArray(testResults) && testResults.length > 0) {
    const passedCount = testResults.filter((t) => Boolean(t?.passed)).length;
    score = Math.round((passedCount / testResults.length) * maxPoints);
  } else if (body.passed) {
    score = maxPoints;
  }
  const feedback = body.feedback ?? null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [enrolled] = await conn.execute(`${ENROLLED} FOR UPDATE`, [userId, exercise.course_id]);
    if (!enrolled.length) throw ApiError.forbidden('You are not enrolled in this course');

    const [[{ attemptNo }]] = await conn.execute(
      `SELECT COALESCE(MAX(attempt_no), 0) + 1 AS attemptNo
      FROM exercise_submissions WHERE exercise_id = ? AND user_id = ?`,
      [exerciseId, userId]
    );

    await conn.execute(
      `INSERT INTO exercise_submissions
      (exercise_id, user_id, attempt_no, submitted_html, submitted_css, submitted_js,
      is_correct, score, test_results, feedback, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        exerciseId, userId, attemptNo,
        body.html ?? '', body.css ?? '', body.js ?? '',
        body.passed ? 1 : 0, score,
        testResults === null ? null : JSON.stringify(testResults),
        feedback,
      ]
    );

    await conn.commit();

    const progressSummary = body.passed
      ? await recalculateCourseProgress(userId, exercise.course_id)
      : null;

    return {
      attemptNo: Number(attemptNo),
      isCorrect: body.passed,
      score,
      testResults,
      feedback,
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

export async function listForInstructor(courseId, user) {
  await assertCourseOwner(courseId, user);
  const [rows] = await pool.execute(
    `SELECT ${INSTRUCTOR_COLS} FROM exercises e
    WHERE e.course_id = ? ORDER BY e.position ASC, e.id ASC`,
    [courseId]
  );
  return rows.map(format);
}

export async function create(courseId, user, body) {
  await assertCourseOwner(courseId, user);
  await assertLessonInCourse(body.lessonId, courseId);

  const row = toColumns({
    checkConfig: { tests: [] },
    points: 10,
    position: 0,
    isRequired: true,
    status: 'draft',
    ...body,
  });
  const [result] = await pool.query('INSERT INTO exercises SET ?', [{ ...row, course_id: courseId }]);
  return getForInstructor(result.insertId);
}

export async function update(exerciseId, user, body) {
  const exercise = await getOwnedExercise(exerciseId, user);
  await assertLessonInCourse(body.lessonId, exercise.course_id);

  const row = toColumns(body);
  if (!Object.keys(row).length) throw ApiError.badRequest('No valid fields to update');

  await pool.query('UPDATE exercises SET ? WHERE id = ?', [row, exerciseId]);
  return getForInstructor(exerciseId);
}

export async function remove(exerciseId, user) {
  await getOwnedExercise(exerciseId, user);
  try {
    await pool.execute('DELETE FROM exercises WHERE id = ?', [exerciseId]);
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      throw ApiError.conflict('Exercise has submissions. Set it to draft instead');
    }
    throw err;
  }
  return { id: exerciseId };
}

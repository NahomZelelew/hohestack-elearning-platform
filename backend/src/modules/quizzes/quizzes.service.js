import { pool } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { recalculateCourseProgress } from '../certificates/progress.service.js';

const GRACE_SECONDS = 15;

// Generic helpers

const toBool = (v) => v === 1 || v === true;
const toNum = (v) => (v === null || v === undefined ? null : Number(v));
const round2 = (n) => Math.round(n * 100) / 100;

function mapDbError(err) {
  if (err instanceof ApiError) return err;
  if (err?.code === 'ER_ROW_IS_REFERENCED_2' || err?.code === 'ER_ROW_IS_REFERENCED') {
    return ApiError.conflict(
      'This item is referenced by student attempts and cannot be changed this way. Set the quiz to draft instead.'
    );
  }
  return err;
}

async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
    }
    throw mapDbError(err);
  } finally {
    conn.release();
  }
}

const NULLABLE_TEXT = new Set(['description', 'explanation']);

function buildSet(fieldMap, input) {
  const sets = [];
  const params = [];
  for (const [key, column] of Object.entries(fieldMap)) {
    let value = input[key];
    if (value === undefined) continue;
    if (typeof value === 'boolean') value = value ? 1 : 0;
    else if (typeof value === 'string') {
      value = value.trim();
      if (value === '' && NULLABLE_TEXT.has(key)) value = null;
    }
    sets.push(`${column} = ?`);
    params.push(value);
  }
  return { sets, params };
}

function groupBy(rows, key) {
  const map = new Map();
  for (const row of rows) {
    const k = Number(row[key]);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(row);
  }
  return map;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(items, seed) {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const orderQuestions = (questions, shuffle, attemptId) =>
  shuffle ? seededShuffle(questions, Number(attemptId)) : questions;

// Mappers

const mapQuizRow = (r) => ({
  id: r.id,
  courseId: r.course_id,
  moduleId: r.module_id,
  title: r.title,
  description: r.description,
  timeLimitMinutes: r.time_limit_minutes,
  passPercentage: r.pass_percentage,
  maxAttempts: r.max_attempts,
  isRequired: toBool(r.is_required),
  shuffleQuestions: toBool(r.shuffle_questions),
  status: r.status,
});

async function loadQuestionTree(db, quizIds, { includeAnswers }) {
  const tree = new Map(quizIds.map((qid) => [Number(qid), []]));
  if (quizIds.length === 0) return tree;

  const [qRows] = await db.query(
    `SELECT id, quiz_id, question_type, body, ${includeAnswers ? 'explanation,' : ''} points, position
      FROM questions
      WHERE quiz_id IN (?)
      ORDER BY quiz_id ASC, position ASC, id ASC`,
    [quizIds]
  );
  if (qRows.length === 0) return tree;

  const questionIds = qRows.map((r) => r.id);

  const [oRows] = await db.query(
    `SELECT id, question_id, body, ${includeAnswers ? 'is_correct,' : ''} position
      FROM question_options
      WHERE question_id IN (?)
      ORDER BY question_id ASC, position ASC, id ASC`,
    [questionIds]
  );
  const optionsByQuestion = groupBy(oRows, 'question_id');

  let acceptedByQuestion = new Map();
  if (includeAnswers) {
    const [aRows] = await db.query(
      `SELECT id, question_id, answer_text, case_sensitive
        FROM question_accepted_answers
        WHERE question_id IN (?)
        ORDER BY question_id ASC, id ASC`,
      [questionIds]
    );
    acceptedByQuestion = groupBy(aRows, 'question_id');
  }

  for (const r of qRows) {
    const question = {
      id: r.id,
      quizId: r.quiz_id,
      questionType: r.question_type,
      body: r.body,
      points: r.points,
      position: r.position,
      options: (optionsByQuestion.get(Number(r.id)) ?? []).map((o) =>
        includeAnswers
          ? { id: o.id, body: o.body, isCorrect: toBool(o.is_correct), position: o.position }
          : { id: o.id, body: o.body, position: o.position }
      ),
    };
    if (includeAnswers) {
      question.explanation = r.explanation;
      question.acceptedAnswers = (acceptedByQuestion.get(Number(r.id)) ?? []).map((a) => ({
        id: a.id,
        answerText: a.answer_text,
        caseSensitive: toBool(a.case_sensitive),
      }));
    }
    tree.get(Number(r.quiz_id)).push(question);
  }
  return tree;
}

async function hydrateInstructorQuizzes(db, quizRows) {
  const tree = await loadQuestionTree(db, quizRows.map((r) => r.id), { includeAnswers: true });
  return quizRows.map((r) => ({ ...mapQuizRow(r), questions: tree.get(Number(r.id)) ?? [] }));
}

async function loadQuestionById(db, questionId) {
  const [[row]] = await db.query('SELECT quiz_id FROM questions WHERE id = ?', [questionId]);
  if (!row) throw ApiError.notFound('Question not found');
  const tree = await loadQuestionTree(db, [row.quiz_id], { includeAnswers: true });
  return tree.get(Number(row.quiz_id)).find((q) => Number(q.id) === Number(questionId));
}

// Ownership / enrollment guards
function assertCourseOwner(user, instructorId) {
  if (user.role === 'admin') return;
  if (Number(instructorId) !== Number(user.id)) {
    throw ApiError.forbidden('You do not own this course');
  }
}

async function getOwnedCourse(db, user, courseId) {
  const [rows] = await db.query('SELECT id, instructor_id FROM courses WHERE id = ?', [courseId]);
  if (!rows.length) throw ApiError.notFound('Course not found');
  assertCourseOwner(user, rows[0].instructor_id);
  return rows[0];
}

async function getOwnedQuiz(db, user, quizId, { lock = false } = {}) {
  const [rows] = await db.query(
    `SELECT q.*, c.instructor_id
      FROM quizzes q
      JOIN courses c ON c.id = q.course_id
      WHERE q.id = ?${lock ? ' FOR UPDATE' : ''}`,
    [quizId]
  );
  if (!rows.length) throw ApiError.notFound('Quiz not found');
  assertCourseOwner(user, rows[0].instructor_id);
  return rows[0];
}

async function getOwnedQuestion(db, user, questionId, { lock = false } = {}) {
  const [rows] = await db.query(
    `SELECT qs.*, qz.course_id, qz.status AS quiz_status, c.instructor_id
      FROM questions qs
      JOIN quizzes qz ON qz.id = qs.quiz_id
      JOIN courses c ON c.id = qz.course_id
      WHERE qs.id = ?${lock ? ' FOR UPDATE' : ''}`,
    [questionId]
  );
  if (!rows.length) throw ApiError.notFound('Question not found');
  assertCourseOwner(user, rows[0].instructor_id);
  return rows[0];
}

async function assertModuleInCourse(db, moduleId, courseId) {
  const [rows] = await db.query('SELECT id FROM course_modules WHERE id = ? AND course_id = ?', [
    moduleId,
    courseId,
  ]);
  if (!rows.length) throw ApiError.badRequest('moduleId does not belong to this course');
}

async function assertEnrolled(db, userId, courseId, { lock = false } = {}) {
  const [rows] = await db.query(
    `SELECT id FROM enrollments
      WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')
      LIMIT 1${lock ? ' FOR UPDATE' : ''}`,
    [userId, courseId]
  );
  if (!rows.length) throw ApiError.forbidden('You are not enrolled in this course');
  return rows[0];
}

// Question content validation + persistence

function assertQuestionContent(type, options, acceptedAnswers) {
  const opts = options ?? [];
  const accepted = acceptedAnswers ?? [];
  const correctCount = opts.filter((o) => o.isCorrect).length;

  switch (type) {
    case 'true_false':
      if (opts.length !== 2) throw ApiError.badRequest('true_false questions need exactly 2 options');
      if (correctCount !== 1) throw ApiError.badRequest('true_false questions need exactly 1 correct option');
      if (accepted.length) throw ApiError.badRequest('true_false questions cannot have acceptedAnswers');
      break;
    case 'multiple_choice':
      if (opts.length < 2) throw ApiError.badRequest('multiple_choice questions need at least 2 options');
      if (correctCount < 1) throw ApiError.badRequest('multiple_choice questions need at least 1 correct option');
      if (accepted.length) throw ApiError.badRequest('multiple_choice questions cannot have acceptedAnswers');
      break;
    case 'short_answer':
      if (accepted.length < 1) throw ApiError.badRequest('short_answer questions need at least 1 accepted answer');
      if (opts.length) throw ApiError.badRequest('short_answer questions cannot have options');
      if (accepted.some((a) => !String(a.answerText ?? '').trim())) {
        throw ApiError.badRequest('Accepted answers cannot be blank');
      }
      break;
    default:
      throw ApiError.badRequest('Invalid question type');
  }
}

async function replaceQuestionContent(conn, questionId, type, options, acceptedAnswers) {
  await conn.query('DELETE FROM question_options WHERE question_id = ?', [questionId]);
  await conn.query('DELETE FROM question_accepted_answers WHERE question_id = ?', [questionId]);

  if (type === 'short_answer') {
    const rows = (acceptedAnswers ?? []).map((a) => [
      questionId,
      a.answerText.trim(),
      a.caseSensitive ? 1 : 0,
    ]);
    if (rows.length) {
      await conn.query(
        'INSERT INTO question_accepted_answers (question_id, answer_text, case_sensitive) VALUES ?',
        [rows]
      );
    }
  } else {
    const rows = (options ?? []).map((o, i) => [
      questionId,
      o.body.trim(),
      o.isCorrect ? 1 : 0,
      o.position ?? i + 1,
    ]);
    if (rows.length) {
      await conn.query(
        'INSERT INTO question_options (question_id, body, is_correct, position) VALUES ?',
        [rows]
      );
    }
  }
}

// INSTRUCTOR

export async function listInstructorQuizzes(user, courseId) {
  await getOwnedCourse(pool, user, courseId);
  const [rows] = await pool.query('SELECT * FROM quizzes WHERE course_id = ? ORDER BY id ASC', [courseId]);
  return hydrateInstructorQuizzes(pool, rows);
}

export async function createQuiz(user, courseId, input) {
  return withTransaction(async (conn) => {
    await getOwnedCourse(conn, user, courseId);
    if (input.moduleId != null) await assertModuleInCourse(conn, input.moduleId, courseId);

    const [result] = await conn.execute(
      `INSERT INTO quizzes
        (course_id, module_id, title, description, time_limit_minutes, pass_percentage,
          max_attempts, is_required, shuffle_questions, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        courseId,
        input.moduleId ?? null,
        input.title.trim(),
        input.description?.trim() || null,
        input.timeLimitMinutes ?? null,
        input.passPercentage ?? 70,
        input.maxAttempts ?? null,
        input.isRequired ? 1 : 0,
        input.shuffleQuestions ? 1 : 0,
      ]
    );

    const [rows] = await conn.query('SELECT * FROM quizzes WHERE id = ?', [result.insertId]);
    return { ...mapQuizRow(rows[0]), questions: [] };
  });
}

const QUIZ_FIELDS = {
  title: 'title',
  description: 'description',
  moduleId: 'module_id',
  timeLimitMinutes: 'time_limit_minutes',
  passPercentage: 'pass_percentage',
  maxAttempts: 'max_attempts',
  isRequired: 'is_required',
  shuffleQuestions: 'shuffle_questions',
  status: 'status',
};

export async function updateQuiz(user, quizId, input) {
  return withTransaction(async (conn) => {
    const quiz = await getOwnedQuiz(conn, user, quizId, { lock: true });

    if (input.moduleId != null) await assertModuleInCourse(conn, input.moduleId, quiz.course_id);

    if (input.status === 'published') {
      const [[{ total }]] = await conn.query(
        'SELECT COUNT(*) AS total FROM questions WHERE quiz_id = ?',
        [quizId]
      );
      if (Number(total) === 0) {
        throw ApiError.badRequest('Add at least one question before publishing this quiz');
      }
    }

    const { sets, params } = buildSet(QUIZ_FIELDS, input);
    if (!sets.length) throw ApiError.badRequest('No fields to update');

    await conn.query(`UPDATE quizzes SET ${sets.join(', ')} WHERE id = ?`, [...params, quizId]);

    const [rows] = await conn.query('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    const [hydrated] = await hydrateInstructorQuizzes(conn, rows);
    return hydrated;
  });
}

export async function deleteQuiz(user, quizId) {
  return withTransaction(async (conn) => {
    await getOwnedQuiz(conn, user, quizId, { lock: true });

    const [attempts] = await conn.query('SELECT 1 FROM quiz_attempts WHERE quiz_id = ? LIMIT 1', [quizId]);
    if (attempts.length) {
      throw ApiError.conflict(
        'This quiz already has student attempts and cannot be deleted. Set its status to draft instead.'
      );
    }

    await conn.query(
      'DELETE o FROM question_options o JOIN questions q ON q.id = o.question_id WHERE q.quiz_id = ?',
      [quizId]
    );
    await conn.query(
      'DELETE a FROM question_accepted_answers a JOIN questions q ON q.id = a.question_id WHERE q.quiz_id = ?',
      [quizId]
    );
    await conn.query('DELETE FROM questions WHERE quiz_id = ?', [quizId]);
    await conn.query('DELETE FROM quizzes WHERE id = ?', [quizId]);

    return { id: Number(quizId), deleted: true };
  });
}

export async function createQuestion(user, quizId, input) {
  assertQuestionContent(input.questionType, input.options, input.acceptedAnswers);

  return withTransaction(async (conn) => {
    await getOwnedQuiz(conn, user, quizId, { lock: true });

    let position = input.position;
    if (position === undefined) {
      const [[next]] = await conn.query(
        'SELECT COALESCE(MAX(position), 0) + 1 AS next FROM questions WHERE quiz_id = ?',
        [quizId]
      );
      position = Number(next.next);
    }

    const [result] = await conn.execute(
      `INSERT INTO questions (quiz_id, question_type, body, explanation, points, position)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        quizId,
        input.questionType,
        input.body.trim(),
        input.explanation?.trim() || null,
        input.points ?? 1,
        position,
      ]
    );

    await replaceQuestionContent(conn, result.insertId, input.questionType, input.options, input.acceptedAnswers);
    return loadQuestionById(conn, result.insertId);
  });
}

const QUESTION_FIELDS = {
  questionType: 'question_type',
  body: 'body',
  explanation: 'explanation',
  points: 'points',
  position: 'position',
};

export async function updateQuestion(user, questionId, input) {
  return withTransaction(async (conn) => {
    const existing = await getOwnedQuestion(conn, user, questionId, { lock: true });

    const effectiveType = input.questionType ?? existing.question_type;
    const typeChanged = effectiveType !== existing.question_type;
    const contentProvided = input.options !== undefined || input.acceptedAnswers !== undefined;

    if (typeChanged && !contentProvided) {
      throw ApiError.badRequest('Changing the question type requires new options or acceptedAnswers');
    }
    if (contentProvided) {
      assertQuestionContent(effectiveType, input.options, input.acceptedAnswers);
    }

    const { sets, params } = buildSet(QUESTION_FIELDS, input);
    if (sets.length) {
      await conn.query(`UPDATE questions SET ${sets.join(', ')} WHERE id = ?`, [...params, questionId]);
    }
    if (contentProvided) {
      await replaceQuestionContent(conn, questionId, effectiveType, input.options, input.acceptedAnswers);
    }

    return loadQuestionById(conn, questionId);
  });
}

export async function deleteQuestion(user, questionId) {
  return withTransaction(async (conn) => {
    const question = await getOwnedQuestion(conn, user, questionId, { lock: true });

    if (question.quiz_status === 'published') {
      const [[{ total }]] = await conn.query(
        'SELECT COUNT(*) AS total FROM questions WHERE quiz_id = ?',
        [question.quiz_id]
      );
      if (Number(total) <= 1) {
        throw ApiError.badRequest('Set the quiz to draft before removing its last question');
      }
    }

    await conn.query('DELETE FROM question_options WHERE question_id = ?', [questionId]);
    await conn.query('DELETE FROM question_accepted_answers WHERE question_id = ?', [questionId]);
    await conn.query('DELETE FROM questions WHERE id = ?', [questionId]);

    return { id: Number(questionId), deleted: true };
  });
}

// STUDENT
const ATTEMPT_SELECT = `
  SELECT a.id, a.quiz_id, a.user_id, a.attempt_no, a.status, a.score, a.max_score, a.percentage, a.passed, a.started_at, a.submitted_at, q.course_id, q.title AS quiz_title, q.time_limit_minutes, q.pass_percentage, q.shuffle_questions, CASE WHEN q.time_limit_minutes IS NULL THEN NULL ELSE TIMESTAMPDIFF(SECOND, NOW(), TIMESTAMPADD(MINUTE, q.time_limit_minutes, a.started_at)) END AS seconds_remaining
  FROM quiz_attempts a
  JOIN quizzes q ON q.id = a.quiz_id`;

function mapAttempt(r) {
  const inProgress = r.status === 'in_progress';
  return {
    id: r.id,
    quizId: r.quiz_id,
    attemptNo: r.attempt_no,
    status: r.status,
    score: toNum(r.score),
    maxScore: toNum(r.max_score),
    percentage: toNum(r.percentage),
    passed: r.passed === null ? null : toBool(r.passed),
    startedAt: r.started_at,
    submittedAt: r.submitted_at,
    timeLimitMinutes: r.time_limit_minutes,
    secondsRemaining: inProgress ? toNum(r.seconds_remaining) : null,
  };
}

async function getOwnAttempt(db, user, attemptId, { lock = false } = {}) {
  const [rows] = await db.query(`${ATTEMPT_SELECT} WHERE a.id = ?${lock ? ' FOR UPDATE' : ''}`, [attemptId]);
  const attempt = rows[0];
  if (!attempt || Number(attempt.user_id) !== Number(user.id)) {
    throw ApiError.notFound('Attempt not found');
  }
  return attempt;
}

export async function listStudentQuizzes(user, courseId) {
  await assertEnrolled(pool, user.id, courseId);

  const [quizzes] = await pool.query(
    `SELECT q.id, q.course_id, q.module_id, q.title, q.description, q.time_limit_minutes, q.pass_percentage, q.max_attempts, q.is_required, q.shuffle_questions, (SELECT COUNT(*) FROM questions qs WHERE qs.quiz_id = q.id) AS question_count, (SELECT COALESCE(SUM(qs.points), 0) FROM questions qs WHERE qs.quiz_id = q.id) AS total_points
      FROM quizzes q
      WHERE q.course_id = ? AND q.status = 'published'
      ORDER BY q.id ASC`,
    [courseId]
  );
  if (!quizzes.length) return [];

  const [summaries] = await pool.query(
    `SELECT a.quiz_id,
      COUNT(*) AS attempts_count,
      MAX(CASE WHEN a.status = 'submitted' THEN a.percentage END) AS best_percentage,
      MAX(CASE WHEN a.status = 'submitted' AND a.passed = 1 THEN 1 ELSE 0 END) AS passed,
      MAX(CASE WHEN a.status = 'in_progress' AND (q.time_limit_minutes IS NULL  OR TIMESTAMPADD(MINUTE, q.time_limit_minutes, a.started_at) > NOW())
      THEN a.id END) AS in_progress_attempt_id
      FROM quiz_attempts a
      JOIN quizzes q ON q.id = a.quiz_id
      WHERE a.user_id = ? AND a.quiz_id IN (?)
      GROUP BY a.quiz_id`,
    [user.id, quizzes.map((q) => q.id)]
  );
  const summaryByQuiz = new Map(summaries.map((s) => [Number(s.quiz_id), s]));

  return quizzes.map((q) => {
    const s = summaryByQuiz.get(Number(q.id));
    return {
      id: q.id,
      courseId: q.course_id,
      moduleId: q.module_id,
      title: q.title,
      description: q.description,
      timeLimitMinutes: q.time_limit_minutes,
      passPercentage: q.pass_percentage,
      maxAttempts: q.max_attempts,
      isRequired: toBool(q.is_required),
      shuffleQuestions: toBool(q.shuffle_questions),
      questionCount: Number(q.question_count),
      totalPoints: Number(q.total_points),
      attemptsCount: s ? Number(s.attempts_count) : 0,
      bestPercentage: s ? toNum(s.best_percentage) : null,
      passed: s ? toBool(Number(s.passed)) : false,
      inProgressAttemptId: s ? toNum(s.in_progress_attempt_id) : null,
    };
  });
}

async function buildAttemptPayload(db, quizId, attemptRow, resumed) {
  const tree = await loadQuestionTree(db, [quizId], { includeAnswers: false });
  const questions = orderQuestions(
    tree.get(Number(quizId)),
    toBool(attemptRow.shuffle_questions),
    attemptRow.id
  );
  return { attempt: mapAttempt(attemptRow), questions, resumed };
}

export async function startAttempt(user, quizId) {
  return withTransaction(async (conn) => {
    const [quizRows] = await conn.query('SELECT * FROM quizzes WHERE id = ? LOCK IN SHARE MODE', [quizId]);
    const quiz = quizRows[0];
    if (!quiz) throw ApiError.notFound('Quiz not found');
    await assertEnrolled(conn, user.id, quiz.course_id, { lock: true });

    if (quiz.status !== 'published') throw ApiError.notFound('Quiz not found');
    const [open] = await conn.query(
      `${ATTEMPT_SELECT} WHERE a.user_id = ? AND a.quiz_id = ? AND a.status = 'in_progress'
        ORDER BY a.id DESC FOR UPDATE`,
      [user.id, quizId]
    );
    for (const row of open) {
      const overdue = row.seconds_remaining !== null && Number(row.seconds_remaining) <= 0;
      if (overdue) {
        await conn.query(`UPDATE quiz_attempts SET status = 'expired' WHERE id = ?`, [row.id]);
      } else {
        return buildAttemptPayload(conn, quizId, row, true);
      }
    }

    const [[counts]] = await conn.query(
      `SELECT COUNT(*) AS total, COALESCE(MAX(attempt_no), 0) AS max_no
        FROM quiz_attempts WHERE quiz_id = ? AND user_id = ?`,
      [quizId, user.id]
    );
    if (quiz.max_attempts !== null && Number(counts.total) >= Number(quiz.max_attempts)) {
      throw ApiError.conflict('You have reached the maximum number of attempts for this quiz');
    }

    const [[qc]] = await conn.query('SELECT COUNT(*) AS total FROM questions WHERE quiz_id = ?', [quizId]);
    if (Number(qc.total) === 0) throw ApiError.badRequest('This quiz has no questions yet');

    const [result] = await conn.execute(
      `INSERT INTO quiz_attempts (quiz_id, user_id, attempt_no, status) VALUES (?, ?, ?, 'in_progress')`,
      [quizId, user.id, Number(counts.max_no) + 1]
    );

    const [rows] = await conn.query(`${ATTEMPT_SELECT} WHERE a.id = ?`, [result.insertId]);
    return buildAttemptPayload(conn, quizId, rows[0], false);
  });
}

function buildResults(questions, answerByQuestion) {
  return questions.map((q) => {
    const a = answerByQuestion.get(Number(q.id));
    const result = {
      questionId: q.id,
      questionType: q.questionType,
      body: q.body,
      points: q.points,
      pointsAwarded: a ? Number(a.pointsAwarded) : 0,
      isCorrect: a ? a.isCorrect : false,
      selectedOptionId: a ? a.selectedOptionId : null,
      answerText: a ? a.answerText : null,
      explanation: q.explanation,
    };
    if (q.questionType === 'short_answer') {
      result.acceptedAnswers = q.acceptedAnswers.map((x) => x.answerText);
    } else {
      result.options = q.options;
      result.correctOptionIds = q.options.filter((o) => o.isCorrect).map((o) => o.id);
    }
    return result;
  });
}

export async function submitAttempt(user, attemptId, answers) {
  const outcome = await withTransaction(async (conn) => {
    const attempt = await getOwnAttempt(conn, user, attemptId, { lock: true });
    await assertEnrolled(conn, user.id, attempt.course_id);

    if (attempt.status !== 'in_progress') {
      throw ApiError.conflict(`This attempt is already ${attempt.status}`);
    }

    if (attempt.seconds_remaining !== null && Number(attempt.seconds_remaining) < -GRACE_SECONDS) {
      await conn.query(`UPDATE quiz_attempts SET status = 'expired' WHERE id = ?`, [attempt.id]);
      return { timedOut: true };
    }

    const tree = await loadQuestionTree(conn, [attempt.quiz_id], { includeAnswers: true });
    const allQuestions = tree.get(Number(attempt.quiz_id));
    const questionById = new Map(allQuestions.map((q) => [Number(q.id), q]));

    const submitted = new Map();
    for (const a of answers) {
      const qid = Number(a.questionId);
      const question = questionById.get(qid);
      if (!question) throw ApiError.badRequest(`Question ${qid} does not belong to this quiz`);
      if (submitted.has(qid)) throw ApiError.badRequest(`Duplicate answer for question ${qid}`);

      if (a.selectedOptionId !== undefined && a.selectedOptionId !== null) {
        if (question.questionType === 'short_answer') {
          throw ApiError.badRequest(`Question ${qid} does not accept a selected option`);
        }
        const optionId = Number(a.selectedOptionId);
        if (!question.options.some((o) => Number(o.id) === optionId)) {
          throw ApiError.badRequest(`Option ${optionId} does not belong to question ${qid}`);
        }
      }
      submitted.set(qid, a);
    }

    const questions = orderQuestions(allQuestions, toBool(attempt.shuffle_questions), attempt.id);
    const answerByQuestion = new Map();
    const insertRows = [];
    let score = 0;
    let maxScore = 0;

    for (const q of questions) {
      const given = submitted.get(Number(q.id));
      let selectedOptionId = null;
      let answerText = null;
      let isCorrect = false;

      if (q.questionType === 'short_answer') {
        const text = typeof given?.answerText === 'string' ? given.answerText.trim() : '';
        answerText = text ? text.slice(0, 1000) : null;
        isCorrect =
          text !== '' &&
          q.acceptedAnswers.some((acc) => {
            const expected = acc.answerText.trim();
            return acc.caseSensitive ? expected === text : expected.toLowerCase() === text.toLowerCase();
          });
      } else if (given?.selectedOptionId !== undefined && given?.selectedOptionId !== null) {
        selectedOptionId = Number(given.selectedOptionId);
        isCorrect = q.options.some((o) => Number(o.id) === selectedOptionId && o.isCorrect);
      }

      const pointsAwarded = isCorrect ? Number(q.points) : 0;
      score += pointsAwarded;
      maxScore += Number(q.points);

      answerByQuestion.set(Number(q.id), { selectedOptionId, answerText, isCorrect, pointsAwarded });
      insertRows.push([attempt.id, q.id, selectedOptionId, answerText, isCorrect ? 1 : 0, pointsAwarded]);
    }

    if (insertRows.length) {
      await conn.query(
        `INSERT INTO quiz_answers (attempt_id, question_id, selected_option_id, answer_text, is_correct, points_awarded) VALUES ?`,
        [insertRows]
      );
    }

    const percentage = maxScore > 0 ? round2((score / maxScore) * 100) : 0;
    const passed = percentage >= Number(attempt.pass_percentage);

    await conn.query(
      `UPDATE quiz_attempts
          SET status = 'submitted', score = ?, max_score = ?, percentage = ?, passed = ?, submitted_at = NOW()
        WHERE id = ?`,
      [round2(score), round2(maxScore), percentage, passed ? 1 : 0, attempt.id]
    );

    const [rows] = await conn.query(`${ATTEMPT_SELECT} WHERE a.id = ?`, [attempt.id]);
    return {
      attempt: mapAttempt(rows[0]),
      results: buildResults(questions, answerByQuestion),
      courseId: attempt.course_id,
    };
  });

  if (outcome.timedOut) {
    throw ApiError.badRequest('Time limit exceeded. This attempt has expired and was not graded');
  }

  if (outcome.attempt?.passed && outcome.courseId) {
    const progressSummary = await recalculateCourseProgress(user.id, outcome.courseId);
    outcome.progressSummary = progressSummary;
    outcome.certificateCode = progressSummary?.certificateCode ?? null;
  }
  delete outcome.courseId;

  return outcome;
}

export async function getAttemptReview(user, attemptId) {
  const attempt = await getOwnAttempt(pool, user, attemptId);
  await assertEnrolled(pool, user.id, attempt.course_id);

  if (attempt.status === 'in_progress') {
    throw ApiError.forbidden('The review is not available while the attempt is in progress');
  }

  const tree = await loadQuestionTree(pool, [attempt.quiz_id], { includeAnswers: true });
  const questions = orderQuestions(
    tree.get(Number(attempt.quiz_id)),
    toBool(attempt.shuffle_questions),
    attempt.id
  );

  const [rows] = await pool.query(
    `SELECT question_id, selected_option_id, answer_text, is_correct, points_awarded
    FROM quiz_answers WHERE attempt_id = ?`,
    [attempt.id]
  );
  const answerByQuestion = new Map(
    rows.map((r) => [
      Number(r.question_id),
      {
        selectedOptionId: r.selected_option_id,
        answerText: r.answer_text,
        isCorrect: toBool(r.is_correct),
        pointsAwarded: Number(r.points_awarded),
      },
    ])
  );

  return { attempt: mapAttempt(attempt), results: buildResults(questions, answerByQuestion) };
}

import { pool } from '../src/config/db.js';

const AUDIENCES = ['kids', 'adults'];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const STATUSES = ['draft', 'published', 'archived'];

function assert(condition, message) {
  if (!condition) throw new Error('[seedHelper] ' + message);
}

function validate(course) {
  assert(course && typeof course === 'object', 'courseData must be an object');
  for (const key of ['slug', 'title', 'summary', 'description']) {
    assert(typeof course[key] === 'string' && course[key].trim(), 'course.' + key + ' is required');
  }
  assert(AUDIENCES.includes(course.audience), 'course.audience invalid');
  assert(DIFFICULTIES.includes(course.difficulty), 'course.difficulty invalid');
  assert(STATUSES.includes(course.status), 'course.status invalid');
  assert(course.category && course.category.slug && course.category.name, 'course.category needs name and slug');
  assert(Array.isArray(course.modules) && course.modules.length > 0, 'course.modules must be non-empty');
}

async function findInstructorId(conn) {
  const [rows] = await conn.query(
    "SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id " +
      "WHERE LOWER(r.name) IN ('admin','instructor') " +
      "ORDER BY (LOWER(r.name) = 'admin') DESC, u.id ASC LIMIT 1"
  );
  if (!rows.length) {
    throw new Error('[seedHelper] No admin or instructor found in `users`. Create an admin account first.');
  }
  return rows[0].id;
}

async function ensureCategory(conn, category) {
  const [rows] = await conn.query('SELECT id FROM categories WHERE slug = ? LIMIT 1', [category.slug]);
  if (rows.length) {
    await conn.query('UPDATE categories SET name = ?, description = ? WHERE id = ?', [
      category.name,
      category.description ?? null,
      rows[0].id,
    ]);
    return rows[0].id;
  }
  const [res] = await conn.query('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)', [
    category.name,
    category.slug,
    category.description ?? null,
  ]);
  return res.insertId;
}

async function safeDelete(conn, sql, params, label) {
  try {
    await conn.query(sql, params);
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
      console.warn('  ! kept ' + label + ' (still referenced)');
    } else {
      throw err;
    }
  }
}

function mapExerciseFields(ex) {
  const lang = String(ex.language || 'javascript').toLowerCase();
  const isHtml = lang === 'html';
  const isCss = lang === 'css';
  const isJs = lang === 'javascript' || lang === 'js';

  const exerciseType = isHtml || isCss ? 'html_css_js' : isJs ? 'javascript_function' : 'output_match';
  const starter_html = isHtml ? (ex.starter_code ?? '') : '';
  const starter_css = isCss ? (ex.starter_code ?? '') : '';
  const starter_js = !isHtml && !isCss ? (ex.starter_code ?? '') : '';

  const solution_html = isHtml ? (ex.solution_code ?? '') : '';
  const solution_css = isCss ? (ex.solution_code ?? '') : '';
  const solution_js = !isHtml && !isCss ? (ex.solution_code ?? '') : '';

  const tests = Array.isArray(ex.test_cases ?? ex.test_cases_json)
    ? (ex.test_cases ?? ex.test_cases_json)
    : [];

    const check_config = JSON.stringify({
      language: lang,
      tests,
    });  

  return {
    exercise_type: exerciseType,
    starter_html,
    starter_css,
    starter_js,
    solution_html,
    solution_css,
    solution_js,
    check_config,
  };
}
async function syncExercises(conn, courseId, lessonId, exercises, prune, stats) {
  const [existing] = await conn.query('SELECT id, title FROM exercises WHERE lesson_id = ?', [lessonId]);
  const byTitle = new Map(existing.map((row) => [row.title, row.id]));
  const keep = new Set();

  for (let i = 0; i < exercises.length; i += 1) {
    const ex = exercises[i];
    const mapped = mapExerciseFields(ex);
    const existingId = byTitle.get(ex.title);

    if (existingId) {
      await conn.query(
        `UPDATE exercises
            SET course_id = ?, instructions = ?, exercise_type = ?,
                starter_html = ?, starter_css = ?, starter_js = ?,
                solution_html = ?, solution_css = ?, solution_js = ?,
                check_config = ?, position = ?, status = 'published'
          WHERE id = ?`,
        [
          courseId,
          ex.instructions_md,
          mapped.exercise_type,
          mapped.starter_html,
          mapped.starter_css,
          mapped.starter_js,
          mapped.solution_html,
          mapped.solution_css,
          mapped.solution_js,
          mapped.check_config,
          i + 1,
          existingId,
        ]
      );
      keep.add(existingId);
    } else {
      const [res] = await conn.query(
        `INSERT INTO exercises
          (course_id, lesson_id, title, instructions, exercise_type,
            starter_html, starter_css, starter_js,
            solution_html, solution_css, solution_js,
            check_config, points, position, is_required, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10, ?, 1, 'published')`,
        [
          courseId,
          lessonId,
          ex.title,
          ex.instructions_md,
          mapped.exercise_type,
          mapped.starter_html,
          mapped.starter_css,
          mapped.starter_js,
          mapped.solution_html,
          mapped.solution_css,
          mapped.solution_js,
          mapped.check_config,
          i + 1,
        ]
      );
      keep.add(res.insertId);
    }
    stats.exercises += 1;
  }

  if (prune) {
    for (const row of existing) {
      if (!keep.has(row.id)) {
        await safeDelete(conn, 'DELETE FROM exercises WHERE id = ?', [row.id], 'exercise "' + row.title + '"');
      }
    }
  }
}

async function syncQuiz(conn, courseId, moduleId, quiz, prune, stats) {
  const [existing] = await conn.query(
    'SELECT id FROM quizzes WHERE course_id = ? AND module_id = ? ORDER BY id ASC',
    [courseId, moduleId]
  );

  if (!quiz) {
    if (prune) {
      for (const row of existing) {
        await safeDelete(conn, 'DELETE FROM questions WHERE quiz_id = ?', [row.id], 'questions');
        await safeDelete(conn, 'DELETE FROM quizzes WHERE id = ?', [row.id], 'quiz');
      }
    }
    return;
  }

  let quizId;
  if (existing.length) {
    quizId = existing[0].id;
    await conn.query(
      "UPDATE quizzes SET title = ?, pass_percentage = ?, status = 'published' WHERE id = ?",
      [quiz.title, quiz.passing_score ?? 70, quizId]
    );
  } else {
    const [res] = await conn.query(
      `INSERT INTO quizzes (course_id, module_id, title, pass_percentage, max_attempts, is_required, status)
      VALUES (?, ?, ?, ?, ?, 1, 'published')`,
      [courseId, moduleId, quiz.title, quiz.passing_score ?? 70, quiz.max_attempts ?? null]
    );
    quizId = res.insertId;
  }
  stats.quizzes += 1;

  const [existingQuestions] = await conn.query(
    'SELECT id FROM questions WHERE quiz_id = ? ORDER BY position ASC, id ASC',
    [quizId]
  );

  for (let qi = 0; qi < quiz.questions.length; qi += 1) {
    const q = quiz.questions[qi];
    let questionId;

    if (existingQuestions[qi]) {
      questionId = existingQuestions[qi].id;
      await conn.query(
        "UPDATE questions SET question_type = 'multiple_choice', body = ?, explanation = ?, points = 1, position = ? WHERE id = ?",
        [q.question_text, q.explanation ?? null, qi + 1, questionId]
      );
    } else {
      const [qRes] = await conn.query(
        `INSERT INTO questions (quiz_id, question_type, body, explanation, points, position)
        VALUES (?, 'multiple_choice', ?, ?, 1, ?)`,
        [quizId, q.question_text, q.explanation ?? null, qi + 1]
      );
      questionId = qRes.insertId;
    }
    stats.questions += 1;

    const [existingOpts] = await conn.query(
      'SELECT id FROM question_options WHERE question_id = ? ORDER BY position ASC, id ASC',
      [questionId]
    );

    for (let oi = 0; oi < q.options.length; oi += 1) {
      const optText = q.options[oi];
      const isCorrect = oi === q.correct_index ? 1 : 0;
      if (existingOpts[oi]) {
        await conn.query(
          'UPDATE question_options SET body = ?, is_correct = ?, position = ? WHERE id = ?',
          [optText, isCorrect, oi + 1, existingOpts[oi].id]
        );
      } else {
        await conn.query(
          'INSERT INTO question_options (question_id, body, is_correct, position) VALUES (?, ?, ?, ?)',
          [questionId, optText, isCorrect, oi + 1]
        );
      }
    }

    if (prune) {
      for (const extraOpt of existingOpts.slice(q.options.length)) {
        await safeDelete(conn, 'DELETE FROM question_options WHERE id = ?', [extraOpt.id], 'question option');
      }
    }
  }

  if (prune) {
    for (const extraQ of existingQuestions.slice(quiz.questions.length)) {
      await safeDelete(conn, 'DELETE FROM question_options WHERE question_id = ?', [extraQ.id], 'question options');
      await safeDelete(conn, 'DELETE FROM questions WHERE id = ?', [extraQ.id], 'question');
    }
  }
}
export async function upsertCourse(courseData, { prune = true } = {}) {
  validate(courseData);

  const conn = await pool.getConnection();
  const stats = { modules: 0, lessons: 0, exercises: 0, quizzes: 0, questions: 0 };

  try {
    await conn.beginTransaction();

    const categoryId = await ensureCategory(conn, courseData.category);
    const totalMinutes = courseData.modules
      .flatMap((m) => m.lessons)
      .reduce((sum, l) => sum + (Number(l.duration_minutes) || 0), 0);

    const [found] = await conn.query('SELECT id FROM courses WHERE slug = ? LIMIT 1', [courseData.slug]);
    let courseId;
    let created = false;

    if (found.length) {
      courseId = found[0].id;
      await conn.query(
        `UPDATE courses
            SET category_id = ?, title = ?, short_description = ?, description = ?,
                thumbnail_url = ?, audience = ?, difficulty = ?, status = ?,
                is_featured = ?, estimated_duration_minutes = ?,
                published_at = COALESCE(published_at, NOW())
          WHERE id = ?`,
        [
          categoryId,
          courseData.title,
          courseData.summary,
          courseData.description,
          courseData.thumbnail_url ?? null,
          courseData.audience,
          courseData.difficulty,
          courseData.status,
          courseData.is_featured ? 1 : 0,
          courseData.estimated_minutes ?? totalMinutes,
          courseId,
        ]
      );
    } else {
      const instructorId = await findInstructorId(conn);
      const [res] = await conn.query(
        `INSERT INTO courses
          (instructor_id, category_id, title, slug, short_description, description,
            thumbnail_url, audience, difficulty, status, is_featured, estimated_duration_minutes, published_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          instructorId,
          categoryId,
          courseData.title,
          courseData.slug,
          courseData.summary,
          courseData.description,
          courseData.thumbnail_url ?? null,
          courseData.audience,
          courseData.difficulty,
          courseData.status,
          courseData.is_featured ? 1 : 0,
          courseData.estimated_minutes ?? totalMinutes,
        ]
      );
      courseId = res.insertId;
      created = true;
    }

    const [existingModules] = await conn.query('SELECT id, position FROM course_modules WHERE course_id = ?', [courseId]);
    const moduleByPos = new Map(existingModules.map((m) => [m.position, m.id]));

    const [existingLessons] = await conn.query(
      'SELECT l.id, l.slug FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ?',
      [courseId]
    );
    const lessonBySlug = new Map(existingLessons.map((l) => [l.slug, l.id]));

    const keepModules = new Set();
    const keepLessons = new Set();

    for (let mi = 0; mi < courseData.modules.length; mi += 1) {
      const mod = courseData.modules[mi];
      const modPos = mod.sort_order ?? mi + 1;

      let moduleId = moduleByPos.get(modPos);
      if (moduleId) {
        await conn.query('UPDATE course_modules SET title = ? WHERE id = ?', [mod.title, moduleId]);
      } else {
        const [res] = await conn.query(
          'INSERT INTO course_modules (course_id, title, position) VALUES (?, ?, ?)',
          [courseId, mod.title, modPos]
        );
        moduleId = res.insertId;
      }
      keepModules.add(moduleId);
      stats.modules += 1;

      let moduleQuiz = null;

      for (let li = 0; li < mod.lessons.length; li += 1) {
        const lesson = mod.lessons[li];
        const lessonPos = lesson.sort_order ?? li + 1;
        let lessonId = lessonBySlug.get(lesson.slug);

        if (lessonId) {
          await conn.query(
            `UPDATE lessons
                SET module_id = ?, title = ?, content = ?, video_url = ?,
                    estimated_minutes = ?, position = ?, is_preview = ?, status = 'published'
              WHERE id = ?`,
            [
              moduleId,
              lesson.title,
              lesson.content_md,
              lesson.video_url ?? null,
              lesson.duration_minutes ?? 10,
              lessonPos,
              lesson.is_free_preview ? 1 : 0,
              lessonId,
            ]
          );
        } else {
          const [res] = await conn.query(
            `INSERT INTO lessons
              (module_id, title, slug, content, video_url, estimated_minutes, position, is_preview, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
            [
              moduleId,
              lesson.title,
              lesson.slug,
              lesson.content_md,
              lesson.video_url ?? null,
              lesson.duration_minutes ?? 10,
              lessonPos,
              lesson.is_free_preview ? 1 : 0,
            ]
          );
          lessonId = res.insertId;
        }
        keepLessons.add(lessonId);
        stats.lessons += 1;

        await syncExercises(conn, courseId, lessonId, lesson.exercises || [], prune, stats);
        if (lesson.quiz) moduleQuiz = lesson.quiz;
      }

      await syncQuiz(conn, courseId, moduleId, moduleQuiz, prune, stats);
    }

    if (prune) {
      for (const row of existingLessons) {
        if (!keepLessons.has(row.id)) {
          await safeDelete(conn, 'DELETE FROM exercises WHERE lesson_id = ?', [row.id], 'exercises of ' + row.slug);
          await safeDelete(conn, 'DELETE FROM lessons WHERE id = ?', [row.id], 'lesson ' + row.slug);
        }
      }
      for (const row of existingModules) {
        if (!keepModules.has(row.id)) {
          await safeDelete(conn, 'DELETE FROM quizzes WHERE module_id = ?', [row.id], 'quizzes of module #' + row.id);
          await safeDelete(conn, 'DELETE FROM course_modules WHERE id = ?', [row.id], 'module #' + row.id);
        }
      }
    }

    await conn.commit();
    return { id: courseId, slug: courseData.slug, created, ...stats };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export default upsertCourse;
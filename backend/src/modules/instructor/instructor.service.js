import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { UPLOADS_ROOT } from './instructor.upload.js';

const isAdmin = (user) => String(user.role || '').toLowerCase() === 'admin'; 
const REORDER_OFFSET = 10000;

// helpers 

async function withTx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    if (err?.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'A conflicting record was created at the same time. Please retry.');
    }
    throw err;
  } finally {
    conn.release();
  }
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180) || 'item';

async function uniqueSlug(db, table, base, scopeSql = '', scopeParams = []) {
  let slug = base;
  let n = 1;
  for (;;) {
    const [rows] = await db.query(
      `SELECT id FROM ${table} WHERE slug = ? ${scopeSql} LIMIT 1`,
      [slug, ...scopeParams]
    );
    if (!rows.length) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

async function removeFiles(urls) {
  await Promise.all(
    urls
      .filter((u) => typeof u === 'string' && u.startsWith('/uploads/'))
      .map(async (u) => {
        const abs = path.resolve(UPLOADS_ROOT, u.replace(/^\/uploads\//, ''));
        if (!abs.startsWith(UPLOADS_ROOT + path.sep)) return;
        try {
          await fs.unlink(abs);
        } catch {
        }
      })
  );
}

function assertOwner(row, user, label) {
  if (!row) throw new ApiError(404, `${label} not found`);
  if (!isAdmin(user) && Number(row.instructor_id) !== Number(user.id)) {
    throw new ApiError(403, `You do not have access to this ${label.toLowerCase()}`);
  }
}

async function loadCourse(db, courseId, user, lock = false) {
  const [rows] = await db.query(
    `SELECT * FROM courses WHERE id = ? ${lock ? 'FOR UPDATE' : ''}`,
    [courseId]
  );
  assertOwner(rows[0], user, 'Course');
  return rows[0];
}

async function loadModule(db, moduleId, user, lock = false) {
  const [rows] = await db.query(
    `SELECT m.*, c.instructor_id FROM course_modules m
      JOIN courses c ON c.id = m.course_id WHERE m.id = ? ${lock ? 'FOR UPDATE' : ''}`,
    [moduleId]
  );
  assertOwner(rows[0], user, 'Module');
  return rows[0];
}

async function loadLesson(db, lessonId, user) {
  const [rows] = await db.query(
    `SELECT l.*, m.course_id, c.instructor_id FROM lessons l
      JOIN course_modules m ON m.id = l.module_id
      JOIN courses c ON c.id = m.course_id WHERE l.id = ?`,
    [lessonId]
  );
  assertOwner(rows[0], user, 'Lesson');
  return rows[0];
}

async function assertCategory(db, categoryId) {
  const [rows] = await db.query('SELECT id FROM categories WHERE id = ?', [categoryId]);
  if (!rows.length) throw new ApiError(400, 'category_id does not exist');
}

async function reorder(conn, table, parentCol, parentId, ids) {
  const [rows] = await conn.query(
    `SELECT id FROM ${table} WHERE ${parentCol} = ? FOR UPDATE`,
    [parentId]
  );
  const existing = new Set(rows.map((r) => Number(r.id)));
  if (ids.length !== existing.size || ids.some((i) => !existing.has(i))) {
    throw new ApiError(400, 'ids must contain every existing item exactly once');
  }
  await conn.query(`UPDATE ${table} SET position = position + ? WHERE ${parentCol} = ?`, [
    REORDER_OFFSET,
    parentId,
  ]);
  for (let i = 0; i < ids.length; i += 1) {
    await conn.query(`UPDATE ${table} SET position = ? WHERE id = ?`, [i + 1, ids[i]]);
  }
}

async function nextPosition(conn, table, parentCol, parentId) {
  const [[row]] = await conn.query(
    `SELECT COALESCE(MAX(position), 0) + 1 AS pos FROM ${table} WHERE ${parentCol} = ?`,
    [parentId]
  );
  return row.pos;
}

// courses

export async function listCourses(user) {
  const admin = isAdmin(user);
  const [rows] = await pool.query(
    `SELECT c.id, c.instructor_id, u.full_name AS instructor_name, c.category_id, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, c.is_featured, c.status, c.published_at, c.created_at, c.updated_at, (SELECT COUNT(*) FROM course_modules m WHERE m.course_id = c.id) AS module_count, (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON m.id = l.module_id   WHERE m.course_id = c.id) AS lesson_count FROM courses c JOIN users u ON u.id = c.instructor_id ${admin ? '' : 'WHERE c.instructor_id = ?'} ORDER BY c.updated_at DESC`,
    admin ? [] : [user.id]
  );
  return rows;
}

export async function getCourse(user, courseId) {
  const course = await loadCourse(pool, courseId, user);

  const [objectives] = await pool.query(
    'SELECT id, objective, position FROM course_objectives WHERE course_id = ? ORDER BY position',
    [courseId]
  );
  const [modules] = await pool.query(
    'SELECT id, title, description, position FROM course_modules WHERE course_id = ? ORDER BY position',
    [courseId]
  );
  const [lessons] = await pool.query(
    `SELECT l.id, l.module_id, l.title, l.slug, l.position, l.estimated_minutes, l.is_preview, l.status FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ? ORDER BY l.position`, [courseId]
  );
  const [resources] = await pool.query(
    `SELECT r.id, r.lesson_id, r.title, r.file_url, r.mime_type, r.size_bytes FROM lesson_resources r JOIN lessons l ON l.id = r.lesson_id JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ?`, [courseId]
  );

  const resByLesson = new Map();
  resources.forEach((r) => {
    if (!resByLesson.has(r.lesson_id)) resByLesson.set(r.lesson_id, []);
    resByLesson.get(r.lesson_id).push(r);
  });
  const lessonsByModule = new Map();
  lessons.forEach((l) => {
    if (!lessonsByModule.has(l.module_id)) lessonsByModule.set(l.module_id, []);
    lessonsByModule.get(l.module_id).push({ ...l, resources: resByLesson.get(l.id) ?? [] });
  });

  return {
    ...course,
    objectives,
    modules: modules.map((m) => ({ ...m, lessons: lessonsByModule.get(m.id) ?? [] })),
  };
}

export async function createCourse(user, input) {
  const { objectives, ...data } = input;
  await assertCategory(pool, data.category_id);

  const courseId = await withTx(async (conn) => {
    const slug = await uniqueSlug(conn, 'courses', slugify(data.title));
    const row = { ...data, instructor_id: user.id, slug };
    if (!isAdmin(user)) delete row.is_featured;

    const [result] = await conn.query('INSERT INTO courses SET ?', [row]);
    if (objectives?.length) {
      await conn.query('INSERT INTO course_objectives (course_id, objective, position) VALUES ?', [
        objectives.map((o, i) => [result.insertId, o, i + 1]),
      ]);
    }
    return result.insertId;
  });

  return getCourse(user, courseId);
}

export async function updateCourse(user, courseId, input) {
  await loadCourse(pool, courseId, user);
  const data = { ...input };
  if (!isAdmin(user)) delete data.is_featured;
  if (data.category_id !== undefined) await assertCategory(pool, data.category_id);
  if (Object.keys(data).length) {
    await pool.query('UPDATE courses SET ? WHERE id = ?', [data, courseId]);
  }
  return getCourse(user, courseId);
}

export async function setThumbnail(user, courseId, file) {
  const newUrl = `/uploads/thumbnails/${file.filename}`;
  try {
    const course = await loadCourse(pool, courseId, user);
    await pool.query('UPDATE courses SET thumbnail_url = ? WHERE id = ?', [newUrl, courseId]);
    await removeFiles([course.thumbnail_url]);
    return { thumbnail_url: newUrl };
  } catch (err) {
    await removeFiles([newUrl]);
    throw err;
  }
}

export async function setStatus(user, courseId, status) {
  const course = await loadCourse(pool, courseId, user);

  if (status === 'published') {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS n FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ? AND l.status = 'published'`,
      [courseId]
    );
    if (!row.n) throw new ApiError(422, 'Publish at least one lesson before publishing the course');
  }

  await pool.query(
    'UPDATE courses SET status = ?, published_at = ? WHERE id = ?',
    [status, status === 'published' ? course.published_at ?? new Date() : course.published_at, courseId]
  );
  return getCourse(user, courseId);
}

export async function deleteCourse(user, courseId) {
  const course = await loadCourse(pool, courseId, user);
  if (course.status === 'published') {
    throw new ApiError(409, 'Unpublish or archive the course before deleting it');
  }

  const [[enrolled]] = await pool.query(
    'SELECT COUNT(*) AS n FROM enrollments WHERE course_id = ?',
    [courseId]
  );
  if (Number(enrolled.n) > 0) {
    throw new ApiError(
      409,
      'This course has student enrollments or certificates and cannot be deleted. Archive it instead.'
    );
  }

  const [files] = await pool.query(
    `SELECT r.file_url FROM lesson_resources r JOIN lessons l ON l.id = r.lesson_id JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ?`,
    [courseId]
  );

  await withTx(async (conn) => {
    await conn.query('DELETE FROM exercises WHERE course_id = ?', [courseId]);
    await conn.query(
      'DELETE o FROM question_options o JOIN questions q ON q.id = o.question_id JOIN quizzes z ON z.id = q.quiz_id WHERE z.course_id = ?',
      [courseId]
    );
    await conn.query(
      'DELETE a FROM question_accepted_answers a JOIN questions q ON q.id = a.question_id JOIN quizzes z ON z.id = q.quiz_id WHERE z.course_id = ?',
      [courseId]
    );
    await conn.query(
      'DELETE q FROM questions q JOIN quizzes z ON z.id = q.quiz_id WHERE z.course_id = ?',
      [courseId]
    );
    await conn.query('DELETE FROM quizzes WHERE course_id = ?', [courseId]);
    await conn.query(
      `DELETE r FROM lesson_resources r JOIN lessons l ON l.id = r.lesson_id JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ?`,
      [courseId]
    );
    await conn.query(
      'DELETE l FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ?',
      [courseId]
    );
    await conn.query('DELETE FROM course_modules WHERE course_id = ?', [courseId]);
    await conn.query('DELETE FROM course_objectives WHERE course_id = ?', [courseId]);
    await conn.query('DELETE FROM courses WHERE id = ?', [courseId]);
  });

  await removeFiles([course.thumbnail_url, ...files.map((f) => f.file_url)]);
}


export async function replaceObjectives(user, courseId, objectives) {
  await loadCourse(pool, courseId, user);
  await withTx(async (conn) => {
    await conn.query('DELETE FROM course_objectives WHERE course_id = ?', [courseId]);
    if (objectives.length) {
      await conn.query('INSERT INTO course_objectives (course_id, objective, position) VALUES ?', [
        objectives.map((o, i) => [courseId, o, i + 1]),
      ]);
    }
  });
  const [rows] = await pool.query(
    'SELECT id, objective, position FROM course_objectives WHERE course_id = ? ORDER BY position',
    [courseId]
  );
  return rows;
}
// modules

export async function createModule(user, courseId, input) {
  return withTx(async (conn) => {
    await loadCourse(conn, courseId, user, true);
    const position = await nextPosition(conn, 'course_modules', 'course_id', courseId);
    const [result] = await conn.query('INSERT INTO course_modules SET ?', [
      { ...input, course_id: courseId, position },
    ]);
    const [[row]] = await conn.query('SELECT * FROM course_modules WHERE id = ?', [result.insertId]);
    return row;
  });
}

export async function updateModule(user, moduleId, input) {
  await loadModule(pool, moduleId, user);
  await pool.query('UPDATE course_modules SET ? WHERE id = ?', [input, moduleId]);
  const [[row]] = await pool.query('SELECT * FROM course_modules WHERE id = ?', [moduleId]);
  return row;
}

export async function reorderModules(user, courseId, ids) {
  await withTx(async (conn) => {
    await loadCourse(conn, courseId, user, true);
    await reorder(conn, 'course_modules', 'course_id', courseId, ids);
  });
  const [rows] = await pool.query(
    'SELECT id, title, position FROM course_modules WHERE course_id = ? ORDER BY position',
    [courseId]
  );
  return rows;
}

export async function deleteModule(user, moduleId) {
  await loadModule(pool, moduleId, user);
  const [files] = await pool.query(
    `SELECT r.file_url FROM lesson_resources r JOIN lessons l ON l.id = r.lesson_id WHERE l.module_id = ?`,
    [moduleId]
  );
  await withTx(async (conn) => {
    await conn.query(
      'DELETE r FROM lesson_resources r JOIN lessons l ON l.id = r.lesson_id WHERE l.module_id = ?',
      [moduleId]
    );
    await conn.query('DELETE FROM lessons WHERE module_id = ?', [moduleId]);
    await conn.query('DELETE FROM course_modules WHERE id = ?', [moduleId]);
  });
  await removeFiles(files.map((f) => f.file_url));
}
// lessons 

export async function createLesson(user, moduleId, input) {
  return withTx(async (conn) => {
    await loadModule(conn, moduleId, user, true);
    const position = await nextPosition(conn, 'lessons', 'module_id', moduleId);
    const slug = await uniqueSlug(conn, 'lessons', slugify(input.title), 'AND module_id = ?', [moduleId]);
    const [result] = await conn.query('INSERT INTO lessons SET ?', [
      { ...input, module_id: moduleId, slug, position },
    ]);
    const [[row]] = await conn.query('SELECT * FROM lessons WHERE id = ?', [result.insertId]);
    return row;
  });
}

export async function getLesson(user, lessonId) {
  const lesson = await loadLesson(pool, lessonId, user);
  const [resources] = await pool.query(
    'SELECT id, title, file_url, mime_type, size_bytes FROM lesson_resources WHERE lesson_id = ?',
    [lessonId]
  );
  const { instructor_id, ...rest } = lesson;
  return { ...rest, resources };
}

export async function updateLesson(user, lessonId, input) {
  await loadLesson(pool, lessonId, user);
  await pool.query('UPDATE lessons SET ? WHERE id = ?', [input, lessonId]);
  return getLesson(user, lessonId);
}

export async function reorderLessons(user, moduleId, ids) {
  await withTx(async (conn) => {
    await loadModule(conn, moduleId, user, true);
    await reorder(conn, 'lessons', 'module_id', moduleId, ids);
  });
  const [rows] = await pool.query(
    'SELECT id, title, position FROM lessons WHERE module_id = ? ORDER BY position',
    [moduleId]
  );
  return rows;
}

export async function deleteLesson(user, lessonId) {
  await loadLesson(pool, lessonId, user);
  const [files] = await pool.query('SELECT file_url FROM lesson_resources WHERE lesson_id = ?', [lessonId]);
  await withTx(async (conn) => {
    await conn.query('DELETE FROM lesson_resources WHERE lesson_id = ?', [lessonId]);
    await conn.query('DELETE FROM lessons WHERE id = ?', [lessonId]);
  });
  await removeFiles(files.map((f) => f.file_url));
}
// resources

export async function addResource(user, lessonId, file, title) {
  const fileUrl = `/uploads/resources/${file.filename}`;
  try {
    await loadLesson(pool, lessonId, user);
    const [result] = await pool.query('INSERT INTO lesson_resources SET ?', [
      {
        lesson_id: lessonId,
        title: title || file.originalname.slice(0, 200),
        file_url: fileUrl,
        mime_type: file.mimetype,
        size_bytes: file.size,
      },
    ]);
    const [[row]] = await pool.query('SELECT * FROM lesson_resources WHERE id = ?', [result.insertId]);
    return row;
  } catch (err) {
    await removeFiles([fileUrl]);
    throw err;
  }
}

export async function deleteResource(user, resourceId) {
  const [rows] = await pool.query(
    `SELECT r.id, r.file_url, c.instructor_id FROM lesson_resources r JOIN lessons l ON l.id = r.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id WHERE r.id = ?`,
    [resourceId]
  );
  assertOwner(rows[0], user, 'Resource');
  await pool.query('DELETE FROM lesson_resources WHERE id = ?', [resourceId]);
  await removeFiles([rows[0].file_url]);
}

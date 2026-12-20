import { pool } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const AUDIENCES = ['kids', 'adults', 'all'];

const SORTS = {
  newest: 'c.published_at DESC, c.id DESC',
  popular: 'enrollment_count DESC, c.id DESC',
  title: 'c.title ASC',
};

// query params can be arrays (?q=a&q=b), so only accept plain strings
const str = (v) => (typeof v === 'string' ? v.trim() : '');

export async function listCategories(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.parent_id, c.name, c.slug, c.description, c.icon,
      COUNT(co.id) AS course_count
      FROM categories c
      LEFT JOIN courses co ON co.category_id = c.id AND co.status = 'published'
      GROUP BY c.id
      ORDER BY c.name`
    );

    // two levels only: parents carry their children's course counts too
    const nodes = new Map(rows.map((r) => [r.id, { ...r, children: [] }]));
    const roots = [];
    for (const node of nodes.values()) {
      const parent = nodes.get(node.parent_id);
      if (parent) {
        parent.children.push(node);
        parent.course_count += node.course_count;
      } else {
        roots.push(node);
      }
    }

    res.json({ data: roots });
  } catch (err) {
    next(err);
  }
}

export async function listCourses(req, res, next) {
  try {
    const text = str(req.query.q);
    const category = str(req.query.category);
    const difficulty = str(req.query.difficulty);
    const audience = str(req.query.audience);
    const sort = str(req.query.sort);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

    if (difficulty && !DIFFICULTIES.includes(difficulty)) {
      throw new ApiError(400, 'Invalid difficulty');
    }
    if (audience && !AUDIENCES.includes(audience)) {
      throw new ApiError(400, 'Invalid audience');
    }
    if (sort && !SORTS[sort]) {
      throw new ApiError(400, 'Invalid sort option');
    }

    const where = ["c.status = 'published'"];
    const whereParams = [];
    const selectParams = [];
    let relevance = '';

    if (text) {
      // FULLTEXT ignores tokens shorter than 3 chars, so drop them and
      // fall back to LIKE when nothing usable is left
      const terms = text
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 3);

      if (terms.length) {
        const against = terms.map((t) => `+${t}*`).join(' ');
        relevance = ', MATCH(c.title, c.short_description) AGAINST (? IN BOOLEAN MODE) AS relevance';
        selectParams.push(against);
        where.push('MATCH(c.title, c.short_description) AGAINST (? IN BOOLEAN MODE)');
        whereParams.push(against);
      } else {
        where.push('c.title LIKE ?');
        whereParams.push(`%${text}%`);
      }
    }

    if (category) {
      // a parent category also matches courses in its children
      where.push('(cat.slug = ? OR cat.parent_id = (SELECT id FROM categories WHERE slug = ?))');
      whereParams.push(category, category);
    }
    if (difficulty) {
      where.push('c.difficulty = ?');
      whereParams.push(difficulty);
    }
    if (audience === 'kids' || audience === 'adults') {
      where.push("c.audience IN (?, 'all')");
      whereParams.push(audience);
    }
    if (['1', 'true'].includes(str(req.query.featured))) {
      where.push('c.is_featured = 1');
    }

    const order = SORTS[sort] || (relevance ? 'relevance DESC, c.id DESC' : SORTS.newest);
    const whereSql = where.join(' AND ');

    const listSql = `
      SELECT c.id, c.title, c.slug, c.short_description, c.thumbnail_url,
             c.difficulty, c.audience, c.story_theme, c.estimated_duration_minutes, c.is_featured, c.published_at,

             cat.name AS category_name, cat.slug AS category_slug,
             u.full_name AS instructor_name,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
             (SELECT COUNT(*)
                FROM lessons l
                JOIN course_modules m ON m.id = l.module_id
               WHERE m.course_id = c.id AND l.status = 'published') AS lesson_count
             ${relevance}
        FROM courses c
        JOIN categories cat ON cat.id = c.category_id
        JOIN users u ON u.id = c.instructor_id
       WHERE ${whereSql}
       ORDER BY ${order}
       LIMIT ? OFFSET ?`;

    const countSql = `
      SELECT COUNT(*) AS total
        FROM courses c
        JOIN categories cat ON cat.id = c.category_id
       WHERE ${whereSql}`;

    const [[rows], [[{ total }]]] = await Promise.all([
      pool.query(listSql, [...selectParams, ...whereParams, limit, (page - 1) * limit]),
      pool.query(countSql, whereParams),
    ]);

    res.json({
      data: rows.map((r) => ({ ...r, is_featured: Boolean(r.is_featured) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCourse(req, res, next) {
  try {
    const [[course]] = await pool.query(
      `SELECT c.id, c.title, c.slug, c.short_description, c.description, c.thumbnail_url,
              c.difficulty, c.audience, c.story_theme, c.estimated_duration_minutes, c.pass_percentage,
              c.is_featured, c.published_at,
              cat.name AS category_name, cat.slug AS category_slug,
              u.id AS instructor_id, u.full_name AS instructor_name,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count
         FROM courses c
         JOIN categories cat ON cat.id = c.category_id
         JOIN users u ON u.id = c.instructor_id
        WHERE c.slug = ? AND c.status = 'published'`,
      [req.params.slug]
    );
    if (!course) throw new ApiError(404, 'Course not found');

    const [[objectives], [modules], [lessons]] = await Promise.all([
      pool.query(
        'SELECT id, objective FROM course_objectives WHERE course_id = ? ORDER BY position',
        [course.id]
      ),
      pool.query(
        'SELECT id, title, description, position FROM course_modules WHERE course_id = ? ORDER BY position',
        [course.id]
      ),
      // lesson bodies are not sent here, only the outline
      pool.query(
        `SELECT l.id, l.module_id, l.title, l.slug, l.position, l.estimated_minutes, l.is_preview
           FROM lessons l
           JOIN course_modules m ON m.id = l.module_id
          WHERE m.course_id = ? AND l.status = 'published'
          ORDER BY m.position, l.position`,
        [course.id]
      ),
    ]);

    const lessonsByModule = new Map();
    for (const lesson of lessons) {
      const list = lessonsByModule.get(lesson.module_id) ?? [];
      list.push({ ...lesson, is_preview: Boolean(lesson.is_preview) });
      lessonsByModule.set(lesson.module_id, list);
    }

    res.json({
      data: {
        ...course,
        is_featured: Boolean(course.is_featured),
        lesson_count: lessons.length,
        objectives: objectives.map((o) => o.objective),
        modules: modules.map((m) => ({ ...m, lessons: lessonsByModule.get(m.id) ?? [] })),
      },
    });
  } catch (err) {
    next(err);
  }
}

// full lesson content for lessons the instructor marked as free preview
export async function getPreviewLesson(req, res, next) {
  try {
    const { slug, lessonSlug } = req.params;
    const [[lesson]] = await pool.query(
      `SELECT l.id, l.title, l.slug, l.content, l.video_url, l.story_intro, l.estimated_minutes, m.title AS module_title, c.title AS course_title, c.slug AS course_slug
        FROM lessons l
        JOIN course_modules m ON m.id = l.module_id
        JOIN courses c ON c.id = m.course_id
        WHERE c.slug = ? AND l.slug = ?
        AND c.status = 'published' AND l.status = 'published' AND l.is_preview = 1`,
      [slug, lessonSlug]
    );
    if (!lesson) throw new ApiError(404, 'Preview lesson not found');

    res.json({ data: lesson });
  } catch (err) {
    next(err);
  }
}

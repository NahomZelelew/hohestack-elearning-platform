import 'dotenv/config';
import { pool } from '../config/db.js';

const mc = (body, options, correctIndex, explanation, points = 1) => ({
  type: 'multiple_choice',
  body,
  explanation,
  points,
  options: options.map((text, i) => ({ body: text, isCorrect: i === correctIndex })),
  acceptedAnswers: [],
});

const tf = (body, answer, explanation, points = 1) => ({
  type: 'true_false',
  body,
  explanation,
  points,
  options: [
    { body: 'True', isCorrect: answer === true },
    { body: 'False', isCorrect: answer === false },
  ],
  acceptedAnswers: [],
});

const sa = (body, answers, explanation, points = 1, caseSensitive = false) => ({
  type: 'short_answer',
  body,
  explanation,
  points,
  options: [],
  acceptedAnswers: answers.map((answerText) => ({ answerText, caseSensitive })),
});

// seed data
const QUIZZES = [
  {
    courseSlug: 'html-fundamentals',
    title: 'HTML Fundamentals Quiz',
    description: 'Check your grasp of core HTML elements, attributes and document structure.',
    timeLimitMinutes: 10,
    passPercentage: 70,
    maxAttempts: null,
    isRequired: true,
    shuffleQuestions: true,
    questions: [
      mc('Which element defines the most important heading on a page?', ['<h1>', '<h6>', '<head>', '<header>'], 0,
        '<h1> is the top-level heading; <h6> is the least important.'),
      mc('Which attribute provides alternative text for an image?', ['title', 'alt', 'src', 'caption'], 1,
        'The alt attribute is read by screen readers and shown if the image fails to load.'),
      tf('The <div> element is a semantic element that describes the meaning of its content.', false,
        '<div> is a generic container with no semantic meaning. Prefer <section>, <article>, <nav>, etc. when they fit.'),
      mc('Which tag creates a hyperlink?', ['<link>', '<href>', '<a>', '<url>'], 2,
        'The anchor element <a> with an href attribute creates a hyperlink.'),
      sa('Which HTML tag creates an unordered (bulleted) list? Answer with the tag name.', ['ul', '<ul>', '<ul></ul>'],
        '<ul> wraps <li> items to form a bulleted list.', 2),
      mc('What does the <!DOCTYPE html> declaration do?',
        ['Links a stylesheet to the page', 'Tells the browser to render the page in standards mode (HTML5)',
          'Defines the page title', 'Imports the JavaScript runtime'], 1,
        'Without a doctype, browsers may fall back to quirks mode and render inconsistently.'),
    ],
  },
  {
    courseSlug: 'css-layout-basics',
    title: 'CSS Layout Basics Quiz',
    description: 'Flexbox, Grid, positioning and the box model.',
    timeLimitMinutes: 10,
    passPercentage: 70,
    maxAttempts: 3,
    isRequired: false,
    shuffleQuestions: true,
    questions: [
      mc('Which declaration turns an element into a flex container?',
        ['display: flex;', 'position: flex;', 'flex: container;', 'layout: flex;'], 0,
        'display: flex makes the element a flex container and its children flex items.'),
      mc('Which property aligns flex items along the main axis?',
        ['align-items', 'justify-content', 'flex-wrap', 'align-content'], 1,
        'justify-content distributes space on the main axis; align-items works on the cross axis.'),
      tf('An element with position: absolute is positioned relative to its nearest positioned ancestor.', true,
        'If no ancestor is positioned, it falls back to the initial containing block.'),
      sa('Which CSS property sets the space between grid rows and columns?', ['gap', 'grid-gap'],
        'gap (formerly grid-gap) controls gutters in Grid and Flexbox layouts.', 2),
      mc('In the CSS box model, which part sits outside the border?',
        ['padding', 'content', 'margin', 'outline-offset'], 2,
        'From inside out: content, padding, border, margin.'),
      mc('Which declaration creates three equal-width grid columns?',
        ['grid-template-columns: repeat(3, 1fr);', 'grid-columns: 3;', 'columns: grid(3);', 'display: grid(3);'], 0,
        'repeat(3, 1fr) creates three columns that share the free space equally.'),
    ],
  },
  {
    courseSlug: 'javascript-basics',
    title: 'JavaScript Basics Quiz',
    description: 'Variables, types, operators, arrays and JSON.',
    timeLimitMinutes: 15,
    passPercentage: 70,
    maxAttempts: null,
    isRequired: true,
    shuffleQuestions: true,
    questions: [
      mc('Which keyword declares a block-scoped variable that can be reassigned?', ['var', 'let', 'const', 'static'], 1,
        'let is block-scoped and reassignable; const is block-scoped but cannot be reassigned.'),
      mc('What does typeof null return?', ['"null"', '"undefined"', '"object"', '"number"'], 2,
        'This is a long-standing quirk of the language: typeof null is "object".'),
      tf('The === operator compares both value and type without type coercion.', true,
        '=== is strict equality; == performs type coercion first.'),
      sa('Which array method returns a new array by transforming every element?', ['map', '.map', 'map()', '.map()'],
        'Array.prototype.map applies a callback to each element and collects the results.', 2),
      mc('What does Array.isArray([]) return?', ['true', 'false', 'undefined', 'It throws an error'], 0,
        'Array.isArray reliably detects arrays, unlike typeof which returns "object".'),
      mc('Which method converts a JSON string into a JavaScript value?',
        ['JSON.stringify()', 'JSON.parse()', 'JSON.decode()', 'Object.fromJSON()'], 1,
        'JSON.parse turns text into a value; JSON.stringify does the opposite.'),
    ],
  },
];

// seeding logic
async function seedQuiz(def) {
  const [courses] = await pool.query('SELECT id FROM courses WHERE slug = ?', [def.courseSlug]);
  if (!courses.length) {
    console.warn(`  ! course "${def.courseSlug}" not found, skipped`);
    return 'missing';
  }
  const courseId = courses[0].id;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    
    const [existing] = await conn.query(
      'SELECT id FROM quizzes WHERE course_id = ? AND title = ? LIMIT 1 FOR UPDATE',
      [courseId, def.title]
    );
    if (existing.length) {
      await conn.rollback();
      return 'exists';
    }

    const [quizResult] = await conn.execute(
      `INSERT INTO quizzes
          (course_id, module_id, title, description, time_limit_minutes, pass_percentage,
          max_attempts, is_required, shuffle_questions, status)
        VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, 'published')`,
      [
        courseId,
        def.title,
        def.description,
        def.timeLimitMinutes,
        def.passPercentage,
        def.maxAttempts,
        def.isRequired ? 1 : 0,
        def.shuffleQuestions ? 1 : 0,
      ]
    );
    const quizId = quizResult.insertId;

    for (let i = 0; i < def.questions.length; i++) {
      const q = def.questions[i];
      const [qResult] = await conn.execute(
        `INSERT INTO questions (quiz_id, question_type, body, explanation, points, position)
          VALUES (?, ?, ?, ?, ?, ?)`,
        [quizId, q.type, q.body, q.explanation ?? null, q.points, i + 1]
      );

      if (q.options.length) {
        await conn.query(
          'INSERT INTO question_options (question_id, body, is_correct, position) VALUES ?',
          [q.options.map((o, idx) => [qResult.insertId, o.body, o.isCorrect ? 1 : 0, idx + 1])]
        );
      }
      if (q.acceptedAnswers.length) {
        await conn.query(
          'INSERT INTO question_accepted_answers (question_id, answer_text, case_sensitive) VALUES ?',
          [q.acceptedAnswers.map((a) => [qResult.insertId, a.answerText, a.caseSensitive ? 1 : 0])]
        );
      }
    }

    await conn.commit();
    return 'created';
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function main() {
  console.log('Seeding quizzes...');
  const summary = { created: 0, exists: 0, missing: 0 };

  for (const def of QUIZZES) {
    const outcome = await seedQuiz(def);
    summary[outcome] += 1;
    console.log(`  - ${def.courseSlug} / "${def.title}": ${outcome}`);
  }

  console.log(`Done. created=${summary.created} existing=${summary.exists} missing-course=${summary.missing}`);
}

main()
  .catch((err) => {
    console.error('Seeding quizzes failed:', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

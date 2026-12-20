import { pool } from '../config/db.js';

const SEED = {
  'html-fundamentals': [
    {
      title: 'Build Your First Page',
      instructions:
        '<p>Add an <code>&lt;h1&gt;</code> heading that says <strong>Hello HoheStack</strong> and a <code>&lt;p&gt;</code> paragraph below it.</p>',
      exercise_type: 'html_css_js',
      starter_html: '<!-- Write your HTML here -->\n',
      starter_css: '',
      starter_js: '',
      solution_html: '<h1>Hello HoheStack</h1>\n<p>This is my first web page.</p>\n',
      solution_css: '',
      solution_js: '',
      hint: 'Use <h1>...</h1> for the heading and <p>...</p> for the paragraph.',
      points: 10,
      position: 1,
      check_config: {
        tests: [
          { type: 'selector_exists', selector: 'h1', label: 'Add an <h1> tag' },
          { type: 'text_includes', selector: 'h1', value: 'Hello', label: '<h1> contains "Hello"' },
          { type: 'selector_exists', selector: 'p', label: 'Add a <p> paragraph' },
        ],
      },
    },
    {
      title: 'Create a Shopping List',
      instructions:
        '<p>Create an unordered list (<code>&lt;ul&gt;</code>) with at least three <code>&lt;li&gt;</code> items, and give the list the class <code>shopping</code>.</p>',
      exercise_type: 'html_css_js',
      starter_html: '<h2>My Shopping List</h2>\n<!-- Add your list below -->\n',
      starter_css: '',
      starter_js: '',
      solution_html:
        '<h2>My Shopping List</h2>\n<ul class="shopping">\n  <li>Bread</li>\n  <li>Milk</li>\n  <li>Eggs</li>\n</ul>\n',
      solution_css: '',
      solution_js: '',
      hint: 'A <ul> wraps several <li> elements. Add class="shopping" to the <ul>.',
      points: 15,
      position: 2,
      check_config: {
        tests: [
          { type: 'selector_exists', selector: 'ul.shopping', label: 'Add a <ul> with class "shopping"' },
          { type: 'selector_exists', selector: 'ul.shopping li', label: 'The list has <li> items' },
          { type: 'selector_exists', selector: 'ul.shopping li:nth-child(3)', label: 'The list has at least 3 items' },
        ],
      },
    },
  ],
  'css-layout-basics': [
    {
      title: 'Style the Heading',
      instructions:
        '<p>Make the <code>h1</code> text lime green: <code>rgb(198, 244, 50)</code>, and center it with <code>text-align: center</code>.</p>',
      exercise_type: 'html_css_js',
      starter_html: '<h1>Welcome to HoheStack</h1>\n',
      starter_css: '/* Style the h1 here */\n',
      starter_js: '',
      solution_html: '<h1>Welcome to HoheStack</h1>\n',
      solution_css: 'h1 {\n  color: rgb(198, 244, 50);\n  text-align: center;\n}\n',
      solution_js: '',
      hint: 'Use the color and text-align properties on the h1 selector.',
      points: 10,
      position: 1,
      check_config: {
        tests: [
          { type: 'css_property', selector: 'h1', property: 'color', value: 'rgb(198, 244, 50)', label: 'h1 color is rgb(198, 244, 50)' },
          { type: 'css_property', selector: 'h1', property: 'text-align', value: 'center', label: 'h1 is centered' },
        ],
      },
    },
    {
      title: 'Center with Flexbox',
      instructions:
        '<p>Turn <code>.container</code> into a flex container and center its children horizontally with <code>justify-content: center</code> and vertically with <code>align-items: center</code>.</p>',
      exercise_type: 'html_css_js',
      starter_html: '<div class="container">\n  <div class="box">Box</div>\n</div>\n',
      starter_css: '.container {\n  height: 200px;\n  border: 2px dashed #888;\n}\n\n.box {\n  width: 80px;\n  height: 80px;\n  background: #c6f432;\n}\n',
      starter_js: '',
      solution_html: '<div class="container">\n  <div class="box">Box</div>\n</div>\n',
      solution_css: '.container {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  height: 200px;\n  border: 2px dashed #888;\n}\n\n.box {\n  width: 80px;\n  height: 80px;\n  background: #c6f432;\n}\n',
      solution_js: '',
      hint: 'Start with display: flex on .container, then add justify-content and align-items.',
      points: 15,
      position: 2,
      check_config: {
        tests: [
          { type: 'css_property', selector: '.container', property: 'display', value: 'flex', label: '.container uses display: flex' },
          { type: 'css_property', selector: '.container', property: 'justify-content', value: 'center', label: 'Centered horizontally' },
          { type: 'css_property', selector: '.container', property: 'align-items', value: 'center', label: 'Centered vertically' },
        ],
      },
    },
  ],
  'javascript-basics': [
    {
      title: 'Write an add() Function',
      instructions:
        '<p>Write a function named <code>add(a, b)</code> that returns the sum of its two arguments.</p>',
      exercise_type: 'javascript_function',
      starter_html: '',
      starter_css: '',
      starter_js: '// Write your function below\nfunction add(a, b) {\n  \n}\n',
      solution_html: '',
      solution_css: '',
      solution_js: 'function add(a, b) {\n  return a + b;\n}\n',
      hint: 'Use the return keyword: return a + b;',
      points: 10,
      position: 1,
      check_config: {
        tests: [
          { type: 'js_return', call: 'add(2, 3)', expect: 5, label: 'add(2, 3) returns 5' },
          { type: 'js_return', call: 'add(-1, 1)', expect: 0, label: 'add(-1, 1) returns 0' },
          { type: 'js_return', call: 'add(10, 15)', expect: 25, label: 'add(10, 15) returns 25' },
        ],
      },
    },
    {
      title: 'Log a Message to the Console',
      instructions:
        '<p>Use <code>console.log()</code> to print the text <strong>Done</strong> to the console.</p>',
      exercise_type: 'output_match',
      starter_html: '',
      starter_css: '',
      starter_js: '// Print "Done" to the console\n',
      solution_html: '',
      solution_css: '',
      solution_js: 'console.log("Done");\n',
      hint: 'console.log("Done");',
      points: 10,
      position: 2,
      check_config: {
        tests: [{ type: 'console_includes', value: 'Done', label: 'Logs "Done"' }],
      },
    },
  ],
};

async function seed() {
  const slugs = Object.keys(SEED);
  const [courses] = await pool.query('SELECT id, slug FROM courses WHERE slug IN (?)', [slugs]);
  const courseBySlug = new Map(courses.map((c) => [c.slug, c.id]));

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let inserted = 0;

    for (const slug of slugs) {
      const courseId = courseBySlug.get(slug);
      if (!courseId) {
        console.warn(`! Course "${slug}" not found - skipping`);
        continue;
      }

      const titles = SEED[slug].map((e) => e.title);
      await conn.query(
        `DELETE s FROM exercise_submissions s
          JOIN exercises e ON e.id = s.exercise_id
          WHERE e.course_id = ? AND e.title IN (?)`,
        [courseId, titles]
      );
      await conn.query('DELETE FROM exercises WHERE course_id = ? AND title IN (?)', [
        courseId,
        titles,
      ]);

      for (const ex of SEED[slug]) {
        await conn.query(
          `INSERT INTO exercises
            (course_id, lesson_id, title, instructions, exercise_type,
              starter_html, starter_css, starter_js,
              solution_html, solution_css, solution_js,
              check_config, hint, points, position, is_required, status)
            VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'published')`,
          [
            courseId,
            ex.title,
            ex.instructions,
            ex.exercise_type,
            ex.starter_html,
            ex.starter_css,
            ex.starter_js,
            ex.solution_html,
            ex.solution_css,
            ex.solution_js,
            JSON.stringify(ex.check_config),
            ex.hint,
            ex.points,
            ex.position,
          ]
        );
        inserted += 1;
      }
      console.log(`✓ ${slug}: seeded ${SEED[slug].length} exercise(s)`);
    }

    await conn.commit();
    console.log(`Done. Inserted ${inserted} exercise(s).`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

seed()
  .catch((err) => {
    console.error('Seeding exercises failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
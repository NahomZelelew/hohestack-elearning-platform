import { pool } from '../src/config/db.js';

const YT_HOST = ['www', 'youtube', 'com'].join('.');
const yt = (id) => `https://${YT_HOST}/watch?v=${id}`;
const md = (...rows) => rows.join('\n');

const VIDEO = {
  htmlMosh: yt('qz0aGYrrlhU'),
  htmlTraversy: yt('UB1O30fR-EE'),
  cssTraversy: yt('yfoY53QXEnI'),
  flexbox: yt('JJSoEo8JSnc'),
  jsFcc: yt('PkZNo7MFNFg'),
  jsTraversy: yt('hdI2bqOjy3c'),
  domTraversy: yt('0ik6X4DJKCc'),
  modernJs: yt('NCwa_xi0Uuc'),
  fetchApi: yt('-ZI0ea5O2oA'),
  llmIntro: yt('zjkBMFhNj_g'),
  promptFcc: yt('_ZvnD73m40o'),
  promptPractical: yt('nN-czQqWuE4'),
  promptDair: yt('dOxUroR57xs'),
};

const lesson = (slug, title, video_url, estimated_minutes, content, story_intro = null) => ({
  slug, title, video_url, estimated_minutes, content, story_intro,
});

const exercise = (lessonSlug, title, language, instructions, starter_code, solution_code, tests, hints) => ({
  lessonSlug,
  title,
  instructions,
  exercise_type: language === 'javascript' ? 'javascript_function' : 'html_css_js',
  starter_html: language === 'html' ? starter_code : '',
  starter_css: language === 'css' ? starter_code : '',
  starter_js: language === 'javascript' ? starter_code : '',
  solution_html: language === 'html' ? solution_code : '',
  solution_css: language === 'css' ? solution_code : '',
  solution_js: language === 'javascript' ? solution_code : '',
  check_config: { tests },
  hint: Array.isArray(hints) ? hints.join(' ') : hints,
});

const question = (body, correctAt, [correct, ...wrong], explanation) => {
  const options = wrong.map((opt) => ({ body: opt, is_correct: 0 }));
  options.splice(correctAt, 0, { body: correct, is_correct: 1 });
  return { body, explanation, options };
};

const CATEGORIES = {
  web: { name: 'Web Development', slug: 'web-development', description: 'HTML, CSS, JavaScript and full-stack engineering.' },
  logic: { name: 'Coding Logic', slug: 'coding-logic', description: 'Programming fundamentals and problem solving.' },
  ai: { name: 'AI Engineering', slug: 'ai-engineering', description: 'Language models, prompts and AI-powered systems.' },
};

const COURSES = [
  {
    category: 'web',
    slug: 'kids-web-village-html-css',
    title: 'Build Your First Web Village (HTML & CSS for Kids)',
    short_description: 'Build houses, signs and streets for your own village using HTML and CSS.',
    description: 'A story quest where young builders learn HTML structure and CSS style by creating a village, one building at a time.',
    difficulty: 'beginner',
    audience: 'kids',
    story_theme: 'Web Village Quest',
    estimated_duration_minutes: 80,
    objectives: [
      'Build a web page with headings, paragraphs and buttons',
      'Change colors, spacing and borders with CSS',
      'Line things up side by side with Flexbox',
    ],
    modules: [
      {
        title: 'The Village Blueprint',
        description: 'Use HTML to put up your first signs and houses.',
        lessons: [
          lesson('village-sign', 'Raise the Village Sign', VIDEO.htmlMosh, 20,
            md('# Raise the Village Sign', '', 'HTML uses **tags** to say what each thing is.', '', '```html', '<h1>Sunny Village</h1>', '```', '', '`<h1>` opens the big heading and `</h1>` closes it.'),
            'The village has no name, and travelers keep walking past! Clue: the biggest sign starts with h and the number 1.'),
          lesson('first-house', 'Your First House', VIDEO.htmlTraversy, 20,
            md('# Your First House', '', 'A `<p>` tag holds a sentence and a `<button>` tag makes something to click.', '', '```html', '<p>Welcome to my house.</p>', '<button>Knock</button>', '```'),
            'A new neighbor wants to visit, but your house has no doorbell. Clue: you can press it.'),
        ],
      },
      {
        title: 'Paint and Arrange',
        description: 'Use CSS to color your village and line up the houses.',
        lessons: [
          lesson('magic-paint', 'The Magic Paint Shop', VIDEO.cssTraversy, 20,
            md('# The Magic Paint Shop', '', 'CSS picks an element and then styles it.', '', '```css', 'h1 {', '  color: green;', '  text-align: center;', '}', '```'),
            'Everything in the village is black and white! Clue: the paint bucket is called CSS.'),
          lesson('village-street', 'Make a Village Street', VIDEO.flexbox, 20,
            md('# Make a Village Street', '', 'Flexbox puts boxes side by side.', '', '```css', '.street {', '  display: flex;', '  gap: 16px;', '}', '```'),
            'The houses are stacked like pancakes. Clue: a flexible road can set them in a row.'),
        ],
      },
    ],
    exercises: [
      exercise('village-sign', 'Name Your Village', 'html',
        'Add an `<h1>` that says **Sunny Village** and a `<button>` under it.',
        md('<!-- Build your village sign below -->', ''),
        md('<h1>Sunny Village</h1>', '<button>Ring the bell</button>'),
        [
          { type: 'text_contains', selector: 'h1', value: 'Sunny Village', label: 'Village sign says Sunny Village' },
          { type: 'selector_exists', selector: 'button', label: 'There is a button' },
        ],
        ['Start with <h1> and finish with </h1>.', 'A button looks like <button>Text</button>.']),
      exercise('village-street', 'Line Up the Houses', 'html',
        'Inside `<style>`, make `.street` a flex container so the houses stand side by side.',
        md('<style>', '  .street {', '    /* write your CSS here */', '  }', '</style>', '', '<div class="street">', '  <div class="house">Red House</div>', '  <div class="house">Blue House</div>', '</div>'),
        md('<style>', '  .street {', '    display: flex;', '    gap: 16px;', '  }', '</style>', '', '<div class="street">', '  <div class="house">Red House</div>', '  <div class="house">Blue House</div>', '</div>'),
        [
          { type: 'css_equals', selector: '.street', prop: 'display', value: 'flex', label: 'The street uses flex' },
          { type: 'text_contains', selector: '.house', value: 'Red House', label: 'The Red House is still there' },
        ],
        ['The property is called display.', 'Set it to flex.']),
    ],
    quiz: {
      title: 'Web Village Builder Badge',
      description: 'Show what you know about HTML and CSS.',
      time_limit_minutes: 10, pass_percentage: 60, max_attempts: 5,
      questions: [
        question('Which tag makes the biggest heading?', 1, ['<h1>', '<p>', '<h6>'], 'h1 is the top-level heading.'),
        question('What does CSS do?', 0, ['Styles how a page looks', 'Stores passwords', 'Turns the computer on'], 'CSS controls color, spacing and layout.'),
        question('Which tag makes something you can click like a doorbell?', 2, ['<button>', '<h2>', '<div>'], 'A button is made for clicking.'),
        question('Which CSS line puts boxes side by side?', 1, ['display: flex;', 'color: blue;', 'font-size: 20px;'], 'A flex container lays its children in a row by default.'),
      ],
    },
  },
  {
    category: 'logic',
    slug: 'kids-js-puzzle-lab',
    title: 'JavaScript Magic & Puzzle Lab for Young Coders',
    short_description: 'Solve wizard puzzles with variables, functions and if statements.',
    description: 'Young coders learn JavaScript by brewing spells: storing values, writing functions and making decisions.',
    difficulty: 'beginner',
    audience: 'kids',
    story_theme: 'Logic Wizard Lab',
    estimated_duration_minutes: 80,
    objectives: [
      'Store values in variables',
      'Write functions that return answers',
      'Make decisions with if and else',
    ],
    modules: [
      {
        title: 'The Spell Ingredients',
        description: 'Variables and functions.',
        lessons: [
          lesson('potion-variables', 'Potion Jars (Variables)', VIDEO.jsFcc, 20,
            md('# Potion Jars', '', 'A **variable** is a labeled jar that holds a value.', '', '```js', "const wizard = 'Mimi';", 'let stars = 3;', 'stars = stars + 1;', '```'),
            'The wizard mixed up every potion jar! Clue: give each jar a name with let or const.'),
          lesson('spell-functions', 'Spell Machines (Functions)', VIDEO.jsTraversy, 20,
            md('# Spell Machines', '', 'A **function** takes things in and gives an answer back.', '', '```js', 'function double(number) {', '  return number * 2;', '}', '```'),
            'The spell book only works if the machine gives something back. Clue: the magic word is return.'),
        ],
      },
      {
        title: 'The Puzzle Doors',
        description: 'Decisions and repetition.',
        lessons: [
          lesson('secret-door', 'The Secret Door (if / else)', VIDEO.jsFcc, 20,
            md('# The Secret Door', '', 'Use `if` to choose what happens.', '', '```js', "if (password === 'owl') {", "  console.log('Open');", '} else {', "  console.log('Closed');", '}', '```'),
            'A talking door asks for a password. Clue: if it matches, open. Otherwise, stay shut.'),
          lesson('echo-loops', 'The Echo Cave (Loops)', VIDEO.jsTraversy, 20,
            md('# The Echo Cave', '', 'A **loop** repeats work for you.', '', '```js', 'for (let i = 1; i <= 3; i++) {', "  console.log('Echo ' + i);", '}', '```'),
            'The cave repeats everything you shout. Clue: count how many times with for.'),
        ],
      },
    ],
    exercises: [
      exercise('spell-functions', 'Star Counter Spell', 'javascript',
        'Write `addStars(a, b)` that returns the total number of stars.',
        md('function addStars(a, b) {', '  // your spell here', '}'),
        md('function addStars(a, b) {', '  return a + b;', '}'),
        [
          { type: 'js_return', call: 'addStars(2, 3)', expect: 5, label: 'Adds 2 and 3' },
          { type: 'js_return', call: 'addStars(10, 0)', expect: 10, label: 'Adds 10 and 0' },
        ],
        ['Use the + sign.', 'Do not forget return.']),
      exercise('secret-door', 'Open the Secret Door', 'javascript',
        "Write `openDoor(password)`. Return `'Open'` when the password is `'owl'`, otherwise return `'Closed'`.",
        md('function openDoor(password) {', '  // your spell here', '}'),
        md('function openDoor(password) {', "  if (password === 'owl') {", "    return 'Open';", '  }', "  return 'Closed';", '}'),
        [
          { type: 'js_return', call: "openDoor('owl')", expect: 'Open', label: 'The right password opens' },
          { type: 'js_return', call: "openDoor('cat')", expect: 'Closed', label: 'A wrong password stays closed' },
        ],
        ['Compare with ===.', 'Capital letters matter in your answer.']),
    ],
    quiz: {
      title: 'Logic Wizard Badge',
      description: 'Test your new coding spells.',
      time_limit_minutes: 10, pass_percentage: 60, max_attempts: 5,
      questions: [
        question('What is a variable?', 0, ['A named place that holds a value', 'A kind of keyboard', 'A picture on a page'], 'Variables give names to values.'),
        question('Which word sends an answer out of a function?', 2, ['return', 'send', 'give'], 'return hands the result back.'),
        question('What does 2 + 3 * 2 equal in JavaScript?', 1, ['8', '10', '7'], 'Multiplication happens before addition.'),
        question('When does the else block run?', 1, ['When the if condition is false', 'Every single time', 'Only when the if condition is true'], 'else is the other path.'),
      ],
    },
  },
  {
    category: 'web',
    slug: 'adults-fullstack-js-dom',
    title: 'Full-Stack JavaScript & DOM Engineering: Zero to Hero',
    short_description: 'Modern JavaScript, DOM manipulation, events and API calls.',
    description: 'A practical path from language fundamentals to interactive, data-driven interfaces: modern syntax, the DOM, event handling and the Fetch API.',
    difficulty: 'intermediate',
    audience: 'adults',
    story_theme: null,
    estimated_duration_minutes: 140,
    objectives: [
      'Transform data with modern array methods',
      'Read and update the DOM in response to events',
      'Call HTTP APIs with fetch and handle failures',
    ],
    modules: [
      {
        title: 'Modern JavaScript Core',
        description: 'Language features you use every day.',
        lessons: [
          lesson('js-foundations', 'JavaScript Foundations', VIDEO.jsTraversy, 40,
            md('# JavaScript Foundations', '', 'Types, functions, objects and arrays. Prefer `const`, use `let` when reassigning.', '', '```js', 'const total = [4, 6].reduce((sum, n) => sum + n, 0);', '```')),
          lesson('modern-syntax', 'Modern Syntax and Array Methods', VIDEO.modernJs, 35,
            md('# Modern Syntax', '', 'Destructuring, arrow functions, `map`, `filter` and `reduce`.', '', '```js', 'const names = users.filter((u) => u.active).map(({ name }) => name);', '```')),
        ],
      },
      {
        title: 'DOM and Network Engineering',
        description: 'Build interfaces that react to users and data.',
        lessons: [
          lesson('dom-events', 'DOM Manipulation and Events', VIDEO.domTraversy, 40,
            md('# DOM and Events', '', 'Select nodes, update them, and delegate events to a parent.', '', '```js', "list.addEventListener('click', (e) => {", "  const item = e.target.closest('li');", "  if (item) item.classList.toggle('done');", '});', '```', '', 'Use `textContent` for user input to avoid XSS.')),
          lesson('fetch-api', 'Working with the Fetch API', VIDEO.fetchApi, 25,
            md('# Fetch API', '', '`fetch` only rejects on network failures, so check `res.ok`.', '', '```js', "const res = await fetch('/api/v1/courses');", 'if (!res.ok) throw new Error(`HTTP ${res.status}`);', 'const data = await res.json();', '```')),
        ],
      },
    ],
    exercises: [
      exercise('modern-syntax', 'Summarize Active Users', 'javascript',
        'Write `activeNames(users)` that returns the names of users whose `active` is `true`, sorted alphabetically.',
        md('function activeNames(users) {', '  // filter, map, sort', '}'),
        md('function activeNames(users) {', '  return users', '    .filter((user) => user.active)', '    .map((user) => user.name)', '    .sort((a, b) => a.localeCompare(b));', '}'),
        [
          { type: 'js_return', call: "activeNames([{ name: 'Sara', active: true }, { name: 'Abel', active: true }, { name: 'Kal', active: false }])", expect: ['Abel', 'Sara'], label: 'Filters and sorts' },
          { type: 'js_return', call: 'activeNames([])', expect: [], label: 'Handles an empty list' },
        ],
        ['Chain filter, map and sort.', 'localeCompare sorts strings.']),
      exercise('fetch-api', 'Build a Query String', 'javascript',
        'Write `buildQuery(params)` that returns `key=value` pairs joined with `&`. URL-encode values and skip `undefined` ones.',
        md('function buildQuery(params) {', '  // your code', '}'),
        md('function buildQuery(params) {', '  return Object.entries(params)', '    .filter(([, value]) => value !== undefined)', '    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)', "    .join('&');", '}'),
        [
          { type: 'js_return', call: "buildQuery({ page: 2, level: 'beginner' })", expect: 'page=2&level=beginner', label: 'Joins pairs' },
          { type: 'js_return', call: "buildQuery({ q: 'dom events', tag: undefined })", expect: 'q=dom%20events', label: 'Encodes and skips undefined' },
        ],
        ['Object.entries gives [key, value] pairs.', 'Use encodeURIComponent.']),
    ],
    quiz: {
      title: 'JavaScript and DOM Checkpoint',
      description: 'Core language, DOM and HTTP concepts.',
      time_limit_minutes: 10, pass_percentage: 70, max_attempts: 3,
      questions: [
        question('What does Array.prototype.map return?', 1, ['A new array of the same length', 'The original array, mutated', 'A single accumulated value'], 'map transforms each item into a new array.'),
        question('Why use event delegation?', 0, ['One parent listener also covers children added later', 'It stops all events from bubbling', 'It makes network requests faster'], 'Events bubble up to the parent.'),
        question('When does fetch reject its promise?', 2, ['On network-level failures', 'On any 404 response', 'On any 500 response'], 'HTTP error statuses still resolve, so check res.ok.'),
        question('Which property safely inserts untrusted text?', 1, ['textContent', 'innerHTML', 'outerHTML'], 'textContent never parses the string as HTML.'),
      ],
    },
  },
  {
    category: 'ai',
    slug: 'adults-ai-prompt-systems',
    title: 'AI Engineering & Prompt Systems Foundations',
    short_description: 'How language models work, and how to build reliable prompts around them.',
    description: 'Understand tokens and model behavior, write clear prompts, turn them into reusable templates and estimate what they cost.',
    difficulty: 'beginner',
    audience: 'adults',
    story_theme: null,
    estimated_duration_minutes: 130,
    objectives: [
      'Explain how large language models generate text',
      'Write prompts with clear task, context and output format',
      'Template prompts and estimate token cost',
    ],
    modules: [
      {
        title: 'How Language Models Work',
        description: 'Mental models before techniques.',
        lessons: [
          lesson('llm-intro', 'Introduction to Large Language Models', VIDEO.llmIntro, 60,
            md('# Large Language Models', '', 'A model predicts the next **token** from the tokens before it. It can produce fluent but wrong answers, so verify important output.')),
          lesson('prompt-basics', 'Prompt Engineering Basics', VIDEO.promptPractical, 20,
            md('# Prompt Basics', '', 'State the task, give context, show the output format you want, then test against several inputs.')),
        ],
      },
      {
        title: 'Building Prompt Systems',
        description: 'Reusable templates, evaluation and cost.',
        lessons: [
          lesson('prompt-templates', 'Reusable Prompt Templates', VIDEO.promptFcc, 30,
            md('# Prompt Templates', '', 'Separate fixed instructions from per-request variables.', '', '```text', 'You are a {role}. Explain {topic} to a beginner.', '```')),
          lesson('tokens-and-cost', 'Techniques, Tokens and Cost', VIDEO.promptDair, 20,
            md('# Tokens and Cost', '', 'A rough planning rule for English is about **4 characters per token**. Use the provider tokenizer for billing-grade numbers.', '', '`cost = tokens / 1,000,000 * pricePerMillion`')),
        ],
      },
    ],
    exercises: [
      exercise('prompt-templates', 'Prompt Template Formatter', 'javascript',
        'Write `formatPrompt(template, values)` that replaces each `{key}` with `values.key`. Leave unknown placeholders unchanged.',
        md('function formatPrompt(template, values) {', '  // your code', '}'),
        String.raw`function formatPrompt(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : match
  );
}`,
        [
          { type: 'js_return', call: "formatPrompt('You are a {role}. Explain {topic}.', { role: 'tutor', topic: 'SQL' })", expect: 'You are a tutor. Explain SQL.', label: 'Fills two variables' },
          { type: 'js_return', call: "formatPrompt('Hi {name}', {})", expect: 'Hi {name}', label: 'Keeps unknown placeholders' },
        ],
        ['replace accepts a function as its second argument.', 'A global regex can capture the key name.']),
      exercise('tokens-and-cost', 'Token and Cost Estimator', 'javascript',
        'Write `estimateCost(text, pricePerMillion)` returning `{ tokens, cost }` (in that key order). Tokens are `Math.ceil(text.length / 4)`. Round cost to 6 decimals.',
        md('function estimateCost(text, pricePerMillion) {', '  // your code', '}'),
        md('function estimateCost(text, pricePerMillion) {', '  const tokens = Math.ceil(text.length / 4);', '  const cost = Number(((tokens / 1_000_000) * pricePerMillion).toFixed(6));', '  return { tokens, cost };', '}'),
        [
          { type: 'js_return', call: "estimateCost('a'.repeat(4000), 2)", expect: { tokens: 1000, cost: 0.002 }, label: 'Estimates a long input' },
          { type: 'js_return', call: "estimateCost('hello', 4)", expect: { tokens: 2, cost: 0.000008 }, label: 'Rounds tokens up' },
          { type: 'js_return', call: "estimateCost('', 4)", expect: { tokens: 0, cost: 0 }, label: 'Handles empty text' },
        ],
        ['Divide the length by 4 and round up.', 'Number(x.toFixed(6)) rounds and stays numeric.']),
    ],
    quiz: {
      title: 'Prompt Systems Checkpoint',
      description: 'Models, prompts, tokens and safety.',
      time_limit_minutes: 10, pass_percentage: 70, max_attempts: 3,
      questions: [
        question('What does a language model predict at each step?', 0, ['The next token', 'The next database row', 'The whole document at once'], 'Text is generated one token at a time.'),
        question('Which prompt is most likely to give a usable result?', 2, ['One with the task, context and output format', 'A single vague word', 'One with contradicting instructions'], 'Specific instructions reduce guesswork.'),
        question('What is few-shot prompting?', 1, ['Including a few example inputs and outputs', 'Retraining the model from scratch', 'Sending the same prompt repeatedly'], 'Examples demonstrate the pattern you want.'),
        question('How should important factual output be treated?', 1, ['Verify it against a trusted source', 'Accept it if it sounds confident', 'Accept it if it is long'], 'Models can state false things fluently.'),
      ],
    },
  },
];
async function upsert(conn, table, keys, values) {
  const where = Object.keys(keys).map((column) => `${column} = ?`).join(' AND ');
  const [found] = await conn.query(
    `SELECT id FROM ${table} WHERE ${where} ORDER BY id LIMIT 1 FOR UPDATE`,
    Object.values(keys),
  );

  if (found.length) {
    const assignments = Object.keys(values).map((column) => `${column} = ?`).join(', ');
    await conn.query(`UPDATE ${table} SET ${assignments} WHERE id = ?`, [...Object.values(values), found[0].id]);
    return found[0].id;
  }

  const row = { ...keys, ...values };
  const columns = Object.keys(row);
  const [result] = await conn.query(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    Object.values(row),
  );
  return result.insertId;
}

async function findInstructorId(conn) {
  const [byEmail] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', ['instructor@elearning.test']);
  if (byEmail.length) return byEmail[0].id;

  const [byRole] = await conn.query(
    "SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE LOWER(r.name) IN ('instructor', 'admin') ORDER BY (LOWER(r.name) = 'instructor') DESC, u.id LIMIT 1",
  );
  if (!byRole.length) throw new Error('No instructor or admin user found. Run npm run seed first.');
  return byRole[0].id;
}

async function upsertCategory(conn, { name, slug, description }) {
  await conn.query(
    'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
    [name, slug, description],
  );
  const [rows] = await conn.query('SELECT id FROM categories WHERE slug = ? LIMIT 1', [slug]);
  return rows[0].id;
}

async function seedQuiz(conn, courseId, moduleId, quiz) {
  const { questions, title, ...settings } = quiz;
  const quizId = await upsert(conn, 'quizzes', { course_id: courseId, title }, {
    ...settings,
    module_id: moduleId,
    is_required: 1,
    shuffle_questions: 1,
    status: 'published',
  });

  for (const [index, { options, ...item }] of questions.entries()) {
    const questionId = await upsert(conn, 'questions', { quiz_id: quizId, position: index + 1 }, {
      ...item,
      question_type: 'multiple_choice',
      points: 1,
    });

    for (const [optionIndex, option] of options.entries()) {
      await upsert(conn, 'question_options', { question_id: questionId, position: optionIndex + 1 }, option);
    }
  }
}

async function seedCourse(conn, instructorId, categoryId, course) {
  const { category, slug, objectives, modules, exercises, quiz, ...fields } = course;
  const values = { ...fields, category_id: categoryId, pass_percentage: 70, status: 'published', is_featured: 1 };

  const [existing] = await conn.query('SELECT instructor_id FROM courses WHERE slug = ? LIMIT 1', [slug]);
  const courseId = await upsert(conn, 'courses', { slug }, {
    ...values,
    instructor_id: existing.length ? existing[0].instructor_id : instructorId,
  });
  await conn.query('UPDATE courses SET published_at = COALESCE(published_at, NOW()) WHERE id = ?', [courseId]);

  for (const [index, objective] of objectives.entries()) {
    await upsert(conn, 'course_objectives', { course_id: courseId, position: index + 1 }, { objective });
  }

  const lessonIds = new Map();
  let lastModuleId = null;

  for (const [moduleIndex, { lessons, title, description }] of modules.entries()) {
    lastModuleId = await upsert(conn, 'course_modules', { course_id: courseId, title }, {
      description,
      position: moduleIndex + 1,
    });

    for (const [lessonIndex, { slug: lessonSlug, ...data }] of lessons.entries()) {
      const lessonId = await upsert(conn, 'lessons', { module_id: lastModuleId, slug: lessonSlug }, {
        ...data,
        position: lessonIndex + 1,
        is_preview: moduleIndex === 0 && lessonIndex === 0 ? 1 : 0,
        status: 'published',
      });
      lessonIds.set(lessonSlug, lessonId);
    }
  }

  for (const [index, { lessonSlug, title, check_config, ...data }] of exercises.entries()) {
    const lessonId = lessonIds.get(lessonSlug);
    if (!lessonId) throw new Error(`Exercise "${title}" points to unknown lesson "${lessonSlug}"`);

    await upsert(conn, 'exercises', { course_id: courseId, title }, {
      ...data,
      lesson_id: lessonId,
      check_config: JSON.stringify(check_config),
      points: 10,
      position: index + 1,
      is_required: 1,
      status: 'published',
    });
  }

  await seedQuiz(conn, courseId, lastModuleId, quiz);
}

async function main() {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const instructorId = await findInstructorId(conn);

    for (const course of COURSES) {
      const categoryId = await upsertCategory(conn, CATEGORIES[course.category]);
      await seedCourse(conn, instructorId, categoryId, course);
      console.log(`  ✓ ${course.slug}`);
    }

    await conn.commit();
    console.log(`Seeded ${COURSES.length} tracks successfully.`);
  } catch (error) {
    if (conn) await conn.rollback();
    console.error('Track seeding failed, no changes were saved:', error.message);
    process.exitCode = 1;
  } finally {
    conn?.release();
    await pool.end();
  }
}

await main();

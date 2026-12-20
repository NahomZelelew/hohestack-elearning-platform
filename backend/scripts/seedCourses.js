import { pool } from '../src/config/db.js';

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// parents must come before their children
const categories = [
  { name: 'Web Development', slug: 'web-development', icon: 'globe', description: 'Building pages and apps for the browser.' },
  { name: 'Databases', slug: 'databases', icon: 'database', description: 'Storing and querying data.' },
  { name: 'HTML & CSS', slug: 'html-css', parent: 'web-development', icon: 'layout', description: 'Page structure and styling.' },
  { name: 'JavaScript', slug: 'javascript', parent: 'web-development', icon: 'code', description: 'Programming for the browser.' },
  { name: 'SQL', slug: 'sql', parent: 'databases', icon: 'table', description: 'Querying relational databases.' },
];

const courses = [
  {
    title: 'HTML Fundamentals',
    slug: 'html-fundamentals',
    category: 'html-css',
    difficulty: 'beginner',
    featured: true,
    status: 'published',
    short: 'Page structure, text, links, images and forms, written by hand without a framework.',
    description:
      'This course covers the HTML you need before touching CSS or JavaScript: the document skeleton, text elements, links, images and forms. Every lesson has a short example you can paste into an index.html file and open in the browser.',
    objectives: [
      'Write a valid HTML document from scratch',
      'Use headings, paragraphs and inline text elements correctly',
      'Add links and images with useful alt text',
      'Build a basic form with labelled inputs',
    ],
    modules: [
      {
        title: 'Page Structure',
        description: 'The skeleton of a page and the basic text elements.',
        lessons: [
          {
            title: 'What HTML Is and How a Page Is Built',
            minutes: 8,
            preview: true,
            content: `HTML (HyperText Markup Language) describes the structure of a web page. The browser reads the file and builds the page from elements such as headings, paragraphs and links.

An element is usually an opening tag, some content and a closing tag:

~~~html
<p>This is a paragraph.</p>
~~~

Every page starts from the same skeleton:

~~~html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My first page</title>
</head>
<body>
  <h1>Hello</h1>
  <p>This text is inside a paragraph.</p>
</body>
</html>
~~~

- The doctype tells the browser to use standards mode.
- The head holds information about the page (title, encoding) that is not shown in the page itself.
- The body holds everything the visitor sees.

Save the code as index.html and open it in your browser to try it.`,
          },
          {
            title: 'Headings, Paragraphs and Text Formatting',
            minutes: 10,
            content: `Headings go from h1 (most important) to h6. A page should have one h1, and the levels should not skip, for example an h2 followed directly by an h4.

~~~html
<h1>Intro to Networks</h1>
<h2>The OSI model</h2>
<p>The OSI model splits communication into <strong>seven layers</strong>.</p>
<p>Each layer talks only to the layers <em>directly above and below</em> it.</p>
~~~

Use strong for text that is important and em for text that is stressed. Do not pick tags only because of how they look; size and weight are CSS's job.

Two other useful elements:

~~~html
<hr>            <!-- a thematic break between sections -->
<p>Line one<br>Line two</p>   <!-- br is a line break inside a paragraph -->
~~~

Browsers collapse extra spaces and line breaks in the source, so five spaces in a row still display as one.`,
          },
        ],
      },
      {
        title: 'Links, Images and Forms',
        description: 'Connecting pages and collecting input.',
        lessons: [
          {
            title: 'Links and Images',
            minutes: 12,
            content: `A link uses the a element with an href attribute:

~~~html
<a href="https://developer.mozilla.org">MDN Web Docs</a>
<a href="about.html">About page (same folder)</a>
<a href="https://example.com" target="_blank" rel="noopener">Opens in a new tab</a>
~~~

When you use target="_blank", add rel="noopener" so the new page cannot access your page through window.opener.

Images use img, which has no closing tag:

~~~html
<img src="images/campus.jpg" alt="Main gate of the university campus" width="400">
~~~

The alt text is read by screen readers and shown if the image fails to load. Describe what the image shows; if it is purely decorative, use alt="".

Paths are relative to the HTML file. images/campus.jpg means a folder called images next to the page, and ../images/campus.jpg goes up one folder first.`,
          },
          {
            title: 'Forms and Inputs',
            minutes: 15,
            content: `A form collects input and sends it somewhere. Each field needs a name attribute, otherwise its value is not submitted.

~~~html
<form action="/register" method="post">
  <label for="email">Email</label>
  <input type="email" id="email" name="email" required>

  <label for="level">Level</label>
  <select id="level" name="level">
    <option value="beginner">Beginner</option>
    <option value="advanced">Advanced</option>
  </select>

  <label>
    <input type="checkbox" name="newsletter"> Send me course updates
  </label>

  <button type="submit">Create account</button>
</form>
~~~

- label with a matching for and id makes the label clickable and tells screen readers what the field is.
- type="email", type="number" and similar give you basic validation and the right mobile keyboard.
- required blocks submission until the field is filled.
- method="get" puts the values in the URL (fine for search), method="post" sends them in the request body (use it for anything private).`,
          },
        ],
      },
    ],
  },
  {
    title: 'CSS Layout Basics',
    slug: 'css-layout-basics',
    category: 'html-css',
    difficulty: 'beginner',
    featured: false,
    status: 'published',
    short: 'The box model, display types, Flexbox and Grid with small layouts you can rebuild.',
    description:
      'Layout is where most beginners get stuck in CSS. This course starts with how a single box is sized, then moves to Flexbox for rows and columns and Grid for full page layouts.',
    objectives: [
      'Explain how margin, border and padding affect element size',
      'Choose between block, inline and inline-block',
      'Build a navigation bar with Flexbox',
      'Create a responsive card grid with CSS Grid',
    ],
    modules: [
      {
        title: 'The Box Model',
        description: 'How every element is sized and spaced.',
        lessons: [
          {
            title: 'Margin, Border and Padding',
            minutes: 10,
            preview: true,
            content: `Every element is a box made of four layers, from inside out: content, padding, border and margin.

~~~css
.card {
  width: 300px;
  padding: 20px;
  border: 2px solid #ccc;
  margin: 16px auto;
}
~~~

By default, width only sets the content width. This card is actually 300 + 20 + 20 + 2 + 2 = 344px wide, which surprises most people the first time. Switch to border-box so width includes padding and border:

~~~css
*, *::before, *::after {
  box-sizing: border-box;
}
~~~

With that reset the card above is exactly 300px wide. Most projects put this at the top of their stylesheet.

Shorthand values go clockwise from the top: padding: 10px 20px 30px 40px means top, right, bottom, left. With two values, padding: 10px 20px means top/bottom then left/right.`,
          },
          {
            title: 'Display Types',
            minutes: 10,
            content: `The display property decides how an element takes part in the flow of the page.

- block: starts on a new line and takes the full available width (div, p, h1).
- inline: sits inside a line of text; width and height are ignored (span, a, strong).
- inline-block: sits inline but accepts width, height and vertical margins.
- none: the element is removed from the layout entirely.

~~~css
.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  background: #e8f0fe;
}
~~~

If you set width or margin-top on a span and nothing happens, it is because span is inline. Changing it to inline-block or block fixes it.

visibility: hidden is different from display: none. The first hides the element but keeps its space; the second removes the space too.`,
          },
        ],
      },
      {
        title: 'Flexbox and Grid',
        description: 'One-dimensional and two-dimensional layouts.',
        lessons: [
          {
            title: 'Flexbox in Practice',
            minutes: 14,
            content: `Flexbox lays children out in a row or a column. Put display: flex on the parent, not on the children.

~~~html
<nav class="navbar">
  <a class="logo" href="/">Learnly</a>
  <ul class="links">
    <li><a href="/courses">Courses</a></li>
    <li><a href="/login">Log in</a></li>
  </ul>
</nav>
~~~

~~~css
.navbar {
  display: flex;
  justify-content: space-between; /* main axis (horizontal by default) */
  align-items: center;            /* cross axis (vertical) */
  padding: 12px 24px;
}

.links {
  display: flex;
  gap: 16px;
  list-style: none;
  margin: 0;
  padding: 0;
}
~~~

justify-content works along the main axis and align-items along the cross axis. If you change flex-direction to column, the two swap.

Other properties worth knowing: flex-wrap: wrap lets items move to the next line instead of shrinking, and flex: 1 on a child makes it take the remaining space.`,
          },
          {
            title: 'CSS Grid for Page Layouts',
            minutes: 14,
            content: `Grid handles rows and columns together. A responsive card list needs only a few lines:

~~~css
.course-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}
~~~

This reads as: make as many columns as fit, each at least 240px wide, and share the leftover space equally. No media queries are needed for the card count to change with screen width.

For a full page layout, name the areas:

~~~css
.page {
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  min-height: 100vh;
}

.page > header { grid-area: header; }
.page > aside  { grid-area: sidebar; }
.page > main   { grid-area: main; }
.page > footer { grid-area: footer; }
~~~

Rule of thumb: use Flexbox when you are arranging items in one direction (a toolbar, a row of buttons) and Grid when rows and columns both matter.`,
          },
        ],
      },
    ],
  },
  {
    title: 'JavaScript Basics',
    slug: 'javascript-basics',
    category: 'javascript',
    difficulty: 'beginner',
    featured: true,
    status: 'published',
    short: 'Variables, functions and DOM scripting, ending with a small to-do list built in the browser.',
    description:
      'A first JavaScript course that sticks to the language features you use every day, then applies them to a real page. By the end you will have a to-do list that adds and removes items without reloading.',
    objectives: [
      'Declare variables with let and const and know the basic data types',
      'Write functions and understand block scope',
      'Select and modify DOM elements',
      'Respond to user events such as clicks and form submits',
    ],
    modules: [
      {
        title: 'Core Language',
        description: 'Values, variables and functions.',
        lessons: [
          {
            title: 'Variables and Data Types',
            minutes: 12,
            preview: true,
            content: `Use const by default and let only when the variable will be reassigned. Avoid var in new code.

~~~javascript
const courseName = 'Intro to JavaScript'; // string
let completedLessons = 3;                 // number
const isPublished = true;                 // boolean
let certificateUrl = null;                // intentionally empty
let score;                                // undefined (declared, no value yet)

completedLessons = completedLessons + 1;
console.log(typeof courseName);           // "string"
~~~

const does not make objects immutable, it only stops you from reassigning the variable:

~~~javascript
const student = { name: 'Abel' };
student.name = 'Abel T.';   // allowed
// student = {};            // TypeError
~~~

Always compare with === instead of ==. The loose version converts types first, which gives results like 0 == '' being true and null == undefined being true.

~~~javascript
console.log(5 === '5'); // false
console.log(5 == '5');  // true
~~~`,
          },
          {
            title: 'Functions and Scope',
            minutes: 14,
            content: `A function groups code you want to reuse. There are two common ways to write one:

~~~javascript
function percentage(done, total) {
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}

const isPassing = (score, passMark = 70) => score >= passMark;

console.log(percentage(7, 10)); // 70
console.log(isPassing(65));     // false
~~~

Parameters can have default values, as passMark does above. A function without a return statement returns undefined.

Variables declared with let or const only exist inside the block where they are declared:

~~~javascript
function countPassed(scores) {
  let passed = 0;
  for (const s of scores) {
    const ok = s >= 70;   // only visible inside the loop body
    if (ok) passed++;
  }
  return passed;
}

console.log(countPassed([80, 55, 90])); // 2
~~~

Reading ok outside the loop would throw a ReferenceError. Keeping variables in the smallest scope that works makes bugs easier to find.`,
          },
        ],
      },
      {
        title: 'Working with the DOM',
        description: 'Changing the page from JavaScript.',
        lessons: [
          {
            title: 'Selecting and Changing Elements',
            minutes: 12,
            content: `The DOM is the browser's in-memory tree of your HTML. JavaScript can find elements in it and change them.

~~~html
<h1 id="title">Dashboard</h1>
<ul class="courses">
  <li>HTML</li>
  <li>CSS</li>
</ul>
~~~

~~~javascript
const title = document.querySelector('#title');
const items = document.querySelectorAll('.courses li');

title.textContent = 'My Courses';
items[0].classList.add('done');
items.forEach((li) => li.classList.toggle('visible'));
~~~

querySelector returns the first match (or null), and querySelectorAll returns a list of all matches.

Prefer textContent over innerHTML when inserting text. innerHTML parses the string as HTML, so putting user input into it can allow script injection.

Make sure the script runs after the elements exist, either by putting the script tag at the end of the body or by adding the defer attribute to it in the head.`,
          },
          {
            title: 'Handling Events and Building a To-Do List',
            minutes: 18,
            content: `Events let your code react to the user. You attach a listener to an element:

~~~html
<form id="todo-form">
  <input id="todo-input" type="text" placeholder="New task" required>
  <button type="submit">Add</button>
</form>
<ul id="todo-list"></ul>
~~~

~~~javascript
const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');

form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading

  const text = input.value.trim();
  if (!text) return;

  const li = document.createElement('li');
  li.textContent = text;

  const removeBtn = document.createElement('button');
  removeBtn.textContent = 'Delete';
  removeBtn.addEventListener('click', () => li.remove());

  li.append(removeBtn);
  list.append(li);
  input.value = '';
});
~~~

preventDefault matters on forms: without it the browser submits the form and reloads the page, wiping your list.

Exercise: make clicking the text toggle a "done" class that adds a line-through, using classList.toggle.`,
          },
        ],
      },
    ],
  },
  {
    title: 'Asynchronous JavaScript',
    slug: 'async-javascript',
    category: 'javascript',
    difficulty: 'intermediate',
    featured: false,
    status: 'published',
    short: 'Callbacks, promises, async/await and fetch, including how to handle failed requests properly.',
    description:
      'Most real JavaScript talks to a server, and that means dealing with code that finishes later. This course follows the progression from callbacks to promises to async/await and finishes with fetch and error handling.',
    objectives: [
      'Explain why asynchronous code exists and how callbacks nest',
      'Create and chain promises',
      'Use async/await with try/catch',
      'Fetch JSON from an API and handle HTTP errors',
    ],
    modules: [
      {
        title: 'Callbacks and Promises',
        description: 'The older and the middle way of handling async work.',
        lessons: [
          {
            title: 'Callbacks and Why They Get Messy',
            minutes: 10,
            preview: true,
            content: `JavaScript runs one thing at a time, so slow work (timers, network requests, file reads) is started and then finished later through a callback.

~~~javascript
console.log('start');

setTimeout(() => {
  console.log('timer done');
}, 1000);

console.log('end');
// start, end, timer done
~~~

The timer does not block the next line. The callback runs once the one second has passed and the current code is finished.

When each step depends on the previous one, callbacks nest:

~~~javascript
getUser(1, (err, user) => {
  if (err) return handleError(err);
  getCourses(user.id, (err, courses) => {
    if (err) return handleError(err);
    getProgress(courses[0].id, (err, progress) => {
      if (err) return handleError(err);
      console.log(progress);
    });
  });
});
~~~

Error handling is repeated at every level and the code drifts to the right. Promises were introduced to flatten this.`,
          },
          {
            title: 'Promises and Chaining',
            minutes: 14,
            content: `A promise represents a value that will exist later. It is pending, then either fulfilled with a value or rejected with an error.

~~~javascript
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

wait(500)
  .then(() => {
    console.log('half a second passed');
    return 42;
  })
  .then((value) => console.log(value)) // 42
  .catch((err) => console.error('something failed', err))
  .finally(() => console.log('always runs'));
~~~

Each then returns a new promise, so the steps stay in one flat chain and a single catch at the end handles an error from any of them.

To run independent promises at the same time use Promise.all:

~~~javascript
const [a, b] = await Promise.all([wait(300).then(() => 'a'), wait(300).then(() => 'b')]);
~~~

It resolves when all of them have, and rejects as soon as one rejects. That example uses await, which the next module covers.`,
          },
        ],
      },
      {
        title: 'async/await and fetch',
        description: 'Writing async code that reads top to bottom.',
        lessons: [
          {
            title: 'async/await',
            minutes: 12,
            content: `An async function always returns a promise, and inside it await pauses until a promise settles.

~~~javascript
async function loadDashboard(userId) {
  try {
    const user = await getUser(userId);
    const courses = await getCourses(user.id);
    return { user, courses };
  } catch (err) {
    console.error('Could not load dashboard:', err.message);
    throw err; // let the caller decide what to do
  }
}
~~~

This does the same as a then chain but reads like normal code, and try/catch works as you would expect.

Be careful with sequential awaits that do not depend on each other:

~~~javascript
// slow: the second request waits for the first
const courses = await getCourses();
const categories = await getCategories();

// faster: both start immediately
const [courses2, categories2] = await Promise.all([getCourses(), getCategories()]);
~~~

await only works inside an async function (or at the top level of an ES module).`,
          },
          {
            title: 'Fetching Data and Handling Errors',
            minutes: 15,
            content: `fetch sends an HTTP request and returns a promise for the response.

~~~javascript
async function getPost(id) {
  const response = await fetch('https://jsonplaceholder.typicode.com/posts/' + id);

  if (!response.ok) {
    throw new Error('Request failed with status ' + response.status);
  }

  return response.json();
}

getPost(1)
  .then((post) => console.log(post.title))
  .catch((err) => console.error(err.message));
~~~

The check on response.ok is important. fetch only rejects on network failures (offline, DNS error). A 404 or 500 response still resolves, so without the check your code would try to use an error page as data.

To send JSON to a server:

~~~javascript
const response = await fetch('/api/enrollments', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ courseId: 5 }),
});
~~~

Remember to set the Content-Type header, otherwise an Express server using express.json() will leave req.body empty.`,
          },
        ],
      },
    ],
  },
  {
    title: 'SQL Basics',
    slug: 'sql-basics',
    category: 'sql',
    difficulty: 'beginner',
    featured: true,
    status: 'published',
    short: 'Query a small school database: filtering, sorting, grouping, keys and joins.',
    description:
      'The examples use three small tables (students, courses and enrollments) so you can run every query yourself in MySQL or phpMyAdmin. The focus is on reading data correctly before worrying about design.',
    objectives: [
      'Retrieve and filter rows with SELECT and WHERE',
      'Summarise data with aggregate functions and GROUP BY',
      'Explain primary keys and foreign keys',
      'Combine tables with INNER JOIN and LEFT JOIN',
    ],
    modules: [
      {
        title: 'Querying a Single Table',
        description: 'Getting the rows you want.',
        lessons: [
          {
            title: 'SELECT, WHERE and ORDER BY',
            minutes: 12,
            preview: true,
            content: `Assume a students table with the columns id, name, department and gpa.

~~~sql
-- every column, every row
SELECT * FROM students;

-- only the columns you need
SELECT name, gpa FROM students;

-- filter rows
SELECT name, gpa
FROM students
WHERE department = 'ECE' AND gpa >= 3.0;

-- sort and limit
SELECT name, gpa
FROM students
ORDER BY gpa DESC, name ASC
LIMIT 5;
~~~

Useful operators in WHERE:

~~~sql
WHERE department IN ('ECE', 'CSE')
WHERE name LIKE 'A%'          -- starts with A
WHERE gpa BETWEEN 2.5 AND 3.5
WHERE department IS NULL      -- = NULL never matches, use IS NULL
~~~

Prefer naming columns over SELECT * in application code. It transfers less data and does not break when someone adds a column.`,
          },
          {
            title: 'Aggregates and GROUP BY',
            minutes: 14,
            content: `Aggregate functions collapse many rows into one value: COUNT, SUM, AVG, MIN and MAX.

~~~sql
SELECT COUNT(*) AS total_students, AVG(gpa) AS average_gpa
FROM students;
~~~

GROUP BY computes them once per group:

~~~sql
SELECT department, COUNT(*) AS students, ROUND(AVG(gpa), 2) AS avg_gpa
FROM students
GROUP BY department
ORDER BY students DESC;
~~~

Every column in the SELECT list must either be in the GROUP BY or be inside an aggregate function.

WHERE filters rows before grouping; HAVING filters the groups afterwards:

~~~sql
SELECT department, COUNT(*) AS students
FROM students
WHERE gpa >= 2.0
GROUP BY department
HAVING COUNT(*) >= 10;
~~~

Read it as: take students with gpa 2.0 or more, group them by department, and keep only departments that have at least ten of them.`,
          },
        ],
      },
      {
        title: 'Working with Multiple Tables',
        description: 'Keys and joins.',
        lessons: [
          {
            title: 'Primary and Foreign Keys',
            minutes: 12,
            content: `A primary key uniquely identifies each row. A foreign key is a column that points at the primary key of another table, which stops you from storing a reference to something that does not exist.

~~~sql
CREATE TABLE courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE enrollments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_student_course (student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
);
~~~

enrollments is a link table for a many-to-many relationship: a student can take many courses and a course has many students. The unique key prevents enrolling the same student in the same course twice.

ON DELETE CASCADE removes the enrollment rows automatically when the student or course is deleted. Use RESTRICT instead when deleting the parent should be blocked while children exist.

Both tables must use InnoDB for foreign keys to be enforced.`,
          },
          {
            title: 'INNER JOIN and LEFT JOIN',
            minutes: 15,
            content: `A join combines rows from two tables using a matching condition, usually primary key to foreign key.

~~~sql
SELECT s.name, c.title
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses c  ON c.id = e.course_id
ORDER BY s.name;
~~~

JOIN is short for INNER JOIN: only rows with a match on both sides are returned. A student with no enrollments does not appear.

To keep every row from the left table even without a match, use LEFT JOIN. The columns from the right side are NULL for those rows:

~~~sql
SELECT s.name, COUNT(e.id) AS courses_taken
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.id
GROUP BY s.id, s.name
ORDER BY courses_taken ASC;
~~~

This lists students who have not enrolled in anything with a count of 0. With an inner join they would be missing from the result entirely.

A common way to find rows with no match at all:

~~~sql
SELECT s.name
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.id
WHERE e.id IS NULL;
~~~`,
          },
        ],
      },
    ],
  },
  {
    // draft on purpose, used to check that unpublished courses stay out of the catalog
    title: 'React Hooks in Practice',
    slug: 'react-hooks-in-practice',
    category: 'javascript',
    difficulty: 'intermediate',
    featured: false,
    status: 'draft',
    short: 'useState, useEffect and custom hooks through small component examples.',
    description: 'Work in progress.',
    objectives: ['Use useState and useEffect correctly', 'Write a simple custom hook'],
    modules: [
      {
        title: 'Effects',
        description: null,
        lessons: [
          {
            title: 'useEffect and Cleanup',
            minutes: 10,
            content: `useEffect runs code after a component renders. Return a function to clean up when the component unmounts or the dependencies change.

~~~javascript
useEffect(() => {
  const id = setInterval(() => setSeconds((s) => s + 1), 1000);
  return () => clearInterval(id);
}, []);
~~~

The empty dependency array means the effect runs once after the first render.`,
          },
        ],
      },
    ],
  },
];

async function seed() {
  const conn = await pool.getConnection();
  try {
    const [[instructor]] = await conn.query(
      `SELECT u.id FROM users u
         JOIN roles r ON r.id = u.role_id
        WHERE r.name = 'Instructor'
        ORDER BY u.id LIMIT 1`
    );
    if (!instructor) throw new Error('No Instructor user found. Run the phase 2 seed first.');

    await conn.beginTransaction();

    const categoryIds = {};
    for (const c of categories) {
      // LAST_INSERT_ID(id) makes insertId return the existing id on a duplicate slug
      const [res] = await conn.query(
        `INSERT INTO categories (parent_id, name, slug, description, icon)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          parent_id = VALUES(parent_id), name = VALUES(name),
          description = VALUES(description), icon = VALUES(icon),
          id = LAST_INSERT_ID(id)`,
        [c.parent ? categoryIds[c.parent] : null, c.name, c.slug, c.description, c.icon]
      );
      categoryIds[c.slug] = res.insertId;
    }

    let lessonTotal = 0;
    for (const course of courses) {
      // cascades to modules, lessons, objectives and enrollments
      await conn.query('DELETE FROM courses WHERE slug = ?', [course.slug]);

      const published = course.status === 'published';
      const minutes = course.modules
        .flatMap((m) => m.lessons)
        .reduce((sum, l) => sum + l.minutes, 0);

      const [res] = await conn.query(
        `INSERT INTO courses
          (instructor_id, category_id, title, slug, short_description, description,
            difficulty, estimated_duration_minutes, pass_percentage, is_featured,
            status, published_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          instructor.id,
          categoryIds[course.category],
          course.title,
          course.slug,
          course.short,
          course.description,
          course.difficulty,
          minutes,
          70,
          course.featured ? 1 : 0,
          course.status,
          published ? new Date() : null,
        ]
      );
      const courseId = res.insertId;

      for (const [i, objective] of course.objectives.entries()) {
        await conn.query(
          'INSERT INTO course_objectives (course_id, objective, position) VALUES (?, ?, ?)',
          [courseId, objective, i + 1]
        );
      }

      for (const [i, mod] of course.modules.entries()) {
        const [modRes] = await conn.query(
          'INSERT INTO course_modules (course_id, title, description, position) VALUES (?, ?, ?, ?)',
          [courseId, mod.title, mod.description, i + 1]
        );

        for (const [j, lesson] of mod.lessons.entries()) {
          await conn.query(
            `INSERT INTO lessons
              (module_id, title, slug, content, position, estimated_minutes, is_preview, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              modRes.insertId,
              lesson.title,
              slugify(lesson.title),
              lesson.content,
              j + 1,
              lesson.minutes,
              lesson.preview ? 1 : 0,
              published ? 'published' : 'draft',
            ]
          );
          lessonTotal++;
        }
      }
    }

    await conn.commit();
    console.log(`Seeded ${categories.length} categories, ${courses.length} courses, ${lessonTotal} lessons`);
  } catch (err) {
    await conn.rollback();
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

seed();

// Seeds the 9 Full-Stack Web Engineering courses (adults, published).

import { upsertCourse } from './seedHelper.js';
import { pool } from '../src/config/db.js';

const fx = (s) => s.trim().replaceAll('~~~', '```').replaceAll('§', '`').replaceAll('⟦', '${');

const CATEGORY = {
  name: 'Full-Stack Web Engineering',
  slug: 'full-stack-web-engineering',
  description: 'Build complete web applications: front end, back end and databases.',
};

const t = (description, type, value) => ({ description, type, value });

const ex = (title, instructions, language, starter, solution, tests) => ({
  title,
  instructions_md: fx(instructions),
  starter_code: fx(starter),
  solution_code: fx(solution),
  language,
  test_cases: tests,
});

const q = (question_text, options, correct_index, explanation) => ({ question_text, options, correct_index, explanation });

const les = (slug, title, minutes, body, { free = false, exercises = [], quiz = null } = {}) => ({
  slug,
  title,
  duration_minutes: minutes,
  is_free_preview: free,
  content_md: fx(body),
  video_url: null,
  exercises,
  quiz,
});

const mod = (title, ...lessons) => ({ title, lessons });

const ytSection = (items) =>
  [
    '## Recommended Free YouTube Tutorial',
    ...items.map((i) => '- [' + i.title + '](' + i.url + ') — ' + i.by + '. ' + i.note),
  ].join('\n');

  const course = ({ slug, title, summary, description, difficulty, featured = false, youtube, modules }) => {
    const section = ytSection(youtube);
    const primaryVideo = youtube?.find((y) => /watch\?v=|youtu\.be\//.test(y.url))?.url ?? null;
    return {
      slug,
      title,
      summary,
      description,
      thumbnail_url: null, // CourseThumbnail.jsx renders the emblem from the slug
      audience: 'adults',
      difficulty,
      status: 'published',
      is_featured: featured,
      category: CATEGORY,
      modules: modules.map((m, mi) => ({
        title: m.title,
        sort_order: mi + 1,
        lessons: m.lessons.map((l, li) => ({
          ...l,
          video_url: l.video_url ?? (mi === 0 && li === 0 ? primaryVideo : null),
          sort_order: li + 1,
          content_md: l.content_md + '\n\n' + section,
        })),
      })),
    };
  };  

// 1.HTML

const html = course({
  slug: 'html',
  title: 'HTML',
  summary: 'Semantic HTML5, forms, accessibility and SEO structure: the foundation every web page stands on.',
  description:
    'Write HTML the way professionals do: semantic landmarks, accessible forms, validated inputs and search-friendly structure. By the end you can build a clean, accessible page skeleton from a blank file.',
  difficulty: 'beginner',
  featured: true,
  youtube: [
    {
      title: 'HTML Tutorial for Beginners: HTML Crash Course',
      url: 'https://www.youtube.com/watch?v=qz0aGYrrlhU',
      by: 'Programming with Mosh',
      note: 'A one-hour walkthrough that matches modules 1 and 2.',
    },
    {
      title: 'freeCodeCamp.org channel (search "HTML full course")',
      url: 'https://www.youtube.com/@freecodecamp',
      by: 'freeCodeCamp',
      note: 'Free multi-hour HTML and responsive web design courses.',
    },
  ],
  modules: [
    mod(
      'Document Structure and Semantics',
      les(
        'html-anatomy-of-a-page',
        'Anatomy of an HTML5 Page',
        12,
        String.raw`
Every web page is a tree of elements that the browser parses top to bottom. Get the skeleton right once and you reuse it on every page you build.

| Piece | Job |
|---|---|
| §<!DOCTYPE html>§ | Puts the browser in standards mode (no legacy quirks) |
| §<html lang="en">§ | Root element; §lang§ drives screen-reader pronunciation and translation |
| §<meta charset="utf-8">§ | Makes accents, Ethiopic script and emoji render correctly |
| §<meta name="viewport" ...>§ | Without it, phones render your page at desktop width |
| §<title>§ | Browser tab text, bookmarks and the main search-result headline |
| §<body>§ | Everything the visitor actually sees |

~~~html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>My first page</title>
  </head>
  <body>
    <h1>Hello, HoheStack</h1>
    <p>This is a paragraph with a <a href="https://developer.mozilla.org">link to MDN</a>.</p>
    <img src="photo.jpg" alt="A student coding at a desk" width="640" height="400" />
  </body>
</html>
~~~

**Common mistake:** forgetting the viewport meta tag, then wondering why the page looks tiny on a phone. Always include it.
`,
        { free: true }
      ),
      les(
        'html-semantic-landmarks',
        'Semantic Landmarks and Headings',
        14,
        String.raw`
A §<div>§ says nothing. A §<nav>§ tells browsers, search engines and screen readers "this is navigation". Semantic elements are free accessibility and SEO.

| Element | Use it for | Not for |
|---|---|---|
| §<header>§ | Intro content of the page or a section | Only the site logo |
| §<nav>§ | Major navigation link groups | Every list of links |
| §<main>§ | The unique content of the page (one per page) | Sidebars, footers |
| §<article>§ | Self-contained content (post, card) | Generic wrappers |
| §<section>§ | A themed group, usually with a heading | Styling hooks (use §div§) |
| §<aside>§ | Related but secondary content | Main content |
| §<footer>§ | Author, copyright, related links | Page scripts |

Headings form an outline: one §h1§ per page, then §h2§, §h3§ in order. Never skip levels just to get a smaller font; that is CSS's job.

~~~html
<body>
  <header>
    <h1>HoheStack Blog</h1>
    <nav aria-label="Main">
      <ul>
        <li><a href="/">Home</a></li>
        <li><a href="/courses">Courses</a></li>
      </ul>
    </nav>
  </header>
  <main>
    <article>
      <h2>Why semantics matter</h2>
      <p>Landmarks let screen-reader users jump straight to the content.</p>
    </article>
    <aside><h2>Related</h2></aside>
  </main>
  <footer><p>&copy; 2026 HoheStack</p></footer>
</body>
~~~
`,
        {
          exercises: [
            ex(
              'Build a semantic page skeleton',
              String.raw`Turn the generic §div§ soup into semantic HTML5. Your page must use §header§, §nav§, §main§, §article§ and §footer§, with exactly one §h1§.`,
              'html',
              String.raw`<div class="header">
  <div class="title">My Portfolio</div>
  <div class="menu"><a href="#projects">Projects</a> <a href="#contact">Contact</a></div>
</div>
<div class="content">
  <div class="post"><p>Welcome to my portfolio.</p></div>
</div>
<div class="footer">Made in Ethiopia</div>`,
              String.raw`<header>
  <h1>My Portfolio</h1>
  <nav aria-label="Main"><a href="#projects">Projects</a> <a href="#contact">Contact</a></nav>
</header>
<main>
  <article><p>Welcome to my portfolio.</p></article>
</main>
<footer>Made in Ethiopia</footer>`,
              [
                t('Uses <header>', 'contains', '<header'),
                t('Uses <nav>', 'contains', '<nav'),
                t('Uses <main>', 'contains', '<main'),
                t('Uses <article>', 'contains', '<article'),
                t('Uses <footer>', 'contains', '<footer'),
                t('Has an <h1>', 'regex', '<h1[\\s>]'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Forms and Input',
      les(
        'html-building-forms',
        'Building Accessible Forms',
        15,
        String.raw`
Forms are how users talk to your back end. Every control needs a visible, programmatically linked label; placeholder text is not a label.

| Element / attribute | Purpose |
|---|---|
| §<label for="id">§ | Links text to a control; clicking the label focuses it |
| §name§ | The key sent to the server (no name, no data) |
| §<fieldset>§ + §<legend>§ | Groups related controls (radio groups) |
| §<select>§ / §<textarea>§ | Choice list / multi-line text |
| §type="submit"§ | Default for buttons inside a form; use §type="button"§ for non-submitting buttons |

| Input type | Gives you |
|---|---|
| §email§ | Email validation and the @ keyboard on phones |
| §password§ | Masked text |
| §number§ | Numeric keypad, §min§/§max§/§step§ |
| §date§ | Native date picker |
| §checkbox§ / §radio§ | Multiple / single choice |

~~~html
<form action="/api/v1/auth/register" method="post">
  <label for="name">Full name</label>
  <input id="name" name="full_name" type="text" required />

  <label for="email">Email</label>
  <input id="email" name="email" type="email" required autocomplete="email" />

  <label for="pw">Password</label>
  <input id="pw" name="password" type="password" minlength="8" required autocomplete="new-password" />

  <fieldset>
    <legend>I am a</legend>
    <label><input type="radio" name="role" value="student" checked /> Student</label>
    <label><input type="radio" name="role" value="instructor" /> Instructor</label>
  </fieldset>

  <button type="submit">Create account</button>
</form>
~~~
`,
        {
          exercises: [
            ex(
              'Create a login form',
              String.raw`Build a login form with a labelled email field, a labelled password field and a submit button. Every §label§ must use §for§ matching the input §id§.`,
              'html',
              String.raw`<form action="/login" method="post">
  <!-- add your fields here -->
</form>`,
              String.raw`<form action="/login" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required />
  <label for="password">Password</label>
  <input id="password" name="password" type="password" required />
  <button type="submit">Log in</button>
</form>`,
              [
                t('Has a <label> with for=', 'regex', '<label[^>]+for='),
                t('Has an email input', 'regex', 'type=["\']email["\']'),
                t('Has a password input', 'regex', 'type=["\']password["\']'),
                t('Has a submit button', 'regex', '<button[^>]*type=["\']submit["\']|<input[^>]*type=["\']submit["\']'),
              ]
            ),
          ],
        }
      ),
      les(
        'html-form-validation-input-types',
        'Native Validation and Input Constraints',
        14,
        String.raw`
The browser can validate before a request is ever sent, with zero JavaScript. It improves the experience, but it is never security: your server must validate again (you will do that with Zod in the Express course).

| Attribute | Effect |
|---|---|
| §required§ | Field cannot be empty |
| §minlength§ / §maxlength§ | Text length bounds |
| §min§ / §max§ / §step§ | Numeric or date bounds |
| §pattern="regex"§ | Must match a regular expression |
| §title§ | Message hint shown with a failed pattern |
| §autocomplete§ | Lets password managers and phones fill correctly |
| §novalidate§ (on form) | Turns native validation off so you can take over |

~~~html
<form action="/signup" method="post">
  <label for="user">Username</label>
  <input id="user" name="username" required
          pattern="[a-z0-9_]{3,16}"
          title="3 to 16 lowercase letters, digits or underscores" />

  <label for="age">Age</label>
  <input id="age" name="age" type="number" min="13" max="120" />

  <label for="site">Website</label>
  <input id="site" name="site" type="url" placeholder="https://example.com" />

  <button type="submit">Join</button>
</form>
~~~

Style invalid fields with the §:user-invalid§ pseudo-class (or §:invalid§ in older browsers) so errors appear only after the user interacts.
`
      )
    ),
    mod(
      'Accessibility and SEO',
      les(
        'html-accessibility-essentials',
        'Accessibility Essentials',
        15,
        String.raw`
Accessibility means everyone can use your page: keyboard users, screen-reader users, people with low vision. Most of it is just correct HTML.

| Problem | Fix |
|---|---|
| Image has no description | §alt="..."§ that conveys purpose; §alt=""§ for decoration |
| Clickable §div§ | Use §<button>§ or §<a>§; they come with focus and keyboard support |
| Input without label | §<label for>§ or §aria-label§ as a last resort |
| Keyboard users must tab through 40 links | A "Skip to content" link as the first focusable element |
| Low contrast | Aim for 4.5:1 for body text |
| ARIA sprinkled everywhere | First rule of ARIA: do not use ARIA if a native element exists |

~~~html
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>...</header>
  <main id="main" tabindex="-1">
    <h1>Course catalog</h1>
    <button type="button" aria-expanded="false" aria-controls="filters">Filters</button>
    <div id="filters" hidden>...</div>
    <img src="html-badge.svg" alt="HTML5 shield logo" width="96" height="96" />
  </main>
</body>
~~~

Test it: unplug your mouse and complete the page with Tab, Shift+Tab, Enter and Space. If you get stuck, so will your users.
`
      ),
      les(
        'html-seo-structure-and-metadata',
        'SEO Structure and Metadata',
        13,
        String.raw`
Search engines and social platforms read your markup. A clear outline plus a few metadata tags decides how your page appears in results and when shared.

| Tag | Why it matters |
|---|---|
| §<title>§ | Primary ranking and click signal; keep under about 60 characters |
| §<meta name="description">§ | The snippet under your result; about 150 characters |
| §<link rel="canonical">§ | Tells engines which URL is the original |
| §<meta property="og:*">§ | Title, image and description for link previews |
| One §<h1>§ + ordered headings | Gives crawlers your topic outline |
| Descriptive link text | "Read the Express course" beats "click here" |
| §<script type="application/ld+json">§ | Structured data for rich results |

~~~html
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Learn HTML5 Free | HoheStack</title>
  <meta name="description" content="Hands-on HTML5 course: semantic markup, forms, accessibility and SEO." />
  <link rel="canonical" href="https://hohestack.com/courses/html" />
  <meta property="og:title" content="Learn HTML5 Free | HoheStack" />
  <meta property="og:image" content="https://hohestack.com/og/html.png" />
  <script type="application/ld+json">
    { "@context": "https://schema.org", "@type": "Course", "name": "HTML", "provider": { "@type": "Organization", "name": "HoheStack" } }
  </script>
</head>
~~~
`,
        {
          quiz: {
            title: 'HTML Fundamentals Check',
            passing_score: 70,
            questions: [
              q('Which element should appear only once per page and wrap its unique content?', ['<section>', '<main>', '<article>', '<aside>'], 1, '<main> marks the primary content landmark and should appear once (visible) per page.'),
              q('What does the viewport meta tag fix?', ['Character encoding', 'Tiny desktop-width rendering on phones', 'Slow image loading', 'Missing alt text'], 1, 'width=device-width tells mobile browsers to use the device width instead of a virtual desktop width.'),
              q('Which is the best way to link a label to its input?', ['Place them next to each other', 'label for="id" matching input id="id"', 'Use the placeholder attribute', 'Give both the same class'], 1, 'The for/id pairing creates a programmatic association that screen readers and click targets rely on.'),
              q('Native form validation (required, pattern) is enough to protect your server.', ['True', 'False, the server must validate again', 'True, if pattern is used', 'Only for email fields'], 1, 'Client-side checks are trivially bypassed; always validate on the server too.'),
            ],
          },
          exercises: [],
        }
      )
    ),
  ],
});


// 2.CSS
const css = course({
  slug: 'css',
  title: 'CSS',
  summary: 'Box model, Flexbox, CSS Grid, responsive layouts and custom properties for modern, maintainable styling.',
  description:
    'Learn how CSS really works: the box model and cascade, then Flexbox and Grid for layout, media and container-aware responsiveness, and custom properties for theming. You finish able to build a responsive, themeable page without a framework.',
  difficulty: 'beginner',
  youtube: [
    {
      title: 'CSS Crash Course For Absolute Beginners',
      url: 'https://www.youtube.com/watch?v=yfoY53QXEnI',
      by: 'Traversy Media',
      note: 'Fast, practical tour of selectors, the box model and layout basics.',
    },
    {
      title: 'The Net Ninja channel (CSS Flexbox and CSS Grid playlists)',
      url: 'https://www.youtube.com/@NetNinja',
      by: 'The Net Ninja',
      note: 'Short, focused playlists that pair well with modules 2 and 3.',
    },
  ],
  modules: [
    mod(
      'The Box Model and the Cascade',
      les(
        'css-box-model',
        'The Box Model',
        13,
        String.raw`
Every element is a rectangle made of four layers: content, padding, border and margin. Most "why is my layout 20px too wide?" bugs are box-model bugs.

| Layer | Property | Notes |
|---|---|---|
| Content | §width§, §height§ | The inner box |
| Padding | §padding§ | Space inside the border; takes the element's background |
| Border | §border§ | Drawn between padding and margin |
| Margin | §margin§ | Space outside; vertical margins can collapse |

Set §box-sizing: border-box§ globally so §width§ includes padding and border. It makes sizing predictable.

~~~css
*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 320px;            /* total width, thanks to border-box */
  padding: 1rem 1.25rem;   /* vertical | horizontal */
  border: 1px solid #d0d7de;
  border-radius: 12px;
  margin: 0 auto 1.5rem;   /* centers a fixed-width block */
}
~~~

Units: use §rem§ for type and spacing (scales with user settings), §%§ and §fr§ for fluid layout, §px§ for hairlines, and §ch§ for line length (§max-width: 65ch§).
`,
        { free: true }
      ),
      les(
        'css-specificity-and-cascade',
        'Selectors, Specificity and the Cascade',
        14,
        String.raw`
When two rules target the same element, the cascade decides: origin and importance first, then specificity, then source order (later wins).

| Selector | Specificity (id, class, element) |
|---|---|
| §p§ | 0,0,1 |
| §.card§ / §[type="email"]§ / §:hover§ | 0,1,0 |
| §#hero§ | 1,0,0 |
| §nav .link:hover§ | 0,2,1 |
| Inline §style=""§ | beats all of the above |
| §!important§ | last resort; makes future overrides painful |

Practical rules: style with classes, keep selectors short, avoid ids and §!important§, and let source order do the work. §:where()§ has zero specificity and is perfect for resets.

~~~css
:where(h1, h2, h3) { line-height: 1.2; }     /* specificity 0 */

.btn { background: #111; color: #fff; padding: .6rem 1rem; }
.btn:hover { background: #333; }              /* 0,2,0 */
.btn.btn-primary { background: #c6f432; color: #111; }   /* 0,2,0, later wins */

a:not(.btn):hover { text-decoration: underline; }
~~~
`
      )
    ),
    mod(
      'Layout with Flexbox and Grid',
      les(
        'css-flexbox-layout',
        'Flexbox: One-Dimensional Layout',
        15,
        String.raw`
Flexbox lays items along one axis. Use it for navbars, toolbars, card rows and centering.

| Property | On | Effect |
|---|---|---|
| §display: flex§ | container | Turns on flex layout |
| §flex-direction§ | container | §row§ (default) or §column§ sets the main axis |
| §justify-content§ | container | Aligns on the main axis (§space-between§, §center§) |
| §align-items§ | container | Aligns on the cross axis |
| §gap§ | container | Space between items (no margin hacks) |
| §flex-wrap§ | container | Let items wrap to a new line |
| §flex: 1§ | item | Grow to share free space |

~~~css
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: .75rem 1rem;
}
.navbar .search { flex: 1; max-width: 420px; }

.center-everything { display: grid; place-items: center; min-height: 100vh; }
~~~
`,
        {
          exercises: [
            ex(
              'Center a card with Flexbox',
              String.raw`Make §.stage§ a flex container that centers §.card§ both horizontally and vertically, with a §gap§ of at least §1rem§ and a minimum height of §100vh§.`,
              'css',
              String.raw`.stage {
  background: #0b0b0c;
}
.card {
  background: #fff;
  padding: 2rem;
  border-radius: 12px;
}`,
              String.raw`.stage {
  background: #0b0b0c;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  min-height: 100vh;
}
.card {
  background: #fff;
  padding: 2rem;
  border-radius: 12px;
}`,
              [
                t('Uses display: flex', 'regex', 'display:\\s*flex'),
                t('Centers on the main axis', 'regex', 'justify-content:\\s*center'),
                t('Centers on the cross axis', 'regex', 'align-items:\\s*center'),
                t('Sets a gap', 'regex', 'gap:\\s*[\\d.]+(rem|px|em)'),
                t('Has min-height: 100vh', 'regex', 'min-height:\\s*100(d)?vh'),
              ]
            ),
          ],
        }
      ),
      les(
        'css-grid-layout',
        'CSS Grid: Two-Dimensional Layout',
        16,
        String.raw`
Grid controls rows and columns at the same time. Reach for it for page layouts, galleries and dashboards.

| Property | Meaning |
|---|---|
| §grid-template-columns§ | Defines column tracks |
| §fr§ unit | A fraction of the free space |
| §repeat(3, 1fr)§ | Three equal columns |
| §repeat(auto-fit, minmax(240px, 1fr))§ | As many columns as fit, no media queries |
| §gap§ | Gutters between tracks |
| §grid-column: span 2§ | Make an item cover two columns |
| §grid-template-areas§ | Name regions and draw the layout in text |

~~~css
.catalog {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.25rem;
}
.catalog .featured { grid-column: span 2; }

.layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  min-height: 100vh;
}
.layout > header { grid-area: header; }
.layout > aside  { grid-area: sidebar; }
.layout > main   { grid-area: main; }
.layout > footer { grid-area: footer; }
~~~

Flexbox or Grid? Content decides the layout: Flexbox. Layout decides the content: Grid.
`,
        {
          exercises: [
            ex(
              'Responsive course gallery',
              String.raw`Make §.gallery§ a grid that automatically fits as many columns as possible, each at least §200px§ wide and sharing leftover space equally (§1fr§), with a §gap§.`,
              'css',
              String.raw`.gallery {
  /* your grid here */
}
.gallery .item {
  background: #eef2ff;
  padding: 1rem;
  border-radius: 8px;
}`,
              String.raw`.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}
.gallery .item {
  background: #eef2ff;
  padding: 1rem;
  border-radius: 8px;
}`,
              [
                t('Uses display: grid', 'regex', 'display:\\s*grid'),
                t('Uses repeat(auto-fit|auto-fill, minmax(200px, 1fr))', 'regex', 'repeat\\(\\s*auto-(fit|fill)\\s*,\\s*minmax\\(\\s*200px\\s*,\\s*1fr\\s*\\)\\s*\\)'),
                t('Sets a gap', 'regex', 'gap:\\s*[\\d.]+(rem|px|em)'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Responsive Design and Custom Properties',
      les(
        'css-responsive-layouts',
        'Responsive Layouts and Media Queries',
        14,
        String.raw`
Design mobile-first: write the small-screen layout as the default, then add complexity with §min-width§ queries.

| Tool | Use |
|---|---|
| §@media (min-width: 768px)§ | Change layout at a breakpoint |
| §@media (prefers-color-scheme: dark)§ | Respect the OS theme |
| §@media (prefers-reduced-motion: reduce)§ | Turn off non-essential animation |
| §clamp(min, preferred, max)§ | Fluid type and spacing without breakpoints |
| §max-width: 100%; height: auto§ | Images that never overflow |
| §@container (min-width: 400px)§ | Style a component by its container's size |

~~~css
.page { padding: 1rem; }
.cards { display: grid; gap: 1rem; }            /* 1 column on phones */

@media (min-width: 640px)  { .cards { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .cards { grid-template-columns: repeat(3, 1fr); } .page { padding: 2rem; } }

h1 { font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem); }
img { max-width: 100%; height: auto; display: block; }

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
~~~

Always test at 320px width: if anything scrolls sideways, find the element that is too wide.
`
      ),
      les(
        'css-custom-properties-theming',
        'Custom Properties and Theming',
        14,
        String.raw`
CSS variables (custom properties) live in the cascade, so they can change per component, per theme and at runtime, which Sass variables cannot.

| Syntax | Meaning |
|---|---|
| §--brand: #c6f432;§ | Declare (names start with two dashes) |
| §var(--brand)§ | Use it |
| §var(--brand, #000)§ | Use it with a fallback |
| §:root§ | Global scope |
| §[data-theme="dark"]§ | A scope you switch from JavaScript |

~~~css
:root {
  --bg: #ffffff;
  --fg: #0b0b0c;
  --accent: #5b7a00;
  --radius: 12px;
  --space: 1rem;
}
[data-theme="dark"] {
  --bg: #0b0b0c;
  --fg: #f4f4f5;
  --accent: #c6f432;
}

body { background: var(--bg); color: var(--fg); }
.btn { background: var(--accent); border-radius: var(--radius); padding: calc(var(--space) * .6) var(--space); }
~~~

~~~js
// Toggle the theme and remember it
const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
document.documentElement.dataset.theme = next;
localStorage.setItem('theme', next);
~~~
`,
        {
          exercises: [
            ex(
              'Theme tokens',
              String.raw`Declare §--bg§, §--fg§ and §--accent§ on §:root§, override them under §[data-theme="dark"]§, and use them with §var()§ on §body§ and §.btn§.`,
              'css',
              String.raw`body { background: #fff; color: #111; }
.btn { background: #5b7a00; color: #fff; }`,
              String.raw`:root { --bg: #fff; --fg: #111; --accent: #5b7a00; }
[data-theme="dark"] { --bg: #0b0b0c; --fg: #f4f4f5; --accent: #c6f432; }
body { background: var(--bg); color: var(--fg); }
.btn { background: var(--accent); color: var(--bg); }`,
              [
                t('Declares --bg', 'regex', '--bg\\s*:'),
                t('Declares --fg', 'regex', '--fg\\s*:'),
                t('Declares --accent', 'regex', '--accent\\s*:'),
                t('Has a dark theme override', 'regex', '\\[data-theme=["\']dark["\']\\]'),
                t('Uses var(--bg)', 'contains', 'var(--bg)'),
              ]
            ),
          ],
          quiz: {
            title: 'CSS Layout and Theming Check',
            passing_score: 70,
            questions: [
              q('What does box-sizing: border-box change?', ['Margins are included in width', 'Width includes padding and border', 'Borders disappear', 'Content overflows'], 1, 'With border-box, the declared width covers content, padding and border.'),
              q('Which selector has the highest specificity?', ['.card .title', '#title', 'div p', 'p:hover'], 1, 'An id selector (1,0,0) beats any combination of a few classes (0,x,y).'),
              q('Best tool for a grid that adds columns automatically as space allows?', ['flex-wrap with fixed widths', 'repeat(auto-fit, minmax(240px, 1fr))', 'float: left', 'position: absolute'], 1, 'auto-fit with minmax creates as many tracks as fit without media queries.'),
              q('Why prefer min-width media queries?', ['They are faster', 'They support mobile-first: base styles for small screens, enhancements for larger ones', 'Browsers require them', 'They avoid specificity'], 1, 'Mobile-first keeps the default CSS simple and layers complexity upward.'),
            ],
          },
        }
      )
    ),
  ],
});

 // 3 JAVASCRIPT                                                      
const javascript = course({
  slug: 'javascript',
  title: 'JavaScript',
  summary: 'Modern ES6+, DOM manipulation, closures, async/await and the Fetch API.',
  description:
    'Master the language that powers the web: modern syntax, array methods, the DOM, closures, promises and async/await, and talking to APIs with fetch. Every lesson ends in code you can run in the browser console or Node.',
  difficulty: 'beginner',
  featured: true,
  youtube: [
    {
      title: 'Learn JavaScript - Full Course for Beginners',
      url: 'https://www.youtube.com/watch?v=PkZNo7MFNFg',
      by: 'freeCodeCamp.org',
      note: 'A full beginner course covering the fundamentals used throughout this course.',
    },
    {
      title: 'Traversy Media channel (search "JavaScript Crash Course")',
      url: 'https://www.youtube.com/@TraversyMedia',
      by: 'Traversy Media',
      note: 'Short crash courses on the DOM, fetch and async JavaScript.',
    },
  ],
  modules: [
    mod(
      'Modern JavaScript Core',
      les(
        'js-es6-essentials',
        'ES6+ Essentials: let, const, Arrow Functions, Destructuring',
        14,
        String.raw`
ES6 (2015) and later releases changed how everyone writes JavaScript. Default to §const§, use §let§ when you must reassign, and forget §var§.

| Feature | Syntax | Why |
|---|---|---|
| Block scope | §const x = 1;§ §let y = 2;§ | No hoisting surprises |
| Arrow function | §(a, b) => a + b§ | Short, lexical §this§ |
| Template literal | §§Hi ⟦name}§§ | Interpolation and multi-line strings |
| Destructuring | §const { id, title } = course;§ | Pull values out in one line |
| Default params | §function f(n = 10)§ | No manual fallbacks |
| Spread / rest | §[...a, ...b]§ §{ ...obj }§ | Copy and merge without mutation |
| Optional chaining | §user?.profile?.name§ | Safe deep access |
| Nullish coalescing | §value ?? 'n/a'§ | Fallback only for null/undefined |

~~~js
const course = { id: 7, title: 'JavaScript', tags: ['web', 'es6'], author: { name: 'Hana' } };

const { title, tags: [firstTag], author: { name } } = course;
console.log(§⟦title} by ⟦name} (⟦firstTag})§);   // JavaScript by Hana (web)

const withViews = { ...course, views: 0 };            // copy, original untouched
const area = ({ w = 1, h = 1 } = {}) => w * h;
console.log(area({ w: 4, h: 3 }), area());            // 12 1

console.log(course.author?.email ?? 'no email');      // no email
~~~

**Gotcha:** §const§ stops reassignment, not mutation. A §const§ array can still §push§.
`,
        { free: true }
      ),
      les(
        'js-arrays-and-objects',
        'Arrays and Objects: map, filter, reduce',
        15,
        String.raw`
Most real-world JavaScript is "transform a list of objects". Learn these and loops become rare.

| Method | Returns | Mutates? | Example |
|---|---|---|---|
| §map§ | new array, same length | no | §ids.map(id => id * 2)§ |
| §filter§ | new array, subset | no | §list.filter(c => c.published)§ |
| §reduce§ | one value | no | §nums.reduce((s, n) => s + n, 0)§ |
| §find§ | first match or undefined | no | §list.find(c => c.slug === s)§ |
| §some§ / §every§ | boolean | no | §list.some(c => c.is_featured)§ |
| §sort§ | same array | **yes** | copy first: §[...a].sort()§ |
| §Object.entries§ | [key, value] pairs | no | §Object.entries(obj)§ |

~~~js
const lessons = [
  { slug: 'intro',  minutes: 8,  free: true },
  { slug: 'dom',    minutes: 15, free: false },
  { slug: 'async',  minutes: 20, free: false },
];

const total = lessons.reduce((sum, l) => sum + l.minutes, 0);        // 43
const freeSlugs = lessons.filter(l => l.free).map(l => l.slug);       // ['intro']
const bySlug = Object.fromEntries(lessons.map(l => [l.slug, l]));     // lookup table
const sorted = [...lessons].sort((a, b) => b.minutes - a.minutes);   // longest first

console.log(total, freeSlugs, bySlug.dom.minutes, sorted[0].slug);
~~~
`,
        {
          exercises: [
            ex(
              'Sum the lesson minutes',
              String.raw`Write a function §totalMinutes(lessons)§ that returns the sum of every lesson's §minutes§ using §reduce§. An empty array must return §0§.`,
              'javascript',
              String.raw`function totalMinutes(lessons) {
  // your code here
}`,
              String.raw`function totalMinutes(lessons) {
  return lessons.reduce((sum, l) => sum + l.minutes, 0);
}`,
              [
                t('Returns 43 for the sample lessons', 'eval', "totalMinutes([{minutes:8},{minutes:15},{minutes:20}]) === 43"),
                t('Returns 0 for an empty array', 'eval', 'totalMinutes([]) === 0'),
                t('Uses reduce', 'contains', 'reduce'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'The DOM and Closures',
      les(
        'js-dom-manipulation-and-events',
        'DOM Manipulation and Events',
        16,
        String.raw`
The DOM is the live tree the browser builds from your HTML. JavaScript reads it, changes it and reacts to user events.

| Task | API |
|---|---|
| Select one / many | §document.querySelector(sel)§ / §querySelectorAll(sel)§ |
| Change text safely | §el.textContent = value§ |
| Toggle classes | §el.classList.add / remove / toggle('active')§ |
| Create and insert | §document.createElement('li')§, §parent.append(child)§ |
| Listen | §el.addEventListener('click', handler)§ |
| One listener for many items | Event delegation: listen on the parent, check §e.target.closest()§ |

Prefer §textContent§ over §innerHTML§ for user-provided text; §innerHTML§ with untrusted input is an XSS hole.

~~~html
<input id="task" placeholder="New task" />
<button id="add">Add</button>
<ul id="list"></ul>

<script>
  const input = document.querySelector('#task');
  const list = document.querySelector('#list');

  document.querySelector('#add').addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    const li = document.createElement('li');
    li.textContent = text;
    list.append(li);
    input.value = '';
    input.focus();
  });

  // Delegation: one listener handles every present and future <li>
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) li.classList.toggle('done');
  });
</script>
~~~
`
      ),
      les(
        'js-closures-and-scope',
        'Scope and Closures',
        14,
        String.raw`
A closure is a function that remembers the variables from where it was created, even after that outer function has returned. It is how you get private state without classes.

| Concept | Meaning |
|---|---|
| Scope | Where a variable is visible: global, function, block |
| Lexical scoping | Scope is decided by where code is written, not where it is called |
| Closure | Function + the variables it captured |
| Common use | Counters, memoization, factories, event handlers, React hooks |

~~~js
function createCounter(start = 0) {
  let count = start;            // private: nothing outside can touch it
  return {
    increment: () => ++count,
    reset: () => { count = start; },
    value: () => count,
  };
}

const a = createCounter();
const b = createCounter(100);
a.increment(); a.increment();
console.log(a.value(), b.value());    // 2 100

// Classic loop trap: var shares one binding, let creates one per iteration
for (var i = 0; i < 3; i++) setTimeout(() => console.log('var', i), 0);   // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log('let', j), 0);   // 0 1 2
~~~
`,
        {
          exercises: [
            ex(
              'Build a private counter',
              String.raw`Write §makeCounter()§ returning an object with §increment()§ (adds 1 and returns the new value) and §value()§. The count must not be accessible as a property.`,
              'javascript',
              String.raw`function makeCounter() {
  // your code here
}`,
              String.raw`function makeCounter() {
  let count = 0;
  return {
    increment() { count += 1; return count; },
    value() { return count; },
  };
}`,
              [
                t('increment returns the new value', 'eval', '(() => { const c = makeCounter(); c.increment(); return c.increment() === 2; })()'),
                t('value reads the count', 'eval', '(() => { const c = makeCounter(); c.increment(); return c.value() === 1; })()'),
                t('count is private', 'eval', 'makeCounter().count === undefined'),
                t('counters are independent', 'eval', '(() => { const a = makeCounter(), b = makeCounter(); a.increment(); return b.value() === 0; })()'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Asynchronous JavaScript',
      les(
        'js-promises-and-async-await',
        'Promises and async/await',
        16,
        String.raw`
JavaScript is single-threaded; slow work (network, timers, disk) runs in the background and calls you back. Promises represent that future result; §async/await§ lets you write it like normal code.

| State | Meaning |
|---|---|
| pending | Work in progress |
| fulfilled | Finished with a value |
| rejected | Failed with an error |

| Tool | Use |
|---|---|
| §await p§ | Pause this async function until §p§ settles |
| §try / catch§ | Handle rejections from §await§ |
| §Promise.all([a, b])§ | Run in parallel; fails fast |
| §Promise.allSettled§ | Wait for all, never throws |
| §Promise.race§ | First one to settle wins |

~~~js
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function slowDouble(n) {
  await wait(200);
  if (typeof n !== 'number') throw new TypeError('n must be a number');
  return n * 2;
}

async function main() {
  try {
    // Sequential: ~400ms. Parallel: ~200ms.
    const [a, b] = await Promise.all([slowDouble(2), slowDouble(5)]);
    console.log(a, b);                    // 4 10
    await slowDouble('x');
  } catch (err) {
    console.error('Failed:', err.message);
  }
}
main();
~~~

**Mistake to avoid:** §await§ inside §forEach§ does not wait. Use §for...of§ or §Promise.all(items.map(...))§.
`
      ),
      les(
        'js-fetch-api',
        'The Fetch API',
        16,
        String.raw`
§fetch§ makes HTTP requests from the browser and Node 18+. It only rejects on network failure: a 404 or 500 still resolves, so check §res.ok§.

| Need | Code |
|---|---|
| GET JSON | §const data = await (await fetch(url)).json()§ |
| POST JSON | §fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) })§ |
| Auth header | §headers: { Authorization: 'Bearer ' + token }§ |
| Cancel / timeout | §AbortController§ |
| Query strings | §new URLSearchParams({ page: 2 })§ |

~~~js
async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('https://jsonplaceholder.typicode.com' + path, {
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      ...options,
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

(async () => {
  const todos = await request('/todos?_limit=3');
  console.log(todos.map((t) => t.title));

  const created = await request('/posts', {
    method: 'POST',
    body: JSON.stringify({ title: 'Hello', body: 'From HoheStack', userId: 1 }),
  });
  console.log('created id', created.id);
})().catch((e) => console.error(e.message));
~~~
`,
        {
          quiz: {
            title: 'JavaScript Core and Async Check',
            passing_score: 70,
            questions: [
              q('Which array method returns a new array of the same length?', ['filter', 'map', 'reduce', 'find'], 1, 'map transforms each element and returns an array of the same length.'),
              q('What does a closure give you?', ['Faster loops', 'A function that remembers variables from its creation scope', 'Automatic type checking', 'Global variables'], 1, 'Closures capture variables lexically, enabling private state.'),
              q('fetch() rejects its promise when the server answers 404.', ['True', 'False, you must check res.ok', 'True, in Node only', 'Only for POST'], 1, 'fetch only rejects on network errors; HTTP error statuses still resolve.'),
              q('How do you run two independent async calls in parallel?', ['await a; await b;', 'Promise.all([a(), b()])', 'forEach with await', 'setTimeout'], 1, 'Promise.all starts both immediately and waits for both.'),
            ],
          },
        }
      )
    ),
  ],
});


//  4.React.js
const reactJs = course({
  slug: 'react-js',
  title: 'React.js',
  summary: 'Components, props, useState, useEffect, custom hooks and client-side routing with React Router.',
  description:
    'Build real interfaces the React way: small components, one-way data flow, state and effects, reusable custom hooks and routing. You finish with the patterns used in every production React codebase.',
  difficulty: 'intermediate',
  featured: true,
  youtube: [
    {
      title: "React Course - Beginner's Tutorial for React JavaScript Library",
      url: 'https://www.youtube.com/watch?v=bMknfKXIFA8',
      by: 'freeCodeCamp.org',
      note: 'A long-form beginner course covering components, props, state and effects.',
    },
    {
      title: 'The Net Ninja channel (search "Modern React" playlist)',
      url: 'https://www.youtube.com/@NetNinja',
      by: 'The Net Ninja',
      note: 'Bite-sized lessons including hooks and React Router.',
    },
  ],
  modules: [
    mod(
      'Components and Props',
      les(
        'react-components-and-jsx',
        'Components and JSX',
        14,
        String.raw`
A React component is a function that returns UI. JSX looks like HTML but is JavaScript: attributes are camelCase (§className§, §onClick§) and every tag must close.

| JSX rule | Example |
|---|---|
| Embed JS in braces | §<h1>Hello, {name}</h1>§ |
| One root element | wrap siblings in §<>...</>§ |
| §class§ becomes §className§ | §<div className="card">§ |
| Inline style is an object | §style={{ color: 'red' }}§ |
| Components start with a capital | §<CourseCard />§ not §<courseCard />§ |

~~~jsx
function Badge({ label }) {
  return <span className="badge">{label}</span>;
}

export default function App() {
  const year = new Date().getFullYear();
  return (
    <>
      <h1>HoheStack</h1>
      <Badge label="React" />
      <p>© {year}</p>
    </>
  );
}
~~~

Start a project with §npm create vite@latest hohestack-ui -- --template react§, then §npm install§ and §npm run dev§.
`,
        { free: true }
      ),
      les(
        'react-props-and-lists',
        'Props, Children and Rendering Lists',
        15,
        String.raw`
Props are the inputs of a component. They flow one way (parent to child) and are read-only. Lists are rendered with §map§, and every item needs a stable §key§.

| Pattern | Code |
|---|---|
| Destructure props | §function Card({ title, level = 'beginner' })§ |
| Children | §function Panel({ children }) { return <div>{children}</div>; }§ |
| Conditional render | §{isFree && <Badge label="Free" />}§ |
| List with key | §items.map(i => <Row key={i.id} {...i} />)§ |
| Never use index as key | when the list can reorder or change |

~~~jsx
const courses = [
  { id: 1, title: 'HTML', level: 'beginner', free: true },
  { id: 2, title: 'React.js', level: 'intermediate', free: false },
];

function CourseCard({ title, level, free }) {
  return (
    <article className="card">
      <h3>{title}</h3>
      <p>{level}</p>
      {free && <strong>Free preview</strong>}
    </article>
  );
}

export default function Catalog() {
  return (
    <section>
      {courses.map((c) => (
        <CourseCard key={c.id} title={c.title} level={c.level} free={c.free} />
      ))}
    </section>
  );
}
~~~
`
      )
    ),
    mod(
      'State and Effects',
      les(
        'react-usestate',
        'State with useState',
        15,
        String.raw`
State is memory a component keeps between renders. Calling the setter schedules a re-render with the new value. Never mutate state directly; always set a new value.

| Rule | Why |
|---|---|
| §const [n, setN] = useState(0)§ | Initial value used on the first render only |
| Use the updater form §setN(p => p + 1)§ | When the new value depends on the old one |
| Replace objects and arrays, do not mutate | §setItems([...items, x])§ |
| Derive, do not duplicate | Compute §total§ from §items§ instead of storing both |
| Controlled inputs | §value§ + §onChange§ keep the input in React state |

~~~jsx
import { useState } from 'react';

export default function TodoList() {
  const [text, setText] = useState('');
  const [todos, setTodos] = useState([]);

  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), text, done: false }]);
    setText('');
  };
  const toggle = (id) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const remaining = todos.filter((t) => !t.done).length;   // derived, not stored

  return (
    <form onSubmit={add}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New todo" />
      <button type="submit">Add</button>
      <p>{remaining} left</p>
      <ul>
        {todos.map((t) => (
          <li key={t.id} onClick={() => toggle(t.id)} style={{ textDecoration: t.done ? 'line-through' : 'none' }}>
            {t.text}
          </li>
        ))}
      </ul>
    </form>
  );
}
~~~
`,
        {
          exercises: [
            ex(
              'Counter with useState',
              String.raw`Finish §Counter§: import §useState§, keep a §count§ starting at §0§, and make the buttons increment, decrement and reset it. Use the updater form for increment and decrement.`,
              'javascript',
              String.raw`export default function Counter() {
  return (
    <div>
      <p>Count: 0</p>
      <button>-</button>
      <button>Reset</button>
      <button>+</button>
    </div>
  );
}`,
              String.raw`import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount((c) => c - 1)}>-</button>
      <button onClick={() => setCount(0)}>Reset</button>
      <button onClick={() => setCount((c) => c + 1)}>+</button>
    </div>
  );
}`,
              [
                t('Imports useState', 'regex', 'import\\s*\\{[^}]*useState[^}]*\\}\\s*from\\s*["\']react["\']'),
                t('Initializes state to 0', 'regex', 'useState\\(\\s*0\\s*\\)'),
                t('Uses the updater form', 'regex', 'set\\w+\\(\\s*\\(?\\w+\\)?\\s*=>'),
                t('Wires onClick handlers', 'regex', 'onClick='),
              ]
            ),
          ],
        }
      ),
      les(
        'react-useeffect',
        'Side Effects with useEffect',
        16,
        String.raw`
Effects synchronize your component with something outside React: network requests, subscriptions, timers, document title. The dependency array controls when the effect re-runs.

| Dependency array | Runs |
|---|---|
| none | after every render (rarely what you want) |
| §[]§ | once after mount |
| §[a, b]§ | after mount and whenever §a§ or §b§ change |
| return a function | cleanup before the next run and on unmount |

~~~jsx
import { useEffect, useState } from 'react';

export default function CourseList() {
  const [courses, setCourses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetch('/api/v1/courses?search=' + encodeURIComponent(query), { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => { setCourses(data.items ?? data); setStatus('ready'); })
      .catch((err) => { if (err.name !== 'AbortError') setStatus('error'); });
    return () => controller.abort();   // cancels stale requests when query changes
  }, [query]);

  if (status === 'error') return <p>Could not load courses.</p>;
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" />
      {status === 'loading' ? <p>Loading...</p> : courses.map((c) => <p key={c.id}>{c.title}</p>)}
    </>
  );
}
~~~

If you can compute something during render, do not use an effect for it.
`
      )
    ),
    mod(
      'Custom Hooks and Routing',
      les(
        'react-custom-hooks',
        'Custom Hooks',
        14,
        String.raw`
A custom hook is a function whose name starts with §use§ and that calls other hooks. It extracts reusable stateful logic, not UI.

| Hook | Shares |
|---|---|
| §useFetch(url)§ | loading, error, data handling |
| §useLocalStorage(key, initial)§ | state persisted across reloads |
| §useDebounce(value, ms)§ | rate-limited search input |
| §useMediaQuery(query)§ | responsive logic in JS |

~~~jsx
import { useEffect, useState } from 'react';

export function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, error: null, loading: true });
    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => { if (error.name !== 'AbortError') setState({ data: null, error, loading: false }); });
    return () => controller.abort();
  }, [url]);
  return state;
}

export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}
~~~

Rules of hooks: call them at the top level (never in loops or conditions) and only from components or other hooks.
`
      ),
      les(
        'react-router-v6',
        'Routing with React Router v6',
        15,
        String.raw`
React Router maps URLs to components without full page reloads.

| API | Purpose |
|---|---|
| §<BrowserRouter>§ | Enables routing (wrap the app once) |
| §<Routes>§ / §<Route path element>§ | Declare the route table |
| §<Link to>§ / §<NavLink>§ | Client-side navigation (NavLink knows the active route) |
| §useParams()§ | Read §:slug§ from the URL |
| §useNavigate()§ | Redirect from code |
| §<Outlet />§ | Where a nested route renders in its layout |
| §path="*"§ | Catch-all 404 |

~~~jsx
import { BrowserRouter, Routes, Route, Link, NavLink, Outlet, useParams, Navigate } from 'react-router-dom';

function Layout() {
  return (
    <>
      <nav>
        <NavLink to="/">Home</NavLink> <NavLink to="/courses">Courses</NavLink>
      </nav>
      <Outlet />
    </>
  );
}
const Home = () => <h1>Welcome</h1>;
const Courses = () => <Link to="/courses/react-js">React.js</Link>;
const CourseDetail = () => {
  const { slug } = useParams();
  return <h1>Course: {slug}</h1>;
};

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:slug" element={<CourseDetail />} />
          <Route path="old-courses" element={<Navigate to="/courses" replace />} />
          <Route path="*" element={<h1>404</h1>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
~~~
`,
        {
          exercises: [
            ex(
              'Write a useDebounce hook',
              String.raw`Create a custom hook §useDebounce(value, delay)§ that returns the value only after it has stopped changing for §delay§ milliseconds. Use §useState§ and §useEffect§ and clean up the timer.`,
              'javascript',
              String.raw`import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 300) {
  // your code here
}`,
              String.raw`import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}`,
              [
                t('Uses useState', 'contains', 'useState('),
                t('Uses useEffect', 'contains', 'useEffect('),
                t('Schedules with setTimeout', 'contains', 'setTimeout'),
                t('Cleans up with clearTimeout', 'contains', 'clearTimeout'),
                t('Depends on value and delay', 'regex', '\\[\\s*value\\s*,\\s*delay\\s*\\]'),
              ]
            ),
          ],
          quiz: {
            title: 'React Fundamentals Check',
            passing_score: 70,
            questions: [
              q('Why does every item in a rendered list need a key?', ['Styling', 'React uses it to match items between renders', 'Keys make items clickable', 'Browsers require it'], 1, 'Stable keys let React reuse and reorder DOM nodes correctly.'),
              q('Which updates state correctly when the new value depends on the old one?', ['count = count + 1', 'setCount(count++)', 'setCount(c => c + 1)', 'useState(count + 1)'], 2, 'The updater form always receives the latest state value.'),
              q('What does an empty dependency array [] mean in useEffect?', ['Run on every render', 'Run once after the first render', 'Never run', 'Run only on unmount'], 1, 'With [], the effect runs after mount; its cleanup runs on unmount.'),
              q('Custom hook names must:', ['End with Hook', 'Start with use', 'Be default exports', 'Return JSX'], 1, 'The use prefix lets React and linters enforce the rules of hooks.'),
            ],
          },
        }
      )
    ),
  ],
});

// 5.node.js
const nodeJs = course({
  slug: 'node-js',
  title: 'Node.js',
  summary: 'The event loop, ES modules, the file system, environment config and streams.',
  description:
    'Understand how Node actually runs your code, then use it for real work: ES modules, reading and writing files, configuration with environment variables, streaming large data and a tiny HTTP server with graceful shutdown.',
  difficulty: 'intermediate',
  youtube: [
    {
      title: 'Node.js Tutorial for Beginners: Learn Node in 1 Hour',
      url: 'https://www.youtube.com/watch?v=TlB_eWDSMt4',
      by: 'Programming with Mosh',
      note: 'A compact introduction to modules, the event loop and the built-in HTTP module.',
    },
    {
      title: 'freeCodeCamp.org channel (search "Node.js full course")',
      url: 'https://www.youtube.com/@freecodecamp',
      by: 'freeCodeCamp',
      note: 'Multi-hour Node.js and Express courses.',
    },
  ],
  modules: [
    mod(
      'Runtime and Modules',
      les(
        'node-event-loop',
        'The Event Loop',
        15,
        String.raw`
Node runs your JavaScript on one thread. It stays fast because slow I/O (disk, network) is handed to the OS or a thread pool and your callback runs when the result is ready. Block the thread with heavy CPU work and everything waits.

| Queue / phase | Examples | Order |
|---|---|---|
| Synchronous code | your main script | first |
| §process.nextTick§ | tiny deferred callbacks | before promises |
| Microtasks | §Promise.then§, §await§ continuation | after the current operation |
| Timers | §setTimeout§, §setInterval§ | next loop iteration |
| I/O callbacks, §setImmediate§ | file and network results | later phases |

~~~js
console.log('1 sync');
setTimeout(() => console.log('4 timer'), 0);
Promise.resolve().then(() => console.log('3 promise'));
process.nextTick(() => console.log('2 nextTick'));
console.log('1b sync');
// 1 sync, 1b sync, 2 nextTick, 3 promise, 4 timer
~~~

~~~js
// Blocking vs non-blocking: the first line freezes the whole server for the duration
// const data = fs.readFileSync('big.csv');          // blocks
// const data = await fs.promises.readFile('big.csv'); // does not
~~~

Rule of thumb: never use the §Sync§ APIs inside a request handler. They are fine in start-up scripts such as seeds.
`,
        { free: true }
      ),
      les(
        'node-es-modules',
        'ES Modules and Project Setup',
        13,
        String.raw`
Modern Node uses ES modules. Set §"type": "module"§ in §package.json§ and use §import§/§export§ everywhere. Local imports must include the file extension.

| CommonJS (old) | ES modules (use this) |
|---|---|
| §const fs = require('fs')§ | §import fs from 'node:fs'§ |
| §module.exports = fn§ | §export default fn§ |
| §exports.helper = fn§ | §export const helper = fn§ |
| §__dirname§ | §fileURLToPath(new URL('.', import.meta.url))§ |
| top-level await: not allowed | allowed |

~~~json
{
  "name": "hohestack-api",
  "type": "module",
  "scripts": { "dev": "node --watch src/server.js", "start": "node src/server.js" }
}
~~~

~~~js
// src/utils/slugify.js
export const slugify = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// src/server.js
import { slugify } from './utils/slugify.js';     // note the .js extension
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
console.log(slugify('Express.js Basics!'), here);   // express-js-basics /abs/path/src
~~~

Prefix built-ins with §node:§ (§node:fs§, §node:path§) so they are never confused with npm packages.
`
      )
    ),
    mod(
      'Files and Configuration',
      les(
        'node-file-system',
        'Working with the File System',
        15,
        String.raw`
Use the promise-based API from §node:fs/promises§ with §node:path§ to build portable paths.

| Task | API |
|---|---|
| Read text | §await readFile(path, 'utf8')§ |
| Write / overwrite | §await writeFile(path, data)§ |
| Append | §await appendFile(path, line)§ |
| Create folders | §await mkdir(dir, { recursive: true })§ |
| List a folder | §await readdir(dir, { withFileTypes: true })§ |
| Info / exists | §await stat(path)§, §await access(path)§ |
| Delete | §await rm(path, { recursive: true, force: true })§ |

~~~js
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const dir = path.join(process.cwd(), 'data');
await mkdir(dir, { recursive: true });

const file = path.join(dir, 'courses.json');
await writeFile(file, JSON.stringify([{ slug: 'node-js', title: 'Node.js' }], null, 2));

const courses = JSON.parse(await readFile(file, 'utf8'));
courses.push({ slug: 'express-js', title: 'Express.js' });
await writeFile(file, JSON.stringify(courses, null, 2));

for (const entry of await readdir(dir, { withFileTypes: true })) {
  console.log(entry.isDirectory() ? 'dir ' : 'file', entry.name);
}
~~~

Always handle §ENOENT§: §try { ... } catch (e) { if (e.code !== 'ENOENT') throw e; }§.
`,
        {
          exercises: [
            ex(
              'Write and read JSON safely',
              String.raw`Write §saveJson(file, data)§ (pretty-printed with 2 spaces) and §loadJson(file, fallback)§ using §fs/promises§. §loadJson§ must return §fallback§ when the file does not exist (§ENOENT§) and rethrow any other error.`,
              'javascript',
              String.raw`import { readFile, writeFile } from 'node:fs/promises';

export async function saveJson(file, data) {
  // your code here
}

export async function loadJson(file, fallback) {
  // your code here
}`,
              String.raw`import { readFile, writeFile } from 'node:fs/promises';

export async function saveJson(file, data) {
  await writeFile(file, JSON.stringify(data, null, 2));
}

export async function loadJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}`,
              [
                t('Imports from node:fs/promises', 'regex', "from\\s*['\"](node:)?fs/promises['\"]"),
                t('Pretty-prints JSON with 2 spaces', 'regex', 'JSON\\.stringify\\([^)]*null\\s*,\\s*2'),
                t('Handles ENOENT', 'contains', 'ENOENT'),
                t('Rethrows other errors', 'regex', 'throw\\s+err'),
              ]
            ),
          ],
        }
      ),
      les(
        'node-environment-config',
        'Environment Configuration',
        13,
        String.raw`
Configuration that changes between machines (ports, database credentials, secrets) belongs in environment variables, never in source control.

| Piece | Detail |
|---|---|
| §process.env.NAME§ | Always a string or undefined |
| §.env§ file | Local development values; add to §.gitignore§ |
| §.env.example§ | Committed template with fake values |
| §node --env-file=.env src/server.js§ | Built in since Node 20.6, no package needed |
| §dotenv§ | Package alternative: §import 'dotenv/config'§ |
| Validate at start-up | Fail fast with a clear message |

~~~bash
# .env  (never commit)
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=hohestack
JWT_SECRET=change-me-to-a-long-random-string
~~~

~~~js
// src/config/env.js
const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
const missing = required.filter((key) => process.env[key] === undefined);
if (missing.length) {
  console.error('Missing environment variables: ' + missing.join(', '));
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  db: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME,
  },
  jwtSecret: process.env.JWT_SECRET,
  isProd: process.env.NODE_ENV === 'production',
};
~~~
`
      )
    ),
    mod(
      'Streams and HTTP',
      les(
        'node-streams',
        'Streams',
        15,
        String.raw`
A stream processes data in chunks, so memory stays flat whether the file is 1 KB or 10 GB.

| Type | Role | Example |
|---|---|---|
| Readable | source | §createReadStream('big.csv')§ |
| Writable | destination | §createWriteStream('out.txt')§ |
| Transform | modify in the middle | §createGzip()§ |
| Duplex | both directions | a TCP socket |

Use §pipeline§ from §node:stream/promises§: it forwards errors and cleans up every stream. Plain §.pipe()§ does not.

~~~js
import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { createGzip } from 'node:zlib';

const upperCase = new Transform({
  transform(chunk, _encoding, callback) {
    callback(null, chunk.toString().toUpperCase());
  },
});

await pipeline(
  createReadStream('notes.txt'),
  upperCase,
  createGzip(),
  createWriteStream('notes.txt.gz')
);
console.log('done');
~~~

HTTP responses are writable streams too: §createReadStream(file).pipe(res)§ serves a big download without loading it into memory.
`
      ),
      les(
        'node-http-server-graceful-shutdown',
        'A Tiny HTTP Server with Graceful Shutdown',
        15,
        String.raw`
Express is built on Node's §http§ module. Seeing the bare version removes the magic.

| Piece | Detail |
|---|---|
| §http.createServer((req, res) => ...)§ | Called once per request |
| §req.method§, §req.url§ | What was asked |
| §res.writeHead(status, headers)§ + §res.end(body)§ | The reply |
| §server.listen(port)§ | Start accepting connections |
| §SIGINT§ / §SIGTERM§ | Ctrl+C and container-stop signals |
| §server.close()§ | Stop accepting, finish in-flight requests |

~~~js
import http from 'node:http';

const port = Number(process.env.PORT ?? 5000);

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://' + req.headers.host);

  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, uptime: process.uptime() }));
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(port, () => console.log('Listening on http://localhost:' + port));

function shutdown(signal) {
  console.log(signal + ' received, closing server...');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();   // force-exit if it hangs
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
~~~

In your real API, also close the MySQL pool inside the shutdown handler: §await pool.end()§.
`,
        {
          exercises: [
            ex(
              'Health endpoint',
              String.raw`Create an HTTP server with §http.createServer§ that answers §GET /health§ with status §200§ and JSON §{"status":"ok"}§, and everything else with §404§. Set the §Content-Type§ header to §application/json§.`,
              'javascript',
              String.raw`import http from 'node:http';

const server = http.createServer((req, res) => {
  // your code here
});

server.listen(5000);`,
              String.raw`import http from 'node:http';

const server = http.createServer((req, res) => {
  const json = { 'Content-Type': 'application/json' };
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, json);
    return res.end(JSON.stringify({ status: 'ok' }));
  }
  res.writeHead(404, json);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(5000);`,
              [
                t('Uses http.createServer', 'contains', 'createServer'),
                t('Checks the /health route', 'contains', '/health'),
                t('Sends status 200 and 404', 'regex', '200[\\s\\S]*404|404[\\s\\S]*200'),
                t('Sets application/json', 'contains', 'application/json'),
                t('Serializes with JSON.stringify', 'contains', 'JSON.stringify'),
              ]
            ),
          ],
          quiz: {
            title: 'Node.js Runtime Check',
            passing_score: 70,
            questions: [
              q('Which runs first?', ['setTimeout(fn, 0)', 'Promise.then', 'process.nextTick', 'setImmediate'], 2, 'nextTick callbacks run before promise microtasks, which run before timers.'),
              q('Why prefer fs/promises over readFileSync in a request handler?', ['Shorter code', 'Sync calls block the single thread for every user', 'Sync is deprecated', 'Promises are faster at reading'], 1, 'Blocking the event loop stalls all concurrent requests.'),
              q('Why use stream pipeline() instead of .pipe()?', ['It is shorter', 'It propagates errors and cleans up all streams', 'It compresses data', 'It runs in a worker'], 1, 'pipeline handles errors and destroys streams to avoid leaks.'),
              q('Where should database passwords live?', ['In the repository', 'In environment variables (.env kept out of git)', 'In README', 'In client code'], 1, 'Secrets are injected via the environment and never committed.'),
            ],
          },
        }
      )
    ),
  ],
});

// 6. Express
const expressJs = course({
  slug: 'express-js',
  title: 'Express.js',
  summary: 'REST routing, middleware, Zod validation, JWT authentication and centralized error handling.',
  description:
    'Build a production-shaped REST API: resource routing, composable middleware, Zod request validation, JWT authentication with role-based authorization and a single error-handling path. The patterns match the HoheStack backend itself.',
  difficulty: 'intermediate',
  featured: true,
  youtube: [
    {
      title: 'Express JS Crash Course',
      url: 'https://www.youtube.com/watch?v=L72fhGm1tfE',
      by: 'Traversy Media',
      note: 'Routing, middleware and a small REST API from scratch.',
    },
    {
      title: 'The Net Ninja channel (search "Node.js Crash Course" and "JWT")',
      url: 'https://www.youtube.com/@NetNinja',
      by: 'The Net Ninja',
      note: 'Focused playlists on Express, authentication and APIs.',
    },
  ],
  modules: [
    mod(
      'Routing and Middleware',
      les(
        'express-rest-routing',
        'REST Routing',
        15,
        String.raw`
REST maps HTTP verbs onto operations on resources. Use nouns in URLs, verbs for the method, and meaningful status codes.

| Method + path | Action | Success status |
|---|---|---|
| §GET /courses§ | list | 200 |
| §GET /courses/:slug§ | read one | 200 (404 if missing) |
| §POST /courses§ | create | 201 |
| §PATCH /courses/:id§ | partial update | 200 |
| §DELETE /courses/:id§ | remove | 204 |

~~~js
import express from 'express';

const app = express();
app.use(express.json());

const courses = [{ id: 1, slug: 'html', title: 'HTML' }];
let nextId = 2;

const router = express.Router();

router.get('/', (req, res) => {
  const { search = '' } = req.query;
  res.json(courses.filter((c) => c.title.toLowerCase().includes(String(search).toLowerCase())));
});

router.get('/:slug', (req, res) => {
  const course = courses.find((c) => c.slug === req.params.slug);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course);
});

router.post('/', (req, res) => {
  const course = { id: nextId++, ...req.body };
  courses.push(course);
  res.status(201).json(course);
});

router.delete('/:id', (req, res) => {
  const index = courses.findIndex((c) => c.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Course not found' });
  courses.splice(index, 1);
  res.status(204).end();
});

app.use('/api/v1/courses', router);
app.listen(5000, () => console.log('API on :5000'));
~~~

Version your API (§/api/v1§) from day one. Changing a response shape later without a version breaks every client.
`,
        { free: true }
      ),
      les(
        'express-middleware',
        'Middleware',
        14,
        String.raw`
Middleware are functions §(req, res, next)§ that run in order. Each one can read or change the request, end the response, or call §next()§ to pass control on.

| Type | Example |
|---|---|
| Application-level | §app.use(express.json())§ |
| Router-level | §router.use(authenticate)§ |
| Route-level | §router.post('/', authenticate, handler)§ |
| Error-handling | four arguments: §(err, req, res, next)§ |
| Built-in / third-party | §express.json()§, §cors()§, §helmet()§, §morgan()§ |

Order is everything: body parsers before routes, the 404 handler after routes, the error handler last.

~~~js
import express from 'express';

const app = express();

function requestLogger(req, res, next) {
  const started = Date.now();
  res.on('finish', () => {
    console.log(req.method + ' ' + req.originalUrl + ' ' + res.statusCode + ' ' + (Date.now() - started) + 'ms');
  });
  next();
}

function requireJson(req, res, next) {
  if (['POST', 'PATCH', 'PUT'].includes(req.method) && !req.is('application/json')) {
    return res.status(415).json({ error: 'Content-Type must be application/json' });
  }
  next();
}

app.use(requestLogger);
app.use(express.json());
app.use(requireJson);

app.get('/api/v1/ping', (req, res) => res.json({ pong: true }));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));   // after all routes
~~~
`,
        {
          exercises: [
            ex(
              'Write a timing middleware',
              String.raw`Write §responseTime(req, res, next)§ that measures how long the request took and sets an §X-Response-Time§ header such as §12ms§ before the response is sent. Hint: use §res.on('finish')§ only for logging; headers must be set earlier, so hook the §writeHead§ moment with §res.once('header')§ or compute with §process.hrtime§ and set it just before §next()§ using a wrapped §res.end§. Any correct approach is accepted.`,
              'javascript',
              String.raw`export function responseTime(req, res, next) {
  // your code here
  next();
}`,
              String.raw`export function responseTime(req, res, next) {
  const start = process.hrtime.bigint();
  const originalEnd = res.end;
  res.end = function patchedEnd(...args) {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    if (!res.headersSent) res.setHeader('X-Response-Time', ms.toFixed(0) + 'ms');
    return originalEnd.apply(this, args);
  };
  next();
}`,
              [
                t('Exports responseTime(req, res, next)', 'regex', 'responseTime\\s*\\(\\s*req\\s*,\\s*res\\s*,\\s*next\\s*\\)'),
                t('Sets the X-Response-Time header', 'contains', 'X-Response-Time'),
                t('Measures elapsed time', 'regex', 'hrtime|Date\\.now|performance\\.now'),
                t('Calls next()', 'contains', 'next()'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Validation and Error Handling',
      les(
        'express-zod-validation',
        'Request Validation with Zod',
        15,
        String.raw`
Never trust the client. Validate the body, params and query at the edge, once, and let everything below work with clean, typed data.

| Zod API | Use |
|---|---|
| §z.object({...})§ | Shape of an object |
| §z.string().min(3).max(120)§ | String rules |
| §z.coerce.number().int().positive()§ | Query/params arrive as strings; coerce them |
| §z.enum([...])§ | Fixed choices (like your ENUM columns) |
| §.optional()§ / §.default(v)§ | Optional fields and defaults |
| §schema.safeParse(data)§ | Returns §{ success, data | error }§ without throwing |
| §error.flatten().fieldErrors§ | Field-keyed messages for forms |

~~~js
import { z } from 'zod';

export const createCourseSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits and dashes'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  audience: z.enum(['kids', 'adults']),
  estimated_minutes: z.coerce.number().int().positive().optional(),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

// validate.js
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', fields: result.error.flatten().fieldErrors });
  }
  req[source] = result.data;      // replace with parsed, trimmed, defaulted data
  next();
};

// usage
// router.post('/', authenticate, validate(createCourseSchema), createCourse);
// router.get('/', validate(listQuerySchema, 'query'), listCourses);
~~~
`,
        {
          exercises: [
            ex(
              'Lesson schema',
              String.raw`Define §createLessonSchema§ with Zod: §title§ (string, 3 to 150 chars), §duration_minutes§ (coerced positive integer, default §10§), §is_free_preview§ (boolean, default §false§) and §video_url§ (optional URL string).`,
              'javascript',
              String.raw`import { z } from 'zod';

export const createLessonSchema = z.object({
  // your fields here
});`,
              String.raw`import { z } from 'zod';

export const createLessonSchema = z.object({
  title: z.string().trim().min(3).max(150),
  duration_minutes: z.coerce.number().int().positive().default(10),
  is_free_preview: z.boolean().default(false),
  video_url: z.string().url().optional(),
});`,
              [
                t('Validates title length', 'regex', 'title\\s*:\\s*z\\.string\\(\\)[^,]*min\\(3\\)[^,]*max\\(150\\)'),
                t('Coerces duration_minutes', 'contains', 'z.coerce.number()'),
                t('Defaults duration to 10', 'contains', 'default(10)'),
                t('Defaults is_free_preview to false', 'regex', 'z\\.boolean\\(\\)\\.default\\(false\\)'),
                t('Validates video_url as optional URL', 'regex', 'video_url\\s*:\\s*z\\.string\\(\\)\\.url\\(\\)\\.optional\\(\\)'),
              ]
            ),
          ],
        }
      ),
      les(
        'express-error-handling',
        'Centralized Error Handling',
        14,
        String.raw`
One predictable error path beats try/catch in every route. Throw an §ApiError§ anywhere; a single error middleware turns it into JSON.

| Piece | Role |
|---|---|
| §ApiError§ | An Error with a §statusCode§ and optional details |
| §asyncHandler§ | Wraps async handlers so rejections reach §next(err)§ (Express 4) |
| Not-found middleware | Turns unmatched routes into a 404 ApiError |
| Error middleware | Last §app.use§; logs, hides internals in production |

~~~js
// utils/ApiError.js
export class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

// utils/asyncHandler.js
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// middleware/errorHandler.js
export const notFound = (req, res, next) => next(new ApiError(404, 'Route not found: ' + req.originalUrl));

export const errorHandler = (err, req, res, next) => {
  const status = err.statusCode ?? (err.code === 'ER_DUP_ENTRY' ? 409 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({
    error: status === 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    details: err.details,
  });
};

// usage in a route
// router.get('/:slug', asyncHandler(async (req, res) => {
//   const [rows] = await pool.query('SELECT * FROM courses WHERE slug = ?', [req.params.slug]);
//   if (!rows.length) throw new ApiError(404, 'Course not found');
//   res.json(rows[0]);
// }));
//
// app.use(notFound);
// app.use(errorHandler);   // must be last
~~~

Express 5 forwards rejected promises automatically, so §asyncHandler§ becomes optional there. Keep it if you target Express 4.
`
      )
    ),
    mod(
      'Authentication and Authorization',
      les(
        'express-jwt-authentication',
        'JWT Authentication with bcrypt',
        17,
        String.raw`
Authentication proves who you are. Store a slow hash of the password, never the password, and hand back a signed token the client sends on later requests.

| Step | Detail |
|---|---|
| Register | §bcrypt.hash(password, 12)§ then INSERT the hash |
| Login | find user by email, §bcrypt.compare(password, hash)§ |
| Issue token | §jwt.sign({ id, role }, secret, { expiresIn: '15m' })§ |
| Send token | §Authorization: Bearer <token>§ header |
| Verify | §jwt.verify(token, secret)§ throws if tampered or expired |
| Same error for bad email and bad password | Do not reveal which one was wrong |

~~~js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

const secret = process.env.JWT_SECRET;

export async function register({ full_name, email, password }) {
  const hash = await bcrypt.hash(password, 12);
  const [res] = await pool.execute(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [full_name, email, hash, 'student']
  );
  return { id: res.insertId };
}

export async function login({ email, password }) {
  const [rows] = await pool.execute('SELECT id, role, password_hash FROM users WHERE email = ? LIMIT 1', [email]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');
  const token = jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '15m' });
  return { token };
}

// middleware/authenticate.js
export function authenticate(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Authentication required'));
  try {
    const payload = jwt.verify(token, secret);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    next(new ApiError(401, 'Invalid or expired token'));
  }
}
~~~

Keep access tokens short-lived. Store a longer-lived refresh token in an HTTP-only cookie so JavaScript (and XSS) cannot read it.
`
      ),
      les(
        'express-role-authorization',
        'Role-Based Authorization',
        13,
        String.raw`
Authorization answers "may you do this?". Check roles in middleware, and check ownership in the query itself.

| Rule | Example |
|---|---|
| Authenticate first, authorize second | §router.use(authenticate)§ |
| Role gate | §authorize('admin', 'instructor')§ |
| Ownership check | §WHERE id = ? AND instructor_id = ?§ |
| 401 vs 403 | 401: not logged in. 403: logged in but not allowed |
| Never trust a role from the request body | read it from the verified token or database |

~~~js
import { ApiError } from '../utils/ApiError.js';

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required'));
  if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission'));
  next();
};

// routes
// router.get('/admin/stats', authenticate, authorize('admin'), asyncHandler(getStats));
// router.patch('/instructor/courses/:id', authenticate, authorize('instructor', 'admin'), asyncHandler(updateCourse));

// ownership inside the service layer
export async function updateOwnCourse(pool, user, courseId, fields) {
  const [res] = await pool.execute(
    'UPDATE courses SET title = ?, summary = ? WHERE id = ? AND (instructor_id = ? OR ? = "admin")',
    [fields.title, fields.summary, courseId, user.id, user.role]
  );
  if (res.affectedRows === 0) throw new ApiError(404, 'Course not found or not yours');
}
~~~
`,
        {
          exercises: [
            ex(
              'Write the authorize middleware',
              String.raw`Write §authorize(...roles)§ returning middleware that calls §next(new ApiError(401, ...))§ when §req.user§ is missing, §next(new ApiError(403, ...))§ when the role is not allowed, and §next()§ otherwise.`,
              'javascript',
              String.raw`import { ApiError } from '../utils/ApiError.js';

export const authorize = (...roles) => (req, res, next) => {
  // your code here
};`,
              String.raw`import { ApiError } from '../utils/ApiError.js';

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required'));
  if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission'));
  next();
};`,
              [
                t('Returns a middleware from rest roles', 'regex', 'authorize\\s*=\\s*\\(\\s*\\.\\.\\.roles\\s*\\)'),
                t('Handles missing user with 401', 'regex', '!req\\.user[\\s\\S]*401'),
                t('Checks the role with includes', 'contains', 'roles.includes('),
                t('Rejects with 403', 'contains', '403'),
                t('Calls next() on success', 'regex', 'next\\(\\)\\s*;'),
              ]
            ),
          ],
          quiz: {
            title: 'Express API Check',
            passing_score: 70,
            questions: [
              q('Which status code should a successful POST that creates a resource return?', ['200', '201', '204', '302'], 1, '201 Created signals a new resource was made.'),
              q('Where must the error-handling middleware be registered?', ['First', 'Before body parsers', 'After all routes, last', 'Inside each route'], 2, 'Express passes errors forward, so the handler must come after everything that can fail.'),
              q('Why validate requests with Zod when the front end already validates?', ['Zod is faster', 'Clients can be bypassed; the server is the trust boundary', 'It is required by Express', 'To hash passwords'], 1, 'Anyone can call your API directly, so validate on the server.'),
              q('A logged-in student calls an admin-only route. What should it return?', ['401', '403', '404', '500'], 1, '403 means authenticated but not permitted; 401 means not authenticated.'),
            ],
          },
        }
      )
    ),
  ],
});

// 7.MYSQL
const mysql = course({
  slug: 'mysql',
  title: 'MySQL',
  summary: 'Relational schema design, JOINs, indexes, transactions and safe prepared statements.',
  description:
    'Design tables that stay correct as your app grows, query across them with JOINs, make queries fast with indexes, protect data integrity with transactions and talk to MySQL from Node without SQL injection.',
  difficulty: 'intermediate',
  youtube: [
    {
      title: 'MySQL Tutorial for Beginners [Full Course]',
      url: 'https://www.youtube.com/watch?v=7S_tz1z_5bA',
      by: 'Programming with Mosh',
      note: 'Covers schema creation, JOINs, indexes and more with hands-on examples.',
    },
    {
      title: 'freeCodeCamp.org channel (search "SQL full course")',
      url: 'https://www.youtube.com/@freecodecamp',
      by: 'freeCodeCamp',
      note: 'Free long-form SQL and database design courses.',
    },
  ],
  modules: [
    mod(
      'Schema Design',
      les(
        'mysql-tables-keys-and-types',
        'Tables, Keys and Data Types',
        15,
        String.raw`
A good schema makes wrong data impossible. Choose the smallest correct type, always have a primary key and let the database enforce relationships with foreign keys.

| Need | Type |
|---|---|
| Surrogate id | §BIGINT UNSIGNED AUTO_INCREMENT§ (or §INT UNSIGNED§) |
| Short text | §VARCHAR(n)§ |
| Long text / Markdown | §TEXT§ / §MEDIUMTEXT§ |
| Money | §DECIMAL(10,2)§, never §FLOAT§ |
| Flag | §TINYINT(1)§ |
| Fixed choices | §ENUM('draft','published','archived')§ |
| Timestamps | §DATETIME§ / §TIMESTAMP§ with defaults |
| Structured blobs | §JSON§ |

~~~sql
CREATE TABLE categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(80)  NOT NULL,
  slug        VARCHAR(80)  NOT NULL UNIQUE,
  description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE courses (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  title       VARCHAR(150) NOT NULL,
  slug        VARCHAR(150) NOT NULL UNIQUE,
  difficulty  ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  status      ENUM('draft','published','archived')       NOT NULL DEFAULT 'draft',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_courses_category FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
~~~

Use §InnoDB§ (transactions and foreign keys) and §utf8mb4§ (real Unicode, including emoji and Ethiopic script).
`,
        { free: true }
      ),
      les(
        'mysql-normalization-and-relationships',
        'Normalization and Relationships',
        15,
        String.raw`
Normalization means storing each fact once. The three relationships cover nearly everything.

| Relationship | Implementation | HoheStack example |
|---|---|---|
| One-to-many | FK on the "many" side | a course has many modules |
| Many-to-many | Junction table with two FKs | students and courses via §enrollments§ |
| One-to-one | FK with §UNIQUE§ | user and profile |

| Normal form | Rule of thumb |
|---|---|
| 1NF | One value per column; no comma-separated lists |
| 2NF | Every column depends on the whole key |
| 3NF | Columns depend on the key, not on each other |

~~~sql
-- Many-to-many: a student enrolls in many courses, a course has many students
CREATE TABLE enrollments (
  user_id     INT UNSIGNED NOT NULL,
  course_id   INT UNSIGNED NOT NULL,
  enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, course_id),               -- also prevents duplicate enrollments
  FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);
~~~

Denormalize on purpose, later, with measurements (a cached §lesson_count§, say). Never denormalize by accident.
`
      )
    ),
    mod(
      'Querying and Performance',
      les(
        'mysql-joins-and-aggregates',
        'JOINs and Aggregates',
        16,
        String.raw`
JOINs combine rows from tables by matching keys. Aggregates collapse many rows into summaries.

| JOIN | Keeps |
|---|---|
| §INNER JOIN§ | only rows with a match on both sides |
| §LEFT JOIN§ | all left rows; NULLs where nothing matches |
| §GROUP BY§ | one output row per group |
| §HAVING§ | filter groups (§WHERE§ filters rows before grouping) |
| §COUNT(DISTINCT x)§, §SUM§, §AVG§ | aggregates |

~~~sql
-- Published courses with their category and lesson count (courses with 0 lessons still appear)
SELECT c.title,
      cat.name            AS category,
      COUNT(l.id)         AS lesson_count,
      COALESCE(SUM(l.duration_minutes), 0) AS total_minutes
FROM courses c
JOIN categories cat       ON cat.id = c.category_id
LEFT JOIN course_modules m ON m.course_id = c.id
LEFT JOIN lessons l        ON l.module_id = m.id
WHERE c.status = 'published'
GROUP BY c.id, c.title, cat.name
HAVING lesson_count >= 1
ORDER BY total_minutes DESC
LIMIT 10;
~~~
`,
        {
          exercises: [
            ex(
              'Lessons per course',
              String.raw`Write a query returning each §courses.title§ and its lesson count as §lesson_count§. Join §courses§ → §course_modules§ → §lessons§, include courses without lessons (LEFT JOIN), group by course and sort by §lesson_count§ descending.`,
              'sql',
              String.raw`-- your query here`,
              String.raw`SELECT c.title, COUNT(l.id) AS lesson_count
FROM courses c
LEFT JOIN course_modules m ON m.course_id = c.id
LEFT JOIN lessons l ON l.module_id = m.id
GROUP BY c.id, c.title
ORDER BY lesson_count DESC;`,
              [
                t('Selects the title', 'regex', 'c\\.title|courses\\.title'),
                t('Counts lessons as lesson_count', 'regex', 'COUNT\\(\\s*\\w+\\.id\\s*\\)\\s+AS\\s+lesson_count'),
                t('Uses LEFT JOIN', 'regex', 'LEFT\\s+JOIN'),
                t('Joins course_modules and lessons', 'regex', 'course_modules[\\s\\S]*lessons'),
                t('Groups by course', 'regex', 'GROUP\\s+BY'),
                t('Sorts by lesson_count DESC', 'regex', 'ORDER\\s+BY\\s+lesson_count\\s+DESC'),
              ]
            ),
          ],
        }
      ),
      les(
        'mysql-indexes-and-explain',
        'Indexes and EXPLAIN',
        15,
        String.raw`
An index is a sorted structure that lets MySQL jump to rows instead of scanning the whole table. Indexes speed up reads and slow down writes slightly, so add them for real queries.

| Concept | Detail |
|---|---|
| Primary / UNIQUE | Create an index automatically |
| Foreign keys | InnoDB indexes them for you |
| Composite index | Column order matters: leftmost prefix rule |
| Wrapping a column in a function | §WHERE LOWER(email) = ?§ cannot use a normal index |
| §LIKE 'abc%'§ | can use an index; §LIKE '%abc'§ cannot |
| §EXPLAIN§ | Shows the plan: look at §type§, §key§, §rows§ |

~~~sql
-- Common query: published courses in a category, newest first
EXPLAIN
SELECT id, title FROM courses
WHERE status = 'published' AND category_id = 3
ORDER BY created_at DESC
LIMIT 12;

-- Add an index matching equality columns first, then the sort column
CREATE INDEX idx_courses_status_cat_created
  ON courses (status, category_id, created_at);

-- Re-run EXPLAIN: type should move from ALL (full scan) to ref/range, and rows should drop sharply
~~~

Check what you have with §SHOW INDEX FROM courses;§ and remove unused indexes. Every one costs write speed and disk.
`
      )
    ),
    mod(
      'Safe and Consistent Data',
      les(
        'mysql-transactions',
        'Transactions',
        14,
        String.raw`
A transaction groups statements so they all succeed or none do (atomicity). Use one whenever several writes must stay consistent.

| Command | Meaning |
|---|---|
| §START TRANSACTION§ | Begin |
| §COMMIT§ | Make every change permanent |
| §ROLLBACK§ | Undo everything since the start |
| §SELECT ... FOR UPDATE§ | Lock rows you are about to change |
| ACID | Atomic, Consistent, Isolated, Durable (InnoDB provides them) |

~~~js
// Enroll a student and record a payment atomically (mysql2/promise)
import { pool } from '../config/db.js';

export async function enroll(userId, courseId, amount) {
  const conn = await pool.getConnection();     // one connection for the whole transaction
  try {
    await conn.beginTransaction();

    const [[course]] = await conn.execute('SELECT id FROM courses WHERE id = ? AND status = "published" FOR UPDATE', [courseId]);
    if (!course) throw new Error('Course not available');

    await conn.execute('INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)', [userId, courseId]);
    await conn.execute('INSERT INTO payments (user_id, course_id, amount) VALUES (?, ?, ?)', [userId, courseId, amount]);

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();                              // always give the connection back
  }
}
~~~

Do not call §pool.execute§ between §beginTransaction§ and §commit§: the pool may use a different connection, outside your transaction.
`
      ),
      les(
        'mysql-prepared-statements',
        'Prepared Statements and SQL Injection',
        15,
        String.raw`
SQL injection happens when user input becomes part of the SQL text. Prepared statements keep the query and the data separate, so input can never be executed.

| Approach | Safe? |
|---|---|
| §"... WHERE slug = '" + slug + "'"§ | **No.** Injectable |
| §pool.execute('... WHERE slug = ?', [slug])§ | Yes |
| §pool.query('... WHERE id IN (?)', [ids])§ | Yes, client-side escaping; handy for arrays |
| Dynamic column or table names | Allow-list them; placeholders cannot bind identifiers |

~~~js
import { pool } from '../config/db.js';

// BAD: slug = "x' OR '1'='1" returns every row
// const [rows] = await pool.query("SELECT * FROM courses WHERE slug = '" + slug + "'");

// GOOD
export async function getCourseBySlug(slug) {
  const [rows] = await pool.execute('SELECT id, title, summary FROM courses WHERE slug = ? LIMIT 1', [slug]);
  return rows[0] ?? null;
}

const SORTABLE = { newest: 'created_at DESC', title: 'title ASC' };

export async function listCourses({ sort = 'newest', limit = 12, offset = 0 }) {
  const orderBy = SORTABLE[sort] ?? SORTABLE.newest;               // allow-list, not user input
  const [rows] = await pool.query(
    'SELECT id, title FROM courses WHERE status = ? ORDER BY ' + orderBy + ' LIMIT ? OFFSET ?',
    ['published', Number(limit), Number(offset)]
  );
  return rows;
}
~~~

Also: give the app a database user with only the privileges it needs, not §root§.
`,
        {
          exercises: [
            ex(
              'Index for a hot query',
              String.raw`The lessons page runs §SELECT id, title FROM lessons WHERE module_id = ? ORDER BY sort_order§. Write the §CREATE INDEX§ statement named §idx_lessons_module_sort§ on §lessons§ that serves both the filter and the sort.`,
              'sql',
              String.raw`-- your statement here`,
              String.raw`CREATE INDEX idx_lessons_module_sort ON lessons (module_id, sort_order);`,
              [
                t('Uses CREATE INDEX with the right name', 'regex', 'CREATE\\s+INDEX\\s+idx_lessons_module_sort'),
                t('Targets the lessons table', 'regex', 'ON\\s+lessons'),
                t('Orders columns module_id then sort_order', 'regex', '\\(\\s*module_id\\s*,\\s*sort_order\\s*\\)'),
              ]
            ),
          ],
          quiz: {
            title: 'MySQL Fundamentals Check',
            passing_score: 70,
            questions: [
              q('Which type should store prices?', ['FLOAT', 'DOUBLE', 'DECIMAL(10,2)', 'VARCHAR'], 2, 'DECIMAL is exact; floating-point types introduce rounding errors.'),
              q('You need all courses, even those with no lessons. Which JOIN?', ['INNER JOIN', 'LEFT JOIN from courses', 'CROSS JOIN', 'RIGHT JOIN from lessons without care'], 1, 'LEFT JOIN keeps every row from the left table (courses).'),
              q('Index on (status, category_id, created_at). Which query uses it fully?', ['WHERE created_at > ?', 'WHERE category_id = ?', 'WHERE status = ? AND category_id = ? ORDER BY created_at', 'WHERE LOWER(status) = ?'], 2, 'The leftmost-prefix rule: filters on leading columns then sort by the next.'),
              q('What prevents SQL injection in mysql2?', ['Escaping quotes by hand', 'Placeholders: execute(sql, [values])', 'Using TEXT columns', 'Running as root'], 1, 'Placeholders keep data separate from the SQL text.'),
            ],
          },
        }
      )
    ),
  ],
});

// 8.MongoDB
const mongodb = course({
  slug: 'mongodb',
  title: 'MongoDB',
  summary: 'Document modeling, CRUD, aggregation pipelines and indexing.',
  description:
    'Learn to think in documents: when to embed and when to reference, how to run CRUD from mongosh and Node, how to answer analytical questions with aggregation pipelines and how to keep queries fast with the right indexes.',
  difficulty: 'intermediate',
  youtube: [
    {
      title: 'MongoDB Tutorial for Beginners',
      url: 'https://www.youtube.com/watch?v=c2M-rlkkT5o',
      by: 'Programming with Mosh',
      note: 'Introduces documents, CRUD and querying with practical examples.',
    },
    {
      title: 'Traversy Media channel (search "MongoDB Crash Course")',
      url: 'https://www.youtube.com/@TraversyMedia',
      by: 'Traversy Media',
      note: 'Short crash courses on MongoDB, Mongoose and Node integration.',
    },
  ],
  modules: [
    mod(
      'Documents and CRUD',
      les(
        'mongodb-document-modeling',
        'Document Modeling: Embed or Reference',
        15,
        String.raw`
MongoDB stores JSON-like documents (BSON) in collections. Model data the way your application reads it. Data accessed together should live together.

| Choose | When | Example |
|---|---|---|
| Embed | one-to-few, read together, owned by the parent | a course's §objectives§ array |
| Reference | one-to-many (large), shared, or changes independently | §instructorId§ pointing to a users document |
| Hybrid | embed a small snapshot, reference the full record | store §{ instructorId, instructorName }§ on the course |
| Limit | one document is 16 MB max | never let an array grow without bound |

~~~js
// mongosh
use hohestack

db.courses.insertOne({
  slug: 'mongodb',
  title: 'MongoDB',
  audience: 'adults',
  difficulty: 'intermediate',
  tags: ['database', 'nosql'],
  instructor: { _id: ObjectId(), name: 'Hana Bekele' },      // small embedded snapshot
  modules: [                                                  // embedded: always read with the course
    { title: 'Documents and CRUD', lessons: [{ slug: 'modeling', minutes: 15 }] }
  ],
  createdAt: new Date()
})

// Reference: one document per enrollment, because they grow without limit
db.enrollments.insertOne({ userId: ObjectId(), courseId: ObjectId(), enrolledAt: new Date() })
~~~

There is no rigid schema, but your application still has one. Decide the shape on purpose and enforce it (module 3).
`,
        { free: true }
      ),
      les(
        'mongodb-crud',
        'CRUD Operations',
        15,
        String.raw`
Four verbs, each with a one and a many variant.

| Operation | Methods |
|---|---|
| Create | §insertOne§, §insertMany§ |
| Read | §find(filter, projection)§, §findOne§, §countDocuments§ |
| Update | §updateOne§, §updateMany§, §replaceOne§, §findOneAndUpdate§ |
| Delete | §deleteOne§, §deleteMany§ |

| Operator | Meaning |
|---|---|
| §$eq $ne $gt $gte $lt $lte§ | comparisons |
| §$in $nin§ | membership |
| §$and $or§ | logic |
| §$set $unset $inc§ | update fields |
| §$push $pull $addToSet§ | update arrays |

~~~js
// Read: published intermediate or advanced courses, only a few fields, newest first
db.courses.find(
  { status: 'published', difficulty: { $in: ['intermediate', 'advanced'] } },
  { title: 1, slug: 1, _id: 0 }
).sort({ createdAt: -1 }).limit(10)

// Update: always use an operator, or you replace the whole document
db.courses.updateOne({ slug: 'mongodb' }, { $set: { status: 'published' }, $inc: { views: 1 } })
db.courses.updateOne({ slug: 'mongodb' }, { $addToSet: { tags: 'indexing' } })

// Upsert: insert if it does not exist
db.courses.updateOne({ slug: 'node-js' }, { $setOnInsert: { createdAt: new Date() }, $set: { title: 'Node.js' } }, { upsert: true })

// Delete
db.courses.deleteMany({ status: 'archived', updatedAt: { $lt: new Date('2025-01-01') } })
~~~
`,
        {
          exercises: [
            ex(
              'Query and update',
              String.raw`Write two mongosh statements: (1) §find§ published courses in §adults§ audience with §estimatedMinutes§ greater than §60§ (project only §title§), (2) an §updateMany§ that adds the tag §"popular"§ without duplicates to every course where §views§ is at least §1000§.`,
              'javascript',
              String.raw`// 1) find
// 2) updateMany`,
              String.raw`db.courses.find(
  { status: 'published', audience: 'adults', estimatedMinutes: { $gt: 60 } },
  { title: 1, _id: 0 }
)

db.courses.updateMany(
  { views: { $gte: 1000 } },
  { $addToSet: { tags: 'popular' } }
)`,
              [
                t('Uses find on courses', 'contains', 'db.courses.find('),
                t('Filters estimatedMinutes with $gt: 60', 'regex', 'estimatedMinutes\\s*:\\s*\\{\\s*\\$gt\\s*:\\s*60'),
                t('Projects title', 'regex', 'title\\s*:\\s*1'),
                t('Uses updateMany', 'contains', 'updateMany('),
                t('Uses $addToSet for tags', 'regex', '\\$addToSet\\s*:\\s*\\{\\s*tags\\s*:\\s*["\']popular["\']'),
                t('Filters views with $gte: 1000', 'regex', 'views\\s*:\\s*\\{\\s*\\$gte\\s*:\\s*1000'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Aggregation Pipelines',
      les(
        'mongodb-aggregation-basics',
        'Aggregation Pipelines: $match, $group, $sort',
        16,
        String.raw`
An aggregation pipeline passes documents through stages, each transforming the stream. It is MongoDB's answer to SQL's GROUP BY, HAVING and JOIN.

| Stage | Does | SQL cousin |
|---|---|---|
| §$match§ | filter documents | WHERE |
| §$group§ | group and accumulate (§$sum§, §$avg§, §$max§, §$push§) | GROUP BY |
| §$sort§ | order | ORDER BY |
| §$limit§ / §$skip§ | page | LIMIT / OFFSET |
| §$project§ / §$addFields§ | choose or compute fields | SELECT |
| §$count§ | count | COUNT(*) |

Put §$match§ first so MongoDB can use an index and process fewer documents.

~~~js
// Courses and total minutes per difficulty, busiest first
db.courses.aggregate([
  { $match: { status: 'published', audience: 'adults' } },
  { $group: {
      _id: '$difficulty',
      courses: { $sum: 1 },
      avgMinutes: { $avg: '$estimatedMinutes' },
      titles: { $push: '$title' }
  } },
  { $sort: { courses: -1 } },
  { $project: { _id: 0, difficulty: '$_id', courses: 1, avgMinutes: { $round: ['$avgMinutes', 0] }, titles: 1 } }
])
~~~
`
      ),
      les(
        'mongodb-lookup-unwind-project',
        '$lookup, $unwind and Computed Fields',
        16,
        String.raw`
Use §$lookup§ to join collections, §$unwind§ to turn arrays into one document per element and §$addFields§ to compute new values.

| Stage | Effect |
|---|---|
| §$lookup§ | left outer join: §{ from, localField, foreignField, as }§ |
| §$unwind§ | one output document per array element |
| §$addFields§ | add computed fields, keep the rest |
| §$facet§ | run several pipelines at once (counts + results for pagination) |
| §$out§ / §$merge§ | write results to a collection |

~~~js
// Enrollments per course with the course title and the number of distinct students
db.enrollments.aggregate([
  { $group: { _id: '$courseId', students: { $addToSet: '$userId' } } },
  { $lookup: { from: 'courses', localField: '_id', foreignField: '_id', as: 'course' } },
  { $unwind: '$course' },
  { $addFields: { studentCount: { $size: '$students' } } },
  { $sort: { studentCount: -1 } },
  { $limit: 5 },
  { $project: { _id: 0, title: '$course.title', studentCount: 1 } }
])

// Explode tags to count the most common ones
db.courses.aggregate([
  { $unwind: '$tags' },
  { $group: { _id: '$tags', n: { $sum: 1 } } },
  { $sort: { n: -1 } }
])
~~~

Heavy §$lookup§ use is a signal: if you always join, consider embedding.
`,
        {
          exercises: [
            ex(
              'Average duration per category',
              String.raw`Write an aggregation on §courses§: keep only §status: 'published'§, group by §$category§ computing §avgMinutes§ (average of §estimatedMinutes§) and §count§, then sort by §avgMinutes§ descending.`,
              'javascript',
              String.raw`db.courses.aggregate([
  // your stages here
])`,
              String.raw`db.courses.aggregate([
  { $match: { status: 'published' } },
  { $group: { _id: '$category', avgMinutes: { $avg: '$estimatedMinutes' }, count: { $sum: 1 } } },
  { $sort: { avgMinutes: -1 } }
])`,
              [
                t('Starts with $match on published', 'regex', '\\$match\\s*:\\s*\\{\\s*status\\s*:\\s*["\']published["\']'),
                t('Groups by $category', 'regex', '_id\\s*:\\s*["\']\\$category["\']'),
                t('Averages estimatedMinutes', 'regex', '\\$avg\\s*:\\s*["\']\\$estimatedMinutes["\']'),
                t('Counts with $sum: 1', 'regex', '\\$sum\\s*:\\s*1'),
                t('Sorts by avgMinutes descending', 'regex', '\\$sort\\s*:\\s*\\{\\s*avgMinutes\\s*:\\s*-1'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Indexing and Validation',
      les(
        'mongodb-indexes',
        'Indexes and explain()',
        15,
        String.raw`
Without an index MongoDB reads every document (COLLSCAN). With one it jumps straight to matches (IXSCAN).

| Index type | Use |
|---|---|
| Single field | §createIndex({ slug: 1 }, { unique: true })§ |
| Compound | §{ status: 1, difficulty: 1, createdAt: -1 }§ |
| Text | basic full-text search on strings |
| TTL | auto-delete expiring documents (sessions, tokens) |
| Partial | index only documents matching a filter |

Compound index rule (ESR): **E**quality fields first, then **S**ort fields, then **R**ange fields.

~~~js
db.courses.createIndex({ slug: 1 }, { unique: true })
db.courses.createIndex({ status: 1, difficulty: 1, createdAt: -1 })
db.sessions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 })       // TTL: 1 hour

// Did the query use the index? Compare docsExamined with nReturned
db.courses.find({ status: 'published', difficulty: 'beginner' }).sort({ createdAt: -1 }).explain('executionStats')
// Look for: winningPlan.stage = IXSCAN (not COLLSCAN), totalDocsExamined close to nReturned

db.courses.getIndexes()
~~~

Indexes use RAM and slow writes. Index what you query and sort on, then drop the rest.
`
      ),
      les(
        'mongodb-validation-and-node-driver',
        'Schema Validation and the Node.js Driver',
        16,
        String.raw`
Flexible does not mean unchecked. A §$jsonSchema§ validator makes the database reject malformed documents, whichever app writes them.

| Piece | Detail |
|---|---|
| §validator: { $jsonSchema }§ | Rules attached to the collection |
| §validationLevel§ | §strict§ (all writes) or §moderate§ |
| §validationAction§ | §error§ (reject) or §warn§ |
| §MongoClient§ | The official Node.js driver entry point |
| Reuse one client | Create it once at start-up; it manages a pool |

~~~js
// mongosh
db.createCollection('courses', {
  validator: { $jsonSchema: {
    bsonType: 'object',
    required: ['slug', 'title', 'difficulty'],
    properties: {
      slug: { bsonType: 'string', pattern: '^[a-z0-9-]+$' },
      title: { bsonType: 'string', minLength: 3 },
      difficulty: { enum: ['beginner', 'intermediate', 'advanced'] },
      estimatedMinutes: { bsonType: 'int', minimum: 1 }
    }
  } }
})
~~~

~~~js
// Node.js (ESM) with the official driver:  npm i mongodb
import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017');
await client.connect();
const courses = client.db('hohestack').collection('courses');

await courses.updateOne({ slug: 'mongodb' }, { $set: { title: 'MongoDB', difficulty: 'intermediate' } }, { upsert: true });
const list = await courses.find({ difficulty: 'intermediate' }).project({ title: 1, _id: 0 }).toArray();
console.log(list);

await client.close();
~~~
`,
        {
          quiz: {
            title: 'MongoDB Fundamentals Check',
            passing_score: 70,
            questions: [
              q('When should you embed a sub-document?', ['When it grows without limit', 'When it is small and always read with its parent', 'When many parents share it', 'Never'], 1, 'Embedding keeps data read together in one document and one read.'),
              q('Which update replaces only one field?', ['updateOne({}, { title: "X" })', 'updateOne({}, { $set: { title: "X" } })', 'insertOne', 'find'], 1, 'Without an operator, an update document would replace the entire document; $set changes one field.'),
              q('Why put $match first in a pipeline?', ['Syntax requires it', 'It lets MongoDB use an index and process fewer documents', 'It sorts data', 'It joins collections'], 1, 'Early filtering reduces the work for later stages.'),
              q('In explain() output, what indicates a full collection scan?', ['IXSCAN', 'COLLSCAN', 'FETCH', 'LIMIT'], 1, 'COLLSCAN means every document was examined.'),
            ],
          },
        }
      )
    ),
  ],
});

// 9.postgresql

const postgresql = course({
  slug: 'postgresql',
  title: 'PostgreSQL',
  summary: 'Advanced SQL, JSONB, CTEs, constraints and performance tuning.',
  description:
    'Go beyond basic queries with the features that make PostgreSQL special: CTEs and window functions, JSONB documents inside relational tables, constraints that guard data quality and a practical performance-tuning workflow with EXPLAIN ANALYZE.',
  difficulty: 'advanced',
  youtube: [
    {
      title: 'Learn PostgreSQL Tutorial - Full Course for Beginners',
      url: 'https://www.youtube.com/watch?v=qw--VYLpxG4',
      by: 'freeCodeCamp.org',
      note: 'A complete walkthrough from installation through queries, joins and constraints.',
    },
    {
      title: 'Traversy Media channel (search "PostgreSQL crash course")',
      url: 'https://www.youtube.com/@TraversyMedia',
      by: 'Traversy Media',
      note: 'Short, practical Postgres and SQL crash courses.',
    },
  ],
  modules: [
    mod(
      'Advanced SQL',
      les(
        'postgresql-ctes',
        'Common Table Expressions (CTEs)',
        15,
        String.raw`
A CTE (§WITH§) names a subquery so a complex query reads top to bottom like a script. Recursive CTEs walk hierarchies.

| Feature | Use |
|---|---|
| §WITH name AS (...)§ | readable, reusable subquery |
| Multiple CTEs | chain steps: §WITH a AS (...), b AS (...)§ |
| §WITH RECURSIVE§ | trees: categories, comments, org charts |
| §MATERIALIZED§ / §NOT MATERIALIZED§ | control whether Postgres computes the CTE once or inlines it |
| Data-modifying CTE | §WITH moved AS (DELETE ... RETURNING *) INSERT ...§ |

~~~sql
-- Step 1: lesson counts per course. Step 2: rank courses inside each category.
WITH lesson_counts AS (
  SELECT m.course_id, COUNT(l.id) AS lessons
  FROM course_modules m
  JOIN lessons l ON l.module_id = m.id
  GROUP BY m.course_id
)
SELECT cat.name AS category, c.title, lc.lessons
FROM courses c
JOIN categories cat ON cat.id = c.category_id
JOIN lesson_counts lc ON lc.course_id = c.id
WHERE c.status = 'published'
ORDER BY cat.name, lc.lessons DESC;

-- Recursive: all descendants of a category (needs categories.parent_id)
WITH RECURSIVE tree AS (
  SELECT id, name, parent_id, 0 AS depth FROM categories WHERE id = 1
  UNION ALL
  SELECT c.id, c.name, c.parent_id, t.depth + 1
  FROM categories c JOIN tree t ON c.parent_id = t.id
)
SELECT * FROM tree ORDER BY depth, name;
~~~
`,
        { free: true }
      ),
      les(
        'postgresql-window-functions',
        'Window Functions',
        16,
        String.raw`
Window functions compute across related rows without collapsing them the way §GROUP BY§ does. You keep every row and add a calculation next to it.

| Function | Result |
|---|---|
| §ROW_NUMBER()§ | 1, 2, 3 ... unique per partition |
| §RANK()§ / §DENSE_RANK()§ | ties share a rank (RANK leaves gaps) |
| §SUM(x) OVER (...)§ | running or partition totals |
| §LAG(x)§ / §LEAD(x)§ | previous / next row's value |
| §NTILE(4)§ | quartiles |
| §PARTITION BY§ | restart per group |
| §ORDER BY§ inside §OVER§ | defines the order within the window |

~~~sql
-- Top 2 longest courses in each category
SELECT *
FROM (
  SELECT cat.name AS category,
  c.title,
  c.estimated_minutes,
  ROW_NUMBER() OVER (PARTITION BY c.category_id ORDER BY c.estimated_minutes DESC) AS rn
  FROM courses c
  JOIN categories cat ON cat.id = c.category_id
  WHERE c.status = 'published'
) ranked
WHERE rn <= 2;

-- Running total of enrollments per day and change vs yesterday
SELECT day,
signups,
SUM(signups) OVER (ORDER BY day)          AS running_total,
signups - LAG(signups) OVER (ORDER BY day) AS change_vs_prev
FROM (SELECT enrolled_at::date AS day, COUNT(*) AS signups FROM enrollments GROUP BY 1) d
ORDER BY day;
~~~

You cannot filter on a window function in the same §WHERE§. Wrap it in a subquery or CTE, as above.
`,
        {
          exercises: [
            ex(
              'Rank courses within a category',
              String.raw`Write a query that returns §title§, §category_id§ and a §rank_in_category§ column using §RANK()§ over §PARTITION BY category_id§ ordered by §estimated_minutes§ descending, from §courses§.`,
              'sql',
              String.raw`-- your query here`,
              String.raw`SELECT title,
      category_id,
      RANK() OVER (PARTITION BY category_id ORDER BY estimated_minutes DESC) AS rank_in_category
FROM courses;`,
              [
                t('Selects title and category_id', 'regex', 'title[\\s\\S]*category_id'),
                t('Uses RANK() OVER', 'regex', 'RANK\\(\\)\\s+OVER'),
                t('Partitions by category_id', 'regex', 'PARTITION\\s+BY\\s+category_id'),
                t('Orders by estimated_minutes DESC inside the window', 'regex', 'ORDER\\s+BY\\s+estimated_minutes\\s+DESC'),
                t('Aliases the column rank_in_category', 'regex', 'AS\\s+rank_in_category'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'JSONB and Constraints',
      les(
        'postgresql-jsonb',
        'JSONB',
        16,
        String.raw`
§JSONB§ stores JSON in a binary, indexable format. It gives you document flexibility inside a relational table, great for semi-structured data such as exercise test cases.

| Operator / function | Meaning |
|---|---|
| §->§ | get a field as JSONB |
| §->>§ | get a field as text |
| §#>>'{a,b}'§ | get a nested path as text |
| §@>§ | left contains right |
| §?§ | key exists |
| §jsonb_set(doc, '{path}', value)§ | update one path |
| §jsonb_array_elements(arr)§ | expand an array into rows |
| §GIN§ index | makes §@>§ and §?§ fast |

~~~sql
CREATE TABLE exercises (
  id            BIGSERIAL PRIMARY KEY,
  lesson_id     BIGINT NOT NULL,
  title         TEXT   NOT NULL,
  language      TEXT   NOT NULL,
  test_cases    JSONB  NOT NULL DEFAULT '[]'::jsonb
);

INSERT INTO exercises (lesson_id, title, language, test_cases) VALUES
  (1, 'Sum minutes', 'javascript',
  '[{"description":"adds numbers","type":"eval","value":"sum(1,2) === 3"}]');

-- Find exercises that contain an "eval" test case
SELECT id, title FROM exercises WHERE test_cases @> '[{"type":"eval"}]';

-- Expand the array: one row per test case
SELECT e.id, tc ->> 'description' AS description
FROM exercises e, jsonb_array_elements(e.test_cases) AS tc;

-- Update one path, then index for containment queries
UPDATE exercises SET test_cases = jsonb_set(test_cases, '{0,description}', '"adds two numbers"') WHERE id = 1;
CREATE INDEX idx_exercises_tests_gin ON exercises USING GIN (test_cases);
~~~

Use real columns for anything you filter, join or constrain often. Keep JSONB for the flexible leftovers.
`
      ),
      les(
        'postgresql-constraints',
        'Constraints',
        15,
        String.raw`
Constraints are the database refusing bad data no matter which app, script or tired human writes it.

| Constraint | Guarantees |
|---|---|
| §NOT NULL§ | a value is always present |
| §UNIQUE§ | no duplicates (also across multiple columns) |
| §CHECK (expr)§ | a rule such as §passing_score BETWEEN 0 AND 100§ |
| §PRIMARY KEY§ | unique and not null row identity |
| §FOREIGN KEY ... ON DELETE§ | related row exists; define CASCADE, RESTRICT or SET NULL |
| §EXCLUDE§ | no overlapping ranges (for example bookings) |
| §DEFERRABLE§ | check at commit instead of at each statement |

~~~sql
CREATE TYPE course_status AS ENUM ('draft', 'published', 'archived');

CREATE TABLE courses (
  id          BIGSERIAL PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 150),
  status      course_status NOT NULL DEFAULT 'draft',
  est_minutes INTEGER CHECK (est_minutes IS NULL OR est_minutes > 0),
  published_at TIMESTAMPTZ,
  CONSTRAINT published_needs_date CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE quizzes (
  id            BIGSERIAL PRIMARY KEY,
  course_id     BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 0 AND 100),
  UNIQUE (course_id)
);

-- This fails, which is exactly the point:
-- INSERT INTO courses (slug, title, status) VALUES ('x', 'Test course', 'published');
~~~
`,
        {
          exercises: [
            ex(
              'Guard a quiz table',
              String.raw`Create table §quiz_questions§ with §id BIGSERIAL PRIMARY KEY§, §quiz_id BIGINT NOT NULL§ referencing §quizzes(id)§ with §ON DELETE CASCADE§, §options JSONB NOT NULL§, and §correct_index INTEGER NOT NULL§ with a §CHECK§ that it is at least §0§ and less than the array length (§jsonb_array_length(options)§).`,
              'sql',
              String.raw`-- your CREATE TABLE here`,
              String.raw`CREATE TABLE quiz_questions (
  id            BIGSERIAL PRIMARY KEY,
  quiz_id       BIGINT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  options       JSONB NOT NULL,
  correct_index INTEGER NOT NULL,
  CHECK (correct_index >= 0 AND correct_index < jsonb_array_length(options))
);`,
              [
                t('Creates quiz_questions', 'regex', 'CREATE\\s+TABLE\\s+quiz_questions'),
                t('BIGSERIAL primary key', 'regex', 'id\\s+BIGSERIAL\\s+PRIMARY\\s+KEY'),
                t('Foreign key with ON DELETE CASCADE', 'regex', 'REFERENCES\\s+quizzes\\s*\\(\\s*id\\s*\\)\\s+ON\\s+DELETE\\s+CASCADE'),
                t('options is NOT NULL JSONB', 'regex', 'options\\s+JSONB\\s+NOT\\s+NULL'),
                t('CHECK uses jsonb_array_length', 'regex', 'CHECK[\\s\\S]*jsonb_array_length\\s*\\(\\s*options\\s*\\)'),
              ]
            ),
          ],
        }
      )
    ),
    mod(
      'Performance Tuning',
      les(
        'postgresql-indexes-explain-analyze',
        'Indexes and EXPLAIN ANALYZE',
        16,
        String.raw`
Measure first. §EXPLAIN ANALYZE§ runs the query and shows the real plan, row counts and timings.

| Plan node | Meaning |
|---|---|
| Seq Scan | reads the whole table (fine for small tables) |
| Index Scan / Index Only Scan | follows an index; index-only avoids the table |
| Bitmap Heap Scan | many matches from an index |
| Nested Loop / Hash Join / Merge Join | join strategies |
| §rows=§ estimate vs actual | big gaps mean stale statistics: run §ANALYZE§ |

| Index flavor | Use |
|---|---|
| B-tree (default) | equality, ranges, sorting |
| Partial | §WHERE status = 'published'§ only |
| Expression | §lower(email)§ |
| Covering (§INCLUDE§) | enable index-only scans |
| GIN | JSONB, arrays, full-text |

~~~sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title FROM courses
WHERE status = 'published' AND category_id = 3
ORDER BY created_at DESC
LIMIT 12;

-- Partial index: tiny, and exactly matches the hot query
CREATE INDEX idx_courses_published_cat
  ON courses (category_id, created_at DESC)
  WHERE status = 'published';

-- Case-insensitive lookups
CREATE UNIQUE INDEX idx_users_email_lower ON users (lower(email));
-- SELECT ... WHERE lower(email) = lower($1);

CREATE INDEX CONCURRENTLY idx_enroll_course ON enrollments (course_id);   -- no write lock on live tables
~~~
`
      ),
      les(
        'postgresql-tuning-workflow',
        'A Practical Tuning Workflow',
        16,
        String.raw`
Tune the queries that actually hurt, in this order: find, explain, fix, verify.

| Step | Tool |
|---|---|
| Find slow queries | §pg_stat_statements§ extension (sort by total time) |
| Understand one query | §EXPLAIN (ANALYZE, BUFFERS)§ |
| Keep statistics fresh | autovacuum, manual §ANALYZE table§ after bulk loads |
| Avoid wasted work | select only needed columns, never §SELECT *§ in hot paths |
| Paginate deep lists | keyset pagination instead of large §OFFSET§ |
| Limit connections | pool in the app (§pg.Pool§), PgBouncer for many app instances |

~~~sql
-- 1) Which statements cost the most in total?
SELECT query, calls, round(total_exec_time::numeric, 1) AS total_ms, round(mean_exec_time::numeric, 2) AS mean_ms
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;

-- 2) Keyset pagination: constant cost no matter how deep the page
SELECT id, title, created_at
FROM courses
WHERE status = 'published'
  AND (created_at, id) < ($1, $2)         -- the last row of the previous page
ORDER BY created_at DESC, id DESC
LIMIT 12;

-- 3) After a big import
ANALYZE courses;
~~~

~~~js
// Node.js: one shared pool for the whole app
import pg from 'pg';
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
const { rows } = await pool.query('SELECT id, title FROM courses WHERE slug = $1', ['postgresql']);
~~~
`,
        {
          quiz: {
            title: 'PostgreSQL Advanced Check',
            passing_score: 70,
            questions: [
              q('What do window functions do differently from GROUP BY?', ['They are slower', 'They keep every row while computing across related rows', 'They only work with JSONB', 'They remove duplicates'], 1, 'Window functions add calculations to each row without collapsing the result set.'),
              q('Which operator tests whether a JSONB document contains another?', ['->', '->>', '@>', '#>>'], 2, '@> is the containment operator, and a GIN index accelerates it.'),
              q('What does a CHECK constraint do?', ['Speeds up queries', 'Rejects rows that violate a boolean rule', 'Creates an index', 'Locks the table'], 1, 'CHECK evaluates an expression for each row and rejects violations.'),
              q('Which tool shows the real execution plan and timings?', ['EXPLAIN', 'EXPLAIN ANALYZE', 'SHOW PLAN', 'VACUUM'], 1, 'EXPLAIN ANALYZE executes the query and reports actual rows and time.'),
            ],
          },
        }
      )
    ),
  ],
});

// Run

const COURSES = [html, css, javascript, reactJs, nodeJs, expressJs, mysql, mongodb, postgresql];

function selfCheck(c) {
  const lessons = c.modules.flatMap((m) => m.lessons);
  const exercises = lessons.flatMap((l) => l.exercises || []);
  const quizzes = lessons.filter((l) => l.quiz);
  const questions = quizzes.flatMap((l) => l.quiz.questions);
  const problems = [];
  if (c.modules.length !== 3) problems.push('needs exactly 3 modules');
  if (c.modules.some((m) => m.lessons.length !== 2)) problems.push('each module needs exactly 2 lessons');
  if (exercises.length < 2) problems.push('needs at least 2 exercises (has ' + exercises.length + ')');
  if (quizzes.length < 1 || questions.length < 3) problems.push('needs a quiz with 3+ questions');
  if (!lessons.every((l) => l.content_md.includes('Recommended Free YouTube Tutorial'))) problems.push('missing YouTube section');
  if (problems.length) throw new Error(c.slug + ': ' + problems.join('; '));
}

async function main() {
  COURSES.forEach(selfCheck);

  let failed = false;
  for (const data of COURSES) {
    try {
      const r = await upsertCourse(data);
      console.log(
        (r.created ? 'created ' : 'updated ') + r.slug.padEnd(12) +
          ' modules=' + r.modules + ' lessons=' + r.lessons + ' exercises=' + r.exercises +
          ' quizzes=' + r.quizzes + ' questions=' + r.questions
      );
    } catch (err) {
      failed = true;
      console.error('FAILED ' + data.slug + ': ' + err.message);
    }
  }
  console.log(failed ? '\nSeed finished with errors.' : '\nFull-stack catalog seeded: ' + COURSES.length + ' courses.');
  await pool.end();
  process.exit(failed ? 1 : 0);
}

main().catch(async (err) => {
  console.error(err);
  try { await pool.end(); } catch { }
  process.exit(1);
});

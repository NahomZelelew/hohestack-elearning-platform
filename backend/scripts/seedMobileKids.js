import { upsertCourse } from './seedHelper.js';
import { pool } from '../src/config/db.js';

const fx = (s) => s.trim().replaceAll('~~~', '```').replaceAll('§', '`').replaceAll('⟦', '${');

const MOBILE_CAT = {
  name: 'Mobile App Development',
  slug: 'mobile-app-development',
  description: 'Build cross-platform and native iOS/Android mobile apps with React Native, Flutter and Kotlin.',
};

const KIDS_CAT = {
  name: 'Kids Explorer',
  slug: 'kids-explorer',
  description: 'Fun, visual, bite-sized coding adventures for young creators ages 7–14.',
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
const les = (slug, title, minutes, body, { free = false, video_url = null, exercises = [], quiz = null } = {}) => ({
  slug,
  title,
  duration_minutes: minutes,
  is_free_preview: free,
  content_md: fx(body),
  video_url,
  exercises,
  quiz,
});
const mod = (title, ...lessons) => ({ title, lessons });
const ytSection = (items) =>
  [
    '## Recommended Free YouTube Study Guide',
    ...items.map((i) => '- [' + i.title + '](' + i.url + ') — ' + i.by + '. ' + i.note),
  ].join('\n');

const makeCourse = ({ slug, title, summary, description, audience, category, difficulty, featured = false, youtube, modules }) => {
  const section = ytSection(youtube);
  const primaryVideo = youtube?.find((y) => /watch\?v=|youtu\.be\//.test(y.url))?.url ?? null;
  return {
    slug,
    title,
    summary,
    description,
    thumbnail_url: null,
    audience,
    difficulty,
    status: 'published',
    is_featured: featured,
    category,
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

/* 1. React Native & Expo */
const reactNativeExpo = makeCourse({
  slug: 'react-native-expo',
  title: 'React Native & Expo',
  summary: 'Cross-platform iOS & Android apps with Expo Router, View/Text/FlatList, REST APIs and EAS builds.',
  description: 'Use your React and JavaScript skills to ship real Android and iOS mobile apps with Expo Router, native layouts, offline storage and cloud builds.',
  audience: 'adults',
  category: MOBILE_CAT,
  difficulty: 'intermediate',
  featured: true,
  youtube: [{ title: 'React Native Course for Beginners', url: 'https://youtube.com', by: 'JavaScript Mastery', note: 'Complete Expo Router and mobile UI walkthrough.' }],
  modules: [
    mod(
      'Expo Setup & Mobile Components',
      les('rn-core-components', 'View, Text, Pressable and StyleSheet', 15, String.raw`
React Native renders real native iOS and Android views—use §View§ instead of §div§ and §Text§ for every string.

~~~jsx
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function CourseCard({ title, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <Text style={styles.title}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 12, backgroundColor: '#18181b' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
~~~
`, { free: true }),
      les('rn-flatlist-scrolling', 'Performant Lists with FlatList', 15, String.raw`
Never render long arrays inside §ScrollView§—use §FlatList§ so off-screen rows are virtualized cleanly.
`, {
        exercises: [
          ex('Render a FlatList of lessons', String.raw`Use §<FlatList data={lessons} keyExtractor={(item) => item.id} renderItem={({ item }) => <Text>{item.title}</Text>} />§.`, 'javascript',
            String.raw`import { FlatList, Text } from 'react-native';

export function LessonList({ lessons }) {
  // return FlatList
}`,
            String.raw`import { FlatList, Text } from 'react-native';

export function LessonList({ lessons }) {
  return <FlatList data={lessons} keyExtractor={(item) => item.id} renderItem={({ item }) => <Text>{item.title}</Text>} />;
}`,
            [t('Uses FlatList', 'contains', '<FlatList'), t('Sets keyExtractor', 'contains', 'keyExtractor'), t('Sets renderItem', 'contains', 'renderItem')]
          ),
        ],
      })
    ),
    mod(
      'Navigation & Mobile APIs',
      les('rn-expo-router', 'File-Based Navigation with Expo Router', 15, String.raw`
Create screens inside §app/index.jsx§ and §app/course/[slug].jsx§ using §Link§ and §useLocalSearchParams()§.
`),
      les('rn-fetch-asyncstorage', 'Fetching Backend APIs & AsyncStorage', 15, String.raw`
Persist JWT tokens or offline bookmarks on device with §@react-native-async-storage/async-storage§.
`)
    ),
    mod(
      'Native Features & App Store Builds',
      les('rn-camera-notifications', 'Permissions, Camera and Push Notifications', 14, String.raw`
Always request runtime permissions via §expo-camera§ or §expo-notifications§ before accessing device hardware.
`),
      les('rn-eas-build', 'Building Android APKs & iOS IPAs with EAS', 14, String.raw`
Run §npx eas build --platform android --profile preview§ to generate an installable APK in the cloud.
`, {
        exercises: [
          ex('Create a StyleSheet object', String.raw`Use §StyleSheet.create({ container: { flex: 1, padding: 16 } })§.`, 'javascript',
            String.raw`import { StyleSheet } from 'react-native';

export const styles = {};`,
            String.raw`import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({ container: { flex: 1, padding: 16 } });`,
            [t('Calls StyleSheet.create', 'contains', 'StyleSheet.create('), t('Sets flex: 1', 'contains', 'flex: 1')]
          ),
        ],
        quiz: {
          title: 'React Native & Expo Check',
          passing_score: 70,
          questions: [
            q('Which component should wrap every text string in React Native?', ['<span>', '<p>', '<Text>', '<Label>'], 2, 'All text must be rendered inside a <Text> component.'),
            q('Which component virtualizes long scrollable lists on mobile?', ['ScrollView', 'FlatList', 'View', 'SafeAreaView'], 1, 'FlatList renders only visible rows for smooth 60fps scrolling.'),
            q('What is the default flexDirection in React Native?', ['row', 'column', 'grid', 'inline'], 1, 'React Native defaults to flexDirection: "column" for vertical mobile screens.'),
          ],
        },
      })
    ),
  ],
});
/* 2. Flutter & Dart */
const flutterDart = makeCourse({
  slug: 'flutter-dart',
  title: 'Flutter & Dart',
  summary: 'Dart fundamentals, Stateless & Stateful widgets, Row/Column layouts, navigation and REST APIs.',
  description: 'Build fast, pixel-consistent mobile apps from a single Dart codebase using Flutter widgets, reactive state and HTTP networking.',
  audience: 'adults',
  category: MOBILE_CAT,
  difficulty: 'intermediate',
  youtube: [{ title: 'Flutter Course for Beginners – 37-hour Cross Platform App Development', url: 'https://youtube.com', by: 'freeCodeCamp.org', note: 'Comprehensive Dart and Flutter UI + API course.' }],
  modules: [
    mod(
      'Dart Essentials & Widget Tree',
      les('flutter-dart-basics', 'Dart Null Safety, Async/Await and Classes', 15, String.raw`
Dart is strongly typed with sound null safety (§String?§ vs §String§) and built-in §Future§ / §async§ support.

~~~dart
class Course {
  final String title;
  final int lessons;
  const Course({required this.title, required this.lessons});
}
~~~
`, { free: true }),
      les('flutter-stateless-stateful', 'StatelessWidget vs StatefulWidget', 15, String.raw`
In Flutter everything is a widget. Use §StatefulWidget§ with §setState(() { ... })§ whenever local UI state changes.
`, {
        exercises: [
          ex('Create a Dart Course class', String.raw`Define a Dart class §Course§ with §final String title;§ and a constructor §Course(this.title);§.`, 'dart',
            String.raw`class Course {
  // add field and constructor
}`,
            String.raw`class Course {
  final String title;
  Course(this.title);
}`,
            [t('Declares final String title', 'contains', 'final String title'), t('Defines Course constructor', 'contains', 'Course(this.title)')]
          ),
        ],
      })
    ),
    mod(
      'Layouts & Navigation',
      les('flutter-row-column-listview', 'Layouts with Row, Column, Expanded and ListView', 15, String.raw`
Compose screens by nesting §Column§ (vertical), §Row§ (horizontal), §Padding§ and §ListView.builder§.
`),
      les('flutter-navigator-routes', 'Screen Navigation with Navigator.push', 14, String.raw`
Navigate between screens with §Navigator.push(context, MaterialPageRoute(builder: (_) => DetailScreen()))§.
`)
    ),
    mod(
      'Networking & State Management',
      les('flutter-http-futurebuilder', 'Fetching JSON APIs with http & FutureBuilder', 15, String.raw`
Decode backend JSON responses with §dart:convert§ (§jsonDecode§) and render loading/error/data states cleanly.
`),
      les('flutter-provider-riverpod', 'Sharing App State Cleanly', 14, String.raw`
Lift shared authentication and cart state out of widgets using Provider or Riverpod.
`, {
        exercises: [
          ex('Build a centered Text widget', String.raw`Return §Center(child: Text('Hello HoheStack'))§ inside §build§.`, 'dart',
            String.raw`import 'package:flutter/material.dart';

class Welcome extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container();
  }
}`,
            String.raw`import 'package:flutter/material.dart';

class Welcome extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Center(child: Text('Hello HoheStack'));
  }
}`,
            [t('Uses Center widget', 'contains', 'Center('), t('Uses Text widget', 'contains', 'Text(')]
          ),
        ],
        quiz: {
          title: 'Flutter & Dart Check',
          passing_score: 70,
          questions: [
            q('Which method triggers a UI rebuild inside a Flutter StatefulWidget?', ['render()', 'setState()', 'update()', 'refresh()'], 1, 'Calling setState() marks the widget dirty so Flutter rebuilds it.'),
            q('Which widget arranges children vertically?', ['Row', 'Column', 'Stack', 'Align'], 1, 'Column stacks widgets vertically; Row arranges them horizontally.'),
            q('What does String? mean in Dart?', ['An array of strings', 'A nullable String that can hold null', 'A private string', 'A constant string'], 1, 'The ? suffix marks a type as nullable under Dart sound null safety.'),
          ],
        },
      })
    ),
  ],
});

/* 3. Kotlin & Jetpack Compose */
const kotlinCompose = makeCourse({
  slug: 'kotlin-jetpack-compose',
  title: 'Kotlin & Jetpack Compose',
  summary: 'Modern Android development with Kotlin null safety, coroutines, @Composable UI and Material 3.',
  description: 'Build native Android apps the modern declarative way using Kotlin, Jetpack Compose @Composable functions, remember state and ViewModel.',
  audience: 'adults',
  category: MOBILE_CAT,
  difficulty: 'intermediate',
  youtube: [{ title: 'Jetpack Compose Crash Course for Android', url: 'https://youtube.com', by: 'Philipp Lackner', note: 'Practical Android UI, state management and Material 3 components.' }],
  modules: [
    mod(
      'Modern Kotlin Foundations',
      les('kotlin-null-safety-collections', 'val/var, Null Safety and Data Classes', 15, String.raw`
Kotlin eliminates NullPointerExceptions at compile time with safe calls (§user?.name§) and Elvis defaults (§?: "Guest"§).

~~~kotlin
data class Lesson(val id: Int, val title: String, val minutes: Int)

val lessons = listOf(Lesson(1, "Intro", 10), Lesson(2, "Compose", 15))
val total = lessons.sumOf { it.minutes }
~~~
`, { free: true }),
      les('kotlin-coroutines-flow', 'Async Concurrency with Coroutines & Flow', 15, String.raw`
Run network and database calls off the Android main thread using §suspend§ functions and §viewModelScope.launch§.
`)
    ),
    mod(
      'Declarative UI with Jetpack Compose',
      les('compose-composable-layouts', '@Composable Functions, Column, Row and LazyColumn', 16, String.raw`
Jetpack Compose replaces XML layouts with pure Kotlin §@Composable§ functions.

~~~kotlin
@Composable
fun GreetingCard(name: String) {
    Column(modifier = Modifier.padding(16.dp)) {
        Text(text = "Welcome, $name", style = MaterialTheme.typography.headlineSmall)
    }
}
~~~
`, {
        exercises: [
          ex('Write a Kotlin data class', String.raw`Declare §data class Course(val slug: String, val title: String)§.`, 'kotlin',
            String.raw`// declare Course data class`,
            String.raw`data class Course(val slug: String, val title: String)`,
            [t('Uses data class', 'contains', 'data class Course'), t('Has slug and title', 'regex', 'slug[\\s\(\S\)]*title')]
          ),
        ],
      }),
      les('compose-state-remember', 'State Hoisting with remember & mutableStateOf', 15, String.raw`
Keep UI state reactive across recompositions using §var count by remember { mutableStateOf(0) }§.
`)
    ),
    mod(
      'Architecture & Android Networking',
      les('compose-viewmodel-retrofit', 'ViewModel & Retrofit REST APIs', 15, String.raw`
Expose immutable §StateFlow§ from your §ViewModel§ so screen rotations never lose loaded data.
`),
      les('compose-navigation-release', 'Compose Navigation & Signed Release Bundles', 14, String.raw`
Navigate screens with §NavHost§ and generate a signed Android App Bundle (§.aab§) for Google Play.
`, {
        exercises: [
          ex('Create a @Composable function', String.raw`Write a §@Composable fun TitleText(label: String)§ calling §Text(text = label)§.`, 'kotlin',
            String.raw`// write composable`,
            String.raw`@Composable
fun TitleText(label: String) {
    Text(text = label)
}`,
            [t('Uses @Composable', 'contains', '@Composable'), t('Calls Text(', 'contains', 'Text(')]
          ),
        ],
        quiz: {
          title: 'Kotlin & Jetpack Compose Check',
          passing_score: 70,
          questions: [
            q('Which annotation marks a UI function in Jetpack Compose?', ['@UI', '@Composable', '@Widget', '@View'], 1, '@Composable tells the Compose compiler to track state and emit UI.'),
            q('Which Compose component renders a scrollable vertical list efficiently?', ['Column', 'LazyColumn', 'Row', 'Box'], 1, 'LazyColumn composes only visible items on screen.'),
            q('What does ?: do in Kotlin?', ['Ternary operator', 'Elvis operator providing a fallback when the left side is null', 'Bitwise OR', 'Type cast'], 1, 'The Elvis operator returns a default value when an expression evaluates to null.'),
          ],
        },
      })
    ),
  ],
});
/* 4. Kids Logic & Coding Adventures */
const kidsLogic = makeCourse({
  slug: 'kids-logic-coding',
  title: 'Kids Logic & Coding Adventures',
  summary: 'Learn sequences, loops, if/else decisions and bug-hunting puzzles through fun everyday stories.',
  description: 'Start coding with zero experience! Discover how computers follow step-by-step instructions, repeat actions with loops and make smart choices.',
  audience: 'kids',
  category: KIDS_CAT,
  difficulty: 'beginner',
  featured: true,
  youtube: [{ title: 'Coding for Kids – Sequences, Loops & Conditionals', url: 'https://youtube.com', by: 'Code.org', note: 'Friendly animated introduction to algorithms, loops and debugging.' }],
  modules: [
    mod(
      'Step-by-Step Instructions',
      les('kids-algorithms-sequences', 'Giving Clear Steps Like a Robot Recipe', 10, String.raw`
A computer is like a super-fast robot that follows your instructions in exact order. That step-by-step recipe is called an **algorithm**!

~~~js
console.log("1. Get two slices of bread");
console.log("2. Spread honey");
console.log("3. Put slices together");
~~~
`, { free: true }),
      les('kids-debugging-puzzles', 'Becoming a Bug Detective', 10, String.raw`
When code does something silly, we call it a **bug**. Fixing bugs step by step is called **debugging**—every coder does it!
`)
    ),
    mod(
      'Loops & Smart Choices',
      les('kids-repeat-loops', 'Repeat Loops: Work Smarter, Not Harder', 10, String.raw`
Instead of writing §jump()§ ten times, a **loop** tells the computer: "Repeat this 10 times!"

~~~js
for (let step = 1; step <= 5; step++) {
  console.log("Rocket countdown:", step);
}
~~~
`, {
        exercises: [
          ex('Count to 5 with a loop', String.raw`Write a §for§ loop that runs 5 times and logs §step§ with §console.log§.`, 'javascript',
            String.raw`// write a loop that counts 1 to 5`,
            String.raw`for (let step = 1; step <= 5; step++) {
  console.log(step);
}`,
            [t('Uses a for loop', 'contains', 'for'), t('Logs output', 'contains', 'console.log')]
          ),
        ],
      }),
      les('kids-if-else-choices', 'If / Else Decisions: Smart Paths', 10, String.raw`
An §if / else§ block lets your game choose what happens next—like opening a treasure chest only if the player has a key!
`)
    ),
    mod(
      'Mini Story Challenge',
      les('kids-variables-score', 'Keeping Score with Variables', 10, String.raw`
A **variable** is a labeled box that remembers a number or word, like §let stars = 3;§.
`),
      les('kids-adventure-mission', 'Build Your Mini Robot Greeting', 10, String.raw`
Combine a variable and §console.log§ to welcome your robot explorer to HoheStack!
`, {
        quiz: {
          title: 'Kids Logic Adventure Quiz',
          passing_score: 70,
          questions: [
            q('What do we call a step-by-step recipe for a computer?', ['A monitor', 'An algorithm', 'A keyboard', 'A battery'], 1, 'An algorithm is a clear sequence of steps to solve a problem.'),
            q('What helps you repeat an action 10 times without typing it 10 times?', ['A loop', 'A comment', 'A bug', 'A screen'], 0, 'Loops repeat instructions automatically.'),
            q('What is a variable in coding?', ['A broken wire', 'A labeled box that stores a value', 'A mouse click', 'A video'], 1, 'Variables hold values like scores or player names.'),
          ],
        },
      })
    ),
  ],
});
/* 5. Kids Web Creator: HTML & CSS Fun */
const kidsWeb = makeCourse({
  slug: 'kids-web-creator',
  title: 'Kids Web Creator: HTML & CSS Fun',
  summary: 'Build your own colorful profile card and mini web page using easy HTML tags and CSS colors.',
  description: 'Create real web pages in minutes! Learn headings, paragraphs, buttons and bright CSS colors in a fun, easy-to-follow workshop.',
  audience: 'kids',
  category: KIDS_CAT,
  difficulty: 'beginner',
  youtube: [{ title: 'HTML & CSS for Kids – Build Your First Webpage', url: 'https://youtube.com', by: 'Programming with Mosh', note: 'Easy visual guide to HTML tags and styling.' }],
  modules: [
    mod(
      'Your First Web Tags',
      les('kids-html-headings-paragraphs', 'Big Headings and Paragraphs', 10, String.raw`
HTML tags are like building blocks: §<h1>§ makes a giant title and §<p>§ writes a story paragraph!

~~~html
<h1>Welcome to My Space Page!</h1>
<p>I love rockets, soccer, and coding games.</p>
~~~
`, { free: true }),
      les('kids-html-lists-buttons', 'Favorite Lists and Fun Buttons', 10, String.raw`
Use §<ul>§ and §<li>§ to list your top 3 hobbies, and §<button>§ to add a clickable button.
`)
    ),
    mod(
      'Painting with CSS Colors',
      les('kids-css-colors-borders', 'Colors, Rounded Corners and Badges', 10, String.raw`
CSS is the paint and stickers for your web page! Use §background§, §color§ and §border-radius§ to make cards pop.
`, {
        exercises: [
          ex('Make a colorful hero heading', String.raw`Write an §<h1>§ tag with your title and a §<p>§ tag below it.`, 'html',
            String.raw`<!-- add an h1 and a p tag -->`,
            String.raw`<h1>My Super Page</h1>
<p>Built by me on HoheStack!</p>`,
            [t('Has an <h1> tag', 'contains', '<h1'), t('Has a <p> tag', 'contains', '<p')]
          ),
        ],
      }),
      les('kids-css-emoji-card', 'Designing a Digital Trading Card', 10, String.raw`
Combine a bright background color, bold title and fun badge to design your own digital hero card.
`)
    ),
    mod(
      'Show & Tell Page',
      les('kids-web-links-images', 'Adding Safe Links & Alt Descriptions', 10, String.raw`
Always write a helpful §alt§ description on images so everyone knows what is in the picture.
`),
      les('kids-web-final-card', 'Your Complete Mini Homepage', 10, String.raw`
You now know the two core languages of every website on Earth: HTML for structure and CSS for style!
`, {
        quiz: {
          title: 'Kids Web Creator Quiz',
          passing_score: 70,
          questions: [
            q('Which HTML tag creates the biggest page heading?', ['<p>', '<h1>', '<button>', '<ul>'], 1, '<h1> is the main, largest heading on a web page.'),
            q('What is CSS used for on a web page?', ['Colors, fonts and layout styling', 'Turning off the computer', 'Saving passwords', 'Playing music'], 0, 'CSS styles how HTML elements look.'),
            q('Which CSS property makes rounded corners on a card?', ['border-radius', 'font-size', 'margin-top', 'color'], 0, 'border-radius curves the corners of a box.'),
          ],
        },
      })
    ),
  ],
});

/* 6. Kids Python Game Lab */
const kidsPython = makeCourse({
  slug: 'kids-python-game-lab',
  title: 'Kids Python Game Lab',
  summary: 'Code fun text games in Python using print(), variables, random numbers and secret guesses.',
  description: 'Write real Python code by building interactive mini-games: a Magic 8-Ball, a Dice Roller and a Secret Number Guessing Game.',
  audience: 'kids',
  category: KIDS_CAT,
  difficulty: 'intermediate',
  youtube: [{ title: 'Python for Kids – Fun Beginner Projects', url: 'https://youtube.com', by: 'Programming with Mosh', note: 'Step-by-step Python basics for young coders.' }],
  modules: [
    mod(
      'Talking to Python',
      les('kids-py-print-variables', 'print() Messages and Player Variables', 10, String.raw`
Python reads almost like English! Use §print()§ to show messages and variables to remember player stats.

~~~python
hero = "Maya"
coins = 10
print(f"Go {hero}! You collected {coins} gold coins!")
~~~
`, { free: true }),
      les('kids-py-math-dice', 'Python Calculator & Dice Math', 10, String.raw`
Python can calculate game scores in a blink using §+§, §-§, §*§ and §/§.
`)
    ),
    mod(
      'Random Surprises & Choices',
      les('kids-py-random-magic8', 'Magic 8-Ball with Python random', 10, String.raw`
Import §random§ so your game surprises players with different answers every time!

~~~python
import random

answers = ["Yes, definitely!", "Try again!", "Super lucky!"]
print(random.choice(answers))
~~~
`, {
        exercises: [
          ex('Create a greeting function in Python', String.raw`Write §welcome(player)§ returning §f"Hello, {player}!"§.`, 'python',
            String.raw`def welcome(player):
    pass`,
            String.raw`def welcome(player):
    return f"Hello, {player}!"`,
            [t('Defines welcome', 'contains', 'def welcome'), t('Returns greeting', 'contains', 'Hello')]
          ),
        ],
      }),
      les('kids-py-if-treasure', 'Treasure Door Choices with if / elif / else', 10, String.raw`
Use §if§, §elif§ and §else§ to reward players who pick the right secret door!
`)
    ),
    mod(
      'Secret Number Game',
      les('kids-py-while-loops', 'Keep Guessing with while Loops', 10, String.raw`
A §while§ loop keeps the game running until the player guesses the secret number!
`),
      les('kids-py-game-champion', 'Level Up: Your First Python Game', 10, String.raw`
Awesome job—you now know variables, lists, §random§, loops and functions in real Python!
`, {
        quiz: {
          title: 'Kids Python Game Lab Quiz',
          passing_score: 70,
          questions: [
            q('Which Python function displays text on the screen?', ['show()', 'print()', 'display()', 'write()'], 1, 'print() outputs messages to the console.'),
            q('Which module lets Python pick a random choice or number?', ['math', 'random', 'time', 'json'], 1, 'The random module provides randint() and choice().'),
            q('Which keyword starts a function in Python?', ['func', 'function', 'def', 'make'], 2, 'def defines a Python function.'),
          ],
        },
      })
    ),
  ],
});

/* Run */
const COURSES = [reactNativeExpo, flutterDart, kotlinCompose, kidsLogic, kidsWeb, kidsPython];

async function main() {
  for (const data of COURSES) {
    const r = await upsertCourse(data);
    console.log(
      (r.created ? 'created ' : 'updated ') +
        r.slug.padEnd(24) +
        `modules=${r.modules} lessons=${r.lessons} exercises=${r.exercises} quizzes=${r.quizzes}`
    );
  }
  console.log(`\nMobile & Kids catalog seeded: ${COURSES.length} courses.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  try { await pool.end(); } catch {}
  process.exit(1);
});

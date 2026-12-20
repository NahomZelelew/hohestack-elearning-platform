import { upsertCourse } from './seedHelper.js';
import { pool } from '../src/config/db.js';

const fx = (s) => s.trim().replaceAll('~~~', '```').replaceAll('§', '`').replaceAll('⟦', '${');

const CATEGORY = {
  name: 'AI Engineering & Cloud',
  slug: 'ai-engineering-cloud',
  description: 'From Python, Git and FastAPI to LLMs, Vector Databases, RAG, LangGraph Agents and Docker deployment.',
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

const course = ({ slug, title, summary, description, difficulty, featured = false, youtube, modules }) => {
  const section = ytSection(youtube);
  const primaryVideo = youtube?.find((y) => /watch\?v=|youtu\.be\//.test(y.url))?.url ?? null;
  return {
    slug,
    title,
    summary,
    description,
    thumbnail_url: null,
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

/* 1. Python */
const python = course({
  slug: 'python',
  title: 'Python',
  summary: 'Data structures, functions, OOP, virtual environments, JSON and clean Pythonic automation.',
  description: 'Learn practical Python from scratch for backend engineering and AI: lists, dicts, comprehensions, dataclasses, virtual environments and HTTP APIs.',
  difficulty: 'beginner',
  featured: true,
  youtube: [{ title: 'Python Full Course for Beginners', url: 'https://youtube.com', by: 'Programming with Mosh', note: 'Complete Python fundamentals.' }],
  modules: [
    mod(
      'Python Core & Data Structures',
      les('python-syntax-collections', 'Lists, Dicts and Comprehensions', 15, String.raw`
Python gives you expressive built-in collections out of the box.

| Structure | Syntax | Best for |
|---|---|---|
| §list§ | §['html', 'css', 'python']§ | Ordered sequences |
| §dict§ | §{'slug': 'python'}§ | O(1) key-value lookup |
| §set§ | §{'ai', 'ml', 'rag'}§ | Unique membership |

~~~python
courses = [{"slug": "python", "minutes": 90, "published": True}, {"slug": "draft", "minutes": 30, "published": False}]
published = [c["slug"] for c in courses if c["published"]]
print(published)
~~~
`, { free: true }),
      les('python-functions-type-hints', 'Functions and Type Hints', 14, String.raw`
Type hints document inputs/outputs and power FastAPI and Pydantic.

~~~python
def average(nums: list[float]) -> float:
    return round(sum(nums) / len(nums), 2) if nums else 0.0
~~~
`, {
        exercises: [
          ex('Average passing scores', String.raw`Write §average_passing(scores, minimum=70)§ returning the mean of scores >= §minimum§ (or §0§ if empty).`, 'python',
            String.raw`def average_passing(scores, minimum=70):
    pass`,
            String.raw`def average_passing(scores, minimum=70):
    passed = [s for s in scores if s >= minimum]
    return sum(passed) / len(passed) if passed else 0`,
            [t('Defines average_passing', 'contains', 'def average_passing'), t('Uses sum()', 'contains', 'sum(')]
          ),
        ],
      })
    ),
    mod(
      'OOP & Virtual Environments',
      les('python-dataclasses', 'Dataclasses and Exceptions', 14, String.raw`
Use §@dataclass§ for clean models without boilerplate §__init__§.

~~~python
from dataclasses import dataclass

@dataclass
class Lesson:
    slug: str
    minutes: int
~~~
`),
      les('python-venv-json', 'Virtual Environments (.venv) and JSON', 14, String.raw`
Isolate dependencies per project with §python -m venv .venv§ and serialize data with §json.dumps§.

~~~python
import json
from pathlib import Path
Path("data.json").write_text(json.dumps({"ok": True}, indent=2), encoding="utf-8")
~~~
`, {
        exercises: [
          ex('Save JSON with pathlib', String.raw`Write §write_json(filepath, payload)§ using §Path§ and §json.dumps§.`, 'python',
            String.raw`import json
from pathlib import Path

def write_json(filepath: str, payload: dict) -> None:
    pass`,
            String.raw`import json
from pathlib import Path

def write_json(filepath: str, payload: dict) -> None:
    Path(filepath).write_text(json.dumps(payload, indent=2), encoding="utf-8")`,
            [t('Uses Path', 'contains', 'Path('), t('Uses json.dumps', 'contains', 'json.dumps(')]
          ),
        ],
        quiz: {
          title: 'Python Foundations Check',
          passing_score: 70,
          questions: [
            q('Which collection provides O(1) key-value lookup?', ['list', 'tuple', 'dict', 'set'], 2, 'Dictionaries use hash tables for O(1) average lookup.'),
            q('Why create a .venv per project?', ['Faster CPU', 'Isolates package versions per project', 'Required syntax', 'Replaces Git'], 1, 'Virtual environments prevent version conflicts.'),
            q('Which decorator generates __init__ and __repr__ automatically?', ['@staticmethod', '@dataclass', '@property', '@classmethod'], 1, '@dataclass removes boilerplate methods.'),
          ],
        },
      })
    ),
    mod(
      'HTTP & CLI Automation',
      les('python-httpx-apis', 'Calling REST APIs with httpx', 14, String.raw`
Always set timeouts and call §raise_for_status()§ when calling external APIs.

~~~python
import httpx
with httpx.Client(timeout=10.0) as client:
    r = client.get("https://github.com")
    r.raise_for_status()
~~~
`),
      les('python-cli-argparse', 'Building CLI Scripts with argparse', 14, String.raw`
Python's built-in §argparse§ turns scripts into command-line tools with §--help§ flags.
`)
    ),
  ],
});
/* 2. Git, GitHub, Linux & APIs */
const gitLinuxApis = course({
  slug: 'git-github-linux-apis',
  title: 'Git, GitHub, Linux & APIs',
  summary: 'Linux command line, Git branching & pull requests, HTTP/REST fundamentals and cURL workflows.',
  description: 'Master the everyday engineering toolbelt: navigating Linux servers, managing code safely with Git and GitHub pull requests, and inspecting HTTP APIs with cURL.',
  difficulty: 'beginner',
  youtube: [{ title: 'Git and GitHub for Beginners - Crash Course', url: 'https://youtube.com', by: 'freeCodeCamp.org', note: 'Practical Git commits, branches and pull requests.' }],
  modules: [
    mod(
      'Linux Terminal Essentials',
      les('linux-cli-navigation', 'Files, Pipes, grep and Permissions', 14, String.raw`
Cloud servers run Linux. Mastering core CLI commands lets you inspect logs and debug deployments fast.

| Command | Job |
|---|---|
| §pwd§, §ls -la§, §cd§ | Current directory, hidden files, move |
| §tail -f app.log§ | Stream live server logs |
| §grep -rn "ERROR" logs/§ | Search recursively across logs |
| §chmod +x deploy.sh§ | Make a script executable |

~~~bash
cat access.log | grep " 500 " | tail -n 20
~~~
`, { free: true }),
      les('linux-ssh-processes', 'SSH Keys, Ports and Environment Variables', 13, String.raw`
Connect to remote Linux servers securely with Ed25519 SSH keys rather than password login.

~~~bash
ssh-keygen -t ed25519 -C "you@example.com"
ss -tulpn
~~~
`)
    ),
    mod(
      'Git & GitHub Collaboration',
      les('git-commits-branches', 'Commits, Branches and .gitignore', 15, String.raw`
Work on short-lived feature branches and always keep §.env§ and §node_modules/§ inside §.gitignore§.

~~~bash
git switch -c feat/rag-citations
git add src/rag.py
git commit -m "feat: include source citations in RAG responses"
~~~
`, {
        exercises: [
          ex('Create a clean .gitignore', String.raw`Write a §.gitignore§ ignoring §.env§, §.venv/§, §node_modules/§ and §__pycache__/§.`, 'bash',
            String.raw`# add ignored paths`,
            String.raw`.env
.venv/
node_modules/
__pycache__/`,
            [t('Ignores .env', 'contains', '.env'), t('Ignores .venv', 'contains', '.venv'), t('Ignores node_modules', 'contains', 'node_modules')]
          ),
        ],
      }),
      les('github-prs-actions', 'Pull Requests and GitHub Actions CI', 14, String.raw`
Automate automated tests on every pull request with GitHub Actions workflows.
`)
    ),
    mod(
      'HTTP & REST APIs in Practice',
      les('http-status-headers', 'HTTP Methods, Headers and Status Codes', 14, String.raw`

| Status | Meaning |
|---|---|
| §200 OK§ / §201 Created§ | Success / resource created |
| §401 Unauthorized§ | Missing or expired token |
| §403 Forbidden§ | Authenticated, but lacking permission |
| §429 Too Many Requests§ | Rate limit exceeded |
`),
      les('testing-apis-curl', 'Debugging APIs with cURL', 13, String.raw`
Test JSON endpoints directly from Linux or Git Bash with §curl§.

~~~bash
curl -X POST http://localhost:5000/api/v1/reports -H "Content-Type: application/json" -d '{"reason":"Bug"}'
~~~
`, {
        exercises: [
          ex('Send a POST with cURL', String.raw`Write a §curl§ POST command to §http://localhost:8000/items§ with §Content-Type: application/json§.`, 'bash',
            String.raw`# write curl command`,
            String.raw`curl -X POST http://localhost:8000/items -H "Content-Type: application/json" -d '{"name":"test"}'`,
            [t('Uses curl', 'contains', 'curl'), t('Uses POST', 'contains', 'POST'), t('Sets JSON header', 'contains', 'application/json')]
          ),
        ],
        quiz: {
          title: 'Git, Linux & HTTP Check',
          passing_score: 70,
          questions: [
            q('Which Git command creates and switches to a new branch?', ['git clone -b', 'git switch -c feat/login', 'git init', 'git merge'], 1, 'git switch -c creates and checks out the branch.'),
            q('Which HTTP status means authenticated but lacking permission?', ['401', '403', '404', '422'], 1, '403 Forbidden means permission is denied.'),
            q('Which Linux command streams a growing log file live?', ['cat app.log', 'tail -f app.log', 'chmod app.log', 'pwd'], 1, 'tail -f follows appended lines in real time.'),
          ],
        },
      })
    ),
  ],
});

/* 3. Python Backend Development (FastAPI) */
const fastapi = course({
  slug: 'python-fastapi',
  title: 'Python Backend Development (FastAPI)',
  summary: 'Async REST APIs, Pydantic v2 validation, dependency injection and streaming AI responses.',
  description: 'Build high-speed Python APIs for AI and web backends using FastAPI: automatic Swagger docs, Pydantic v2 schemas, async endpoints and dependency injection.',
  difficulty: 'intermediate',
  featured: true,
  youtube: [{ title: 'FastAPI Course for Beginners', url: 'https://youtube.com', by: 'freeCodeCamp.org', note: 'Complete FastAPI routing, Pydantic and database tutorial.' }],
  modules: [
    mod(
      'FastAPI & Pydantic v2',
      les('fastapi-routes-openapi', 'Async Endpoints and Swagger Docs', 15, String.raw`
FastAPI uses Python type hints to validate JSON and auto-generate interactive docs at §/docs§.

~~~python
from fastapi import FastAPI

app = FastAPI()

@app.get("/health")
async def health():
    return {"status": "ok"}
~~~
`, { free: true }),
      les('fastapi-pydantic-schemas', 'Request & Response Validation with Pydantic', 15, String.raw`
Pydantic validates incoming payloads and returns structured §422§ errors when fields fail validation.

~~~python
from pydantic import BaseModel, Field

class PromptRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=4000)
    temperature: float = Field(default=0.2, ge=0.0, le=1.0)
~~~
`, {
        exercises: [
          ex('Define a Pydantic model', String.raw`Create §LessonCreate(BaseModel)§ with §title: str§ (§min_length=3§) and §minutes: int§ (§gt=0§).`, 'python',
            String.raw`from pydantic import BaseModel, Field

class LessonCreate(BaseModel):
    pass`,
            String.raw`from pydantic import BaseModel, Field

class LessonCreate(BaseModel):
    title: str = Field(min_length=3)
    minutes: int = Field(gt=0)`,
            [t('Inherits BaseModel', 'contains', 'BaseModel'), t('Validates min_length=3', 'contains', 'min_length=3'), t('Validates gt=0', 'contains', 'gt=0')]
          ),
        ],
      })
    ),
    mod(
      'Dependency Injection & Streaming',
      les('fastapi-depends-auth', 'Dependency Injection with Depends()', 15, String.raw`
Use §Depends()§ to inject authenticated users and database sessions cleanly into route handlers.
`),
      les('fastapi-streaming', 'Streaming AI Tokens with StreamingResponse', 15, String.raw`
Stream LLM chunks live to the browser using §StreamingResponse§ so users never wait on a blank spinner.
`)
    ),
    mod(
      'Database Lifespan & Testing',
      les('fastapi-lifespan-db', 'Async Database Pools with lifespan', 15, String.raw`
Open and close connection pools cleanly inside FastAPI's §@asynccontextmanager§ lifespan handler.
`),
      les('fastapi-testclient', 'Testing Endpoints with TestClient', 14, String.raw`
Test routes synchronously with §from fastapi.testclient import TestClient§.
`, {
        exercises: [
          ex('Create a FastAPI GET endpoint', String.raw`Add a §@app.get("/status")§ async endpoint returning §{"ok": True}§.`, 'python',
            String.raw`from fastapi import FastAPI
app = FastAPI()`,
            String.raw`from fastapi import FastAPI
app = FastAPI()

@app.get("/status")
async def status():
    return {"ok": True}`,
            [t('Uses @app.get("/status")', 'contains', '@app.get("/status")'), t('Returns ok: True', 'contains', '"ok": True')]
          ),
        ],
        quiz: {
          title: 'FastAPI Engineering Check',
          passing_score: 70,
          questions: [
            q('Where does FastAPI serve interactive Swagger docs by default?', ['/swagger', '/docs', '/api', '/admin'], 1, 'FastAPI serves Swagger UI at /docs.'),
            q('Which HTTP status code is returned when Pydantic validation fails?', ['400', '401', '422', '500'], 2, '422 Unprocessable Entity is returned on schema validation errors.'),
            q('Which FastAPI helper injects shared auth or DB dependencies?', ['Inject()', 'Depends()', 'Use()', 'Provide()'], 1, 'Depends() resolves per-request dependencies cleanly.'),
          ],
        },
      })
    ),
  ],
});
/* 4. AI & Machine Learning Fundamentals */
const aiMl = course({
  slug: 'ai-ml-fundamentals',
  title: 'AI & Machine Learning Fundamentals',
  summary: 'NumPy, Pandas, supervised vs unsupervised learning, train/test splits and model evaluation.',
  description: 'Build rock-solid intuition for how machine learning models learn from data, avoid overfitting and measure real-world accuracy.',
  difficulty: 'beginner',
  youtube: [{ title: 'Machine Learning for Everybody – Full Course', url: 'https://youtube.com', by: 'freeCodeCamp.org', note: 'Visual explanations of supervised learning, classification and regression.' }],
  modules: [
    mod(
      'Data Foundations with NumPy & Pandas',
      les('ml-numpy-vectors', 'Tensors, Vectors and Dot Products in NumPy', 15, String.raw`
Every AI model—from linear regression to GPT—operates on multi-dimensional arrays and dot products.

~~~python
import numpy as np

student = np.array([12.0, 8.0])
weights = np.array([0.4, 0.7])
print("Readiness:", np.dot(student, weights))
~~~
`, { free: true }),
      les('ml-pandas-cleaning', 'Cleaning Datasets with Pandas', 15, String.raw`
Handle missing values and inspect distributions with §df.fillna()§ and §df.describe()§ before training.
`)
    ),
    mod(
      'Supervised Learning Workflows',
      les('ml-train-test-split', 'Train/Test Splits and Overfitting', 15, String.raw`
Always evaluate models on unseen test data so you catch **overfitting** early.

| Symptom | Diagnosis | Fix |
|---|---|---|
| High train accuracy, low test accuracy | Overfitting | Regularization, more data, simpler model |
| Low train & low test accuracy | Underfitting | Better features, higher-capacity model |
`),
      les('ml-scikit-learn', 'Classification & Regression with scikit-learn', 16, String.raw`
§scikit-learn§ uses a uniform §fit()§ → §predict()§ workflow across algorithms.

~~~python
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
clf = RandomForestClassifier(random_state=42).fit(X_train, y_train)
~~~
`, {
        exercises: [
          ex('Split dataset into train and test', String.raw`Call §train_test_split(X, y, test_size=0.2, random_state=42)§.`, 'python',
            String.raw`from sklearn.model_selection import train_test_split

X = [[1], [2], [3], [4], [5]]
y = [0, 0, 1, 1, 1]`,
            String.raw`from sklearn.model_selection import train_test_split

X = [[1], [2], [3], [4], [5]]
y = [0, 0, 1, 1, 1]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)`,
            [t('Calls train_test_split', 'contains', 'train_test_split('), t('Uses test_size=0.2', 'contains', 'test_size=0.2'), t('Uses random_state=42', 'contains', 'random_state=42')]
          ),
        ],
      })
    ),
    mod(
      'Evaluation Metrics & Neural Intuition',
      les('ml-precision-recall', 'Precision, Recall and F1 Score', 14, String.raw`
When classes are imbalanced, inspect **Precision** (§TP / (TP + FP)§) and **Recall** (§TP / (TP + FN)§) rather than raw accuracy.
`),
      les('ml-neural-networks', 'From Linear Layers to Neural Networks', 15, String.raw`
Neural networks stack matrix multiplications with non-linear activations (ReLU, GELU) and learn weights via backpropagation.
`, {
        exercises: [
          ex('Compute dot product with NumPy', String.raw`Write §similarity(a, b)§ returning §float(np.dot(a, b))§.`, 'python',
            String.raw`import numpy as np

def similarity(a, b) -> float:
    pass`,
            String.raw`import numpy as np

def similarity(a, b) -> float:
    return float(np.dot(a, b))`,
            [t('Uses np.dot', 'contains', 'np.dot(')]
          ),
        ],
        quiz: {
          title: 'AI & ML Fundamentals Check',
          passing_score: 70,
          questions: [
            q('99% train accuracy but 58% test accuracy indicates:', ['Underfitting', 'Overfitting', 'Normalization', 'Batching'], 1, 'Overfitting occurs when a model memorizes training noise rather than generalizing.'),
            q('Which metric measures how many actual positives were caught?', ['Recall', 'Precision', 'MSE', 'Epoch'], 0, 'Recall = TP / (TP + FN).'),
            q('Why hold out a test set?', ['Faster training', 'Measure unbiased generalization on unseen data', 'Smaller file size', 'Avoid Python'], 1, 'The test set measures true out-of-sample performance.'),
          ],
        },
      })
    ),
  ],
});
/* 5. LLMs Fundamentals & Prompt Engineering */
const llmPrompts = course({
  slug: 'llms-prompt-engineering',
  title: 'LLMs Fundamentals & Prompt Engineering',
  summary: 'Tokens, context windows, temperature, few-shot prompting and structured JSON outputs.',
  description: 'Understand how Large Language Models predict tokens and master reliable prompt patterns—few-shot examples, chain-of-thought and strict JSON schemas.',
  difficulty: 'beginner',
  featured: true,
  youtube: [{ title: 'Intro to Large Language Models', url: 'https://youtube.com', by: 'Andrej Karpathy', note: 'Clear mental model of how LLMs are trained and prompted.' }],
  modules: [
    mod(
      'How LLMs Work',
      les('llm-tokens-temperature', 'Tokens, Context Windows and Temperature', 15, String.raw`
LLMs split text into **tokens** (~3/4 of a word) and predict next-token probabilities. Use §temperature=0.0–0.2§ for factual/code tasks.
`, { free: true }),
      les('llm-system-user-roles', 'System, User and Assistant Message Roles', 14, String.raw`
Keep behavior rules in the §system§ message and user data in the §user§ message so instructions stay separated.
`)
    ),
    mod(
      'Production Prompt Patterns',
      les('llm-few-shot-cot', 'Few-Shot and Chain-of-Thought Prompting', 15, String.raw`
Provide 2–3 concrete input-output examples (**few-shot**) when classification or formatting rules need high accuracy.
`, {
        exercises: [
          ex('Build a few-shot prompt', String.raw`Write §build_prompt(ticket)§ containing at least two labeled examples (BUG / FEATURE) and ending with §ticket§.`, 'python',
            String.raw`def build_prompt(ticket: str) -> str:
    pass`,
            String.raw`def build_prompt(ticket: str) -> str:
    return f"Classify BUG or FEATURE.\nCrash -> BUG\nDark mode -> FEATURE\n{ticket} ->"`,
            [t('Defines build_prompt', 'contains', 'def build_prompt'), t('Uses ticket', 'contains', '{ticket}')]
          ),
        ],
      }),
      les('llm-json-outputs', 'Enforcing Structured JSON Outputs', 15, String.raw`
Instruct the model to output strict JSON and validate the parsed dictionary with Pydantic before trusting it.
`)
    ),
    mod(
      'Safety & Evals',
      les('llm-hallucinations-injection', 'Preventing Hallucinations and Prompt Injection', 14, String.raw`
Allow the model to abstain ("I do not know based on the provided context") and wrap untrusted text in XML tags.
`),
      les('llm-golden-evals', 'Building Golden Evaluation Suites', 14, String.raw`
Score prompt changes against a fixed 20-case golden dataset before shipping to production.
`, {
        exercises: [
          ex('Wrap user text in XML tags', String.raw`Write §wrap_input(text)§ returning §f"<user_input>{text}</user_input>"§.`, 'python',
            String.raw`def wrap_input(text: str) -> str:
    pass`,
            String.raw`def wrap_input(text: str) -> str:
    return f"<user_input>{text}</user_input>"`,
            [t('Wraps in <user_input>', 'contains', '<user_input>')]
          ),
        ],
        quiz: {
          title: 'LLMs & Prompt Engineering Check',
          passing_score: 70,
          questions: [
            q('Best temperature for deterministic JSON extraction?', ['0.0 to 0.2', '0.9', '1.5', '2.0'], 0, 'Low temperature yields deterministic, repeatable outputs.'),
            q('What is few-shot prompting?', ['Pretraining', 'Including input-output examples in the prompt', 'Lowering max_tokens', 'Deleting system prompt'], 1, 'Examples demonstrate exact format and edge cases.'),
            q('How do you reduce hallucinations in Q&A?', ['Raise temperature', 'Permit abstaining when context lacks the answer', 'Remove system rules', 'Ignore outputs'], 1, 'Allowing abstention stops fabricated guesses.'),
          ],
        },
      })
    ),
  ],
});

/* 6. LLM APIs & Hugging Face */
const llmApisHf = course({
  slug: 'llm-apis-hugging-face',
  title: 'LLM APIs & Hugging Face',
  summary: 'Chat completions, streaming, tool/function calling, Hugging Face Transformers and Inference APIs.',
  description: 'Connect Python apps to Groq, OpenAI, Anthropic and open-weight Hugging Face models with streaming and tool calling.',
  difficulty: 'intermediate',
  youtube: [{ title: 'Hugging Face Course – NLP & Transformers', url: 'https://youtube.com', by: 'Hugging Face', note: 'Hands-on guide to pipelines, tokenizers and open models.' }],
  modules: [
    mod(
      'Chat Completions & Streaming',
      les('llm-api-chat-completions', 'Calling OpenAI-Compatible Chat APIs', 15, String.raw`
Groq, OpenAI, Together and Ollama all share the standard §chat.completions.create()§ interface.

~~~python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["GROQ_API_KEY"], base_url="https://groq.com")
res = client.chat.completions.create(
    model="openai/gpt-oss-20b",
    messages=[{"role": "user", "content": "Explain HTTP 429 in one sentence."}],
)
print(res.choices[0].message.content)
~~~
`, { free: true }),
      les('llm-api-streaming-retries', 'Streaming Tokens & Exponential Backoff', 15, String.raw`
Pass §stream=True§ for low time-to-first-token and retry §429 RateLimitError§ with exponential backoff.
`)
    ),
    mod(
      'Tool & Function Calling',
      les('llm-tool-calling', 'Giving LLMs Python Tools', 16, String.raw`
Define JSON tool schemas so the model can request live database lookups or calculator calls instead of guessing.
`, {
        exercises: [
          ex('Define a tool schema dict', String.raw`Create a dict §weather_tool§ with §"type": "function"§ and §"function": {"name": "get_weather", "parameters": {"type": "object"}}§.`, 'python',
            String.raw`weather_tool = {}`,
            String.raw`weather_tool = {
    "type": "function",
    "function": {"name": "get_weather", "parameters": {"type": "object"}},
}`,
            [t('Sets type function', 'contains', '"function"'), t('Names get_weather', 'contains', 'get_weather')]
          ),
        ],
      }),
      les('llm-tool-execution-loop', 'Executing Tool Calls Safely', 15, String.raw`
Always validate tool arguments with Pydantic and never allow arbitrary SQL or shell execution from model arguments.
`)
    ),
    mod(
      'Hugging Face Ecosystem',
      les('hf-pipelines-models', 'Running Open Models with transformers.pipeline', 15, String.raw`
Hugging Face §pipeline()§ runs sentiment analysis, summarization and embeddings in three lines of Python.

~~~python
from transformers import pipeline

classifier = pipeline("sentiment-analysis")
print(classifier("HoheStack makes learning AI practical!"))
~~~
`),
      les('hf-inference-hub', 'Hugging Face Hub & Serverless Inference API', 14, String.raw`
Call hosted open-weight models via §huggingface_hub.InferenceClient§ without needing a local GPU.
`, {
        exercises: [
          ex('Create a sentiment pipeline', String.raw`Import §pipeline§ from §transformers§ and initialize §clf = pipeline("sentiment-analysis")§.`, 'python',
            String.raw`# initialize pipeline`,
            String.raw`from transformers import pipeline
clf = pipeline("sentiment-analysis")`,
            [t('Imports pipeline', 'contains', 'pipeline'), t('Uses sentiment-analysis', 'contains', 'sentiment-analysis')]
          ),
        ],
        quiz: {
          title: 'LLM APIs & Hugging Face Check',
          passing_score: 70,
          questions: [
            q('Why use stream=True on chat completions?', ['Lower token cost', 'Faster perceived response via immediate token chunks', 'Higher accuracy', 'Disables auth'], 1, 'Streaming sends tokens as they are generated.'),
            q('What does tool/function calling let an LLM do?', ['Train new weights', 'Request structured calls to external Python functions/APIs', 'Bypass rate limits', 'Store passwords'], 1, 'Tool calling outputs structured function names and arguments for your backend to execute.'),
            q('Which Hugging Face class calls hosted models without a local GPU?', ['InferenceClient', 'AutoTokenizer', 'Trainer', 'Dataset'], 0, 'InferenceClient sends requests to Hugging Face hosted endpoints.'),
          ],
        },
      })
    ),
  ],
});
/* 7. Embeddings & Vector Databases */
const embeddingsVectorDb = course({
  slug: 'embeddings-vector-db',
  title: 'Embeddings & Vector Databases',
  summary: 'Text embeddings, cosine similarity, chunking strategies and vector search with ChromaDB & pgvector.',
  description: 'Turn text into dense semantic vectors, measure similarity mathematically and index embeddings in ChromaDB and PostgreSQL pgvector for fast semantic search.',
  difficulty: 'intermediate',
  youtube: [{ title: 'Vector Databases Explained', url: 'https://youtube.com', by: 'IBM Technology', note: 'Clear visual guide to embeddings, vector indexes and similarity search.' }],
  modules: [
    mod(
      'Text Embeddings & Similarity',
      les('vec-embeddings-cosine', 'How Embeddings & Cosine Similarity Work', 15, String.raw`
An embedding model converts text into a list of numbers (e.g. 1,536 floats) where semantically similar sentences sit close together in vector space.

~~~python
import numpy as np

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))
~~~
`, { free: true }),
      les('vec-chunking-strategies', 'Document Chunking & Overlap Strategies', 15, String.raw`
Split long documents into 300–500 token chunks with 10–15% overlap so facts at chunk boundaries are never cut in half.
`, {
        exercises: [
          ex('Implement cosine similarity', String.raw`Write §cosine_sim(a, b)§ using §np.dot§ and §np.linalg.norm§.`, 'python',
            String.raw`import numpy as np

def cosine_sim(a, b) -> float:
    pass`,
            String.raw`import numpy as np

def cosine_sim(a, b) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))`,
            [t('Uses np.dot', 'contains', 'np.dot('), t('Uses np.linalg.norm', 'contains', 'np.linalg.norm(')]
          ),
        ],
      })
    ),
    mod(
      'Vector Databases in Practice',
      les('vec-chromadb-quickstart', 'Storing & Querying Vectors in ChromaDB', 15, String.raw`
ChromaDB runs locally in Python with zero external infrastructure and supports metadata filtering alongside vector search.

~~~python
import chromadb

client = chromadb.Client()
col = client.create_collection("hohestack_docs")
col.add(documents=["FastAPI uses Pydantic for validation"], ids=["doc1"])
results = col.query(query_texts=["How does FastAPI validate JSON?"], n_results=1)
print(results["documents"])
~~~
`),
      les('vec-pgvector-hnsw', 'Production Vector Search with pgvector & HNSW', 15, String.raw`
PostgreSQL's §pgvector§ extension stores §VECTOR(1536)§ columns right beside your relational tables using HNSW indexes.
`)
    ),
    mod(
      'Metadata Filtering & Hybrid Search',
      les('vec-metadata-filters', 'Combining Metadata Filters with Vector Search', 14, String.raw`
Always filter by tenant, course ID or user role *before* ranking similarity so users never retrieve private documents.
`),
      les('vec-hybrid-bm25', 'Hybrid Search: Keyword BM25 + Dense Vectors', 14, String.raw`
Combine exact keyword matching (BM25) with semantic embeddings so acronyms, error codes and concepts all rank accurately.
`, {
        exercises: [
          ex('Chunk text with overlap', String.raw`Write §chunk_text(text, size=200, overlap=40)§ returning a list of string slices.`, 'python',
            String.raw`def chunk_text(text: str, size: int = 200, overlap: int = 40) -> list[str]:
    pass`,
            String.raw`def chunk_text(text: str, size: int = 200, overlap: int = 40) -> list[str]:
    step = max(1, size - overlap)
    return [text[i:i + size] for i in range(0, len(text), step)]`,
            [t('Defines chunk_text', 'contains', 'def chunk_text'), t('Uses range step', 'contains', 'range(')]
          ),
        ],
        quiz: {
          title: 'Embeddings & Vector DB Check',
          passing_score: 70,
          questions: [
            q('Which similarity metric measures the angle between two embedding vectors?', ['Euclidean sum', 'Cosine similarity', 'Levenshtein distance', 'Hash modulo'], 1, 'Cosine similarity compares vector orientation regardless of magnitude.'),
            q('Why include overlap when chunking documents?', ['Reduce storage size', 'Preserve context across chunk boundaries', 'Speed up tokenization', 'Encrypt text'], 1, 'Overlap ensures sentences split across boundaries remain intact in at least one chunk.'),
            q('Why combine BM25 keyword search with vector search?', ['Lower RAM usage', 'Captures both exact terms/IDs and semantic meaning', 'Replaces databases', 'Avoids embeddings'], 1, 'Hybrid search handles exact keywords alongside conceptual queries.'),
          ],
        },
      })
    ),
  ],
});

/* 8. RAG Development */
const ragDev = course({
  slug: 'rag-development',
  title: 'RAG Development',
  summary: 'End-to-end Retrieval-Augmented Generation pipelines, reranking, citations and grounded Q&A.',
  description: 'Build production Retrieval-Augmented Generation systems that answer questions from your own PDFs, docs and databases with verifiable source citations.',
  difficulty: 'intermediate',
  featured: true,
  youtube: [{ title: 'RAG From Scratch – Full Course', url: 'https://youtube.com', by: 'freeCodeCamp.org', note: 'Complete walkthrough of indexing, retrieval, reranking and RAG generation.' }],
  modules: [
    mod(
      'RAG Architecture & Ingestion',
      les('rag-pipeline-overview', 'Ingestion, Indexing, Retrieval and Generation', 15, String.raw`
RAG grounds an LLM in your private knowledge base at query time without retraining model weights.

| Stage | Responsibility |
|---|---|
| 1. Ingest & Chunk | Parse Markdown/PDFs into clean, metadata-tagged chunks |
| 2. Embed & Index | Store embeddings in ChromaDB / pgvector |
| 3. Retrieve & Rerank | Fetch top-k chunks and rerank for precision |
| 4. Grounded Generation | Pass retrieved chunks in the prompt and cite sources |
`, { free: true }),
      les('rag-loaders-metadata', 'Document Loaders and Source Metadata', 15, String.raw`
Attach §source§, §page§ and §course_slug§ metadata to every chunk so your UI can render clickable citations.
`)
    ),
    mod(
      'Retrieval Quality & Reranking',
      les('rag-query-rewriting', 'Query Rewriting & Multi-Query Retrieval', 15, String.raw`
Short, ambiguous user questions retrieve poorly. Rewrite follow-up questions into standalone search queries first.
`),
      les('rag-cross-encoder-reranking', 'Two-Stage Retrieval with Cross-Encoder Rerankers', 15, String.raw`
Fetch top 20 candidates with fast vector search, then score the top 5 with a cross-encoder reranker for higher precision.
`, {
        exercises: [
          ex('Format retrieved chunks with citations', String.raw`Write §format_context(chunks)§ joining each dict §{"source": ..., "text": ...}§ as §"[source] text"§ separated by newlines.`, 'python',
            String.raw`def format_context(chunks: list[dict]) -> str:
    pass`,
            String.raw`def format_context(chunks: list[dict]) -> str:
    return "\n".join(f"[{c['source']}] {c['text']}" for c in chunks)`,
            [t('Defines format_context', 'contains', 'def format_context'), t('Formats source tag', 'contains', 'source')]
          ),
        ],
      })
    ),
    mod(
      'Grounded Answers & RAG Evaluation',
      les('rag-citation-grounding', 'Citation Grounding & Abstention Prompts', 15, String.raw`
Require the LLM to cite §[source]§ IDs inline and abstain whenever the retrieved context does not contain the answer.
`),
      les('rag-ragas-metrics', 'Measuring Faithfulness and Context Recall', 14, String.raw`
Evaluate RAG systems on **Context Recall** (did retrieval find the answer?) and **Faithfulness** (did the LLM stick strictly to the context?).
`, {
        exercises: [
          ex('Guard against empty retrieval', String.raw`Write §build_rag_prompt(question, context)§ returning §"NO_CONTEXT"§ when §context.strip()§ is empty, else including both §context§ and §question§.`, 'python',
            String.raw`def build_rag_prompt(question: str, context: str) -> str:
    pass`,
            String.raw`def build_rag_prompt(question: str, context: str) -> str:
    if not context.strip():
        return "NO_CONTEXT"
    return f"Context:\n{context}\n\nQuestion: {question}"`,
            [t('Checks empty context', 'contains', 'NO_CONTEXT'), t('Includes question', 'contains', '{question}')]
          ),
        ],
        quiz: {
          title: 'RAG Development Check',
          passing_score: 70,
          questions: [
            q('What problem does RAG solve without fine-tuning weights?', ['Faster GPU clock', 'Grounds LLM answers in up-to-date private documents', 'Compresses images', 'Replaces HTTP'], 1, 'RAG injects relevant external documents into the prompt at query time.'),
            q('Why use a two-stage retrieve-then-rerank pipeline?', ['Lower disk usage', 'Fast recall over many chunks followed by accurate scoring of top candidates', 'Avoids embeddings', 'Disables metadata'], 1, 'Rerankers score query-document pairs jointly for higher precision.'),
            q('Which metric checks whether the generated answer sticks strictly to retrieved context?', ['Faithfulness', 'Latency', 'BLEU', 'Perplexity'], 0, 'Faithfulness detects unsupported claims or hallucinations.'),
          ],
        },
      })
    ),
  ],
});
/* 9. AI Agents & LangGraph */
const aiAgentsLangGraph = course({
  slug: 'ai-agents-langgraph',
  title: 'AI Agents & LangGraph',
  summary: 'Tool-using ReAct agents, stateful LangGraph nodes & edges, memory checkpointers and human-in-the-loop.',
  description: 'Build reliable, controllable multi-step AI agents using LangGraph: typed graph state, conditional routing, tool execution loops and human-in-the-loop approvals.',
  difficulty: 'advanced',
  featured: true,
  youtube: [{ title: 'LangGraph Complete Course for Beginners', url: 'https://youtube.com', by: 'freeCodeCamp.org', note: 'Hands-on guide to LangGraph StateGraph, nodes, conditional edges and agents.' }],
  modules: [
    mod(
      'Agent Loops & StateGraph Foundations',
      les('agent-react-loop', 'Workflows vs Autonomous ReAct Agents', 15, String.raw`
A **workflow** follows fixed code paths; an **agent** lets an LLM dynamically choose tools, inspect observations and iterate until a goal is solved.

~~~python
from typing import TypedDict, Annotated
import operator

class AgentState(TypedDict):
    messages: Annotated[list[str], operator.add]
    steps: int
~~~
`, { free: true }),
      les('agent-nodes-and-edges', 'Building Nodes and Conditional Edges in LangGraph', 16, String.raw`
In LangGraph, **nodes** are Python functions that read and update state, while **conditional edges** route execution based on state.

~~~python
from langgraph.graph import StateGraph, START, END

def router(state: AgentState) -> str:
    return END if state["steps"] >= 3 else "agent"
~~~
`, {
        exercises: [
          ex('Write a LangGraph conditional router', String.raw`Write §route_step(state: dict) -> str§ returning §"end"§ when §state.get("done")§ is truthy, otherwise §"tools"§.`, 'python',
            String.raw`def route_step(state: dict) -> str:
    pass`,
            String.raw`def route_step(state: dict) -> str:
    return "end" if state.get("done") else "tools"`,
            [t('Defines route_step', 'contains', 'def route_step'), t('Returns end or tools', 'regex', '"end"[\\s\\S]*"tools"|"tools"[\\s\\S]*"end"')]
          ),
        ],
      })
    ),
    mod(
      'Tools, Memory & Human-in-the-Loop',
      les('agent-tool-node', 'Binding Python Tools & Handling Tool Errors', 15, String.raw`
Wrap tool calls in try/except and return clear error strings to the LLM so the agent can self-correct invalid arguments.
`),
      les('agent-checkpointers-hitl', 'Persistent Thread Memory & Human-in-the-Loop', 16, String.raw`
Attach a checkpointer (§MemorySaver§ or Postgres checkpointer) with a §thread_id§ to persist conversation state and pause before risky actions.
`)
    ),
    mod(
      'Multi-Agent Systems & Guardrails',
      les('agent-supervisor-pattern', 'Supervisor & Specialist Multi-Agent Routing', 15, String.raw`
Split complex tasks across focused specialist nodes (Researcher, Coder, Reviewer) coordinated by a lightweight supervisor router.
`),
      les('agent-recursion-limits', 'Step Caps, Cost Budgets and Tracing', 14, String.raw`
Always set §recursion_limit§ on §graph.invoke()§ so an agent can never enter an infinite tool loop.
`, {
        exercises: [
          ex('Enforce a max-steps guard', String.raw`Write §can_continue(steps: int, limit: int = 5) -> bool§ returning §True§ only when §steps < limit§.`, 'python',
            String.raw`def can_continue(steps: int, limit: int = 5) -> bool:
    pass`,
            String.raw`def can_continue(steps: int, limit: int = 5) -> bool:
    return steps < limit`,
            [t('Checks steps < limit', 'contains', 'steps < limit')]
          ),
        ],
        quiz: {
          title: 'AI Agents & LangGraph Check',
          passing_score: 70,
          questions: [
            q('What do conditional edges do in LangGraph?', ['Store vector embeddings', 'Route execution dynamically to the next node based on state', 'Install Python packages', 'Render HTML'], 1, 'Conditional edges inspect current graph state to pick the next node or END.'),
            q('Why set a recursion_limit when invoking an agent graph?', ['Increase token limit', 'Prevent infinite tool-calling loops and runaway API costs', 'Enable GPU', 'Compress JSON'], 1, 'A step/recursion cap stops cyclic agent loops safely.'),
            q('What enables multi-turn memory and human-in-the-loop pauses in LangGraph?', ['Checkpointers with thread_id', 'CSS variables', 'Static files', 'CORS headers'], 0, 'Checkpointers save state snapshots keyed by thread_id.'),
          ],
        },
      })
    ),
  ],
});

/* 10. Docker, Cloud & Deployment */
const dockerCloud = course({
  slug: 'docker-cloud-deployment',
  title: 'Docker, Cloud & Deployment',
  summary: 'Dockerfiles, multi-stage builds, Docker Compose, Nginx reverse proxy and production cloud deployment.',
  description: 'Package Node.js, FastAPI and React apps into reproducible Docker containers, orchestrate multi-service stacks with Docker Compose and deploy securely with HTTPS.',
  difficulty: 'intermediate',
  youtube: [{ title: 'Docker Tutorial for Beginners', url: 'https://youtube.com', by: 'TechWorld with Nana', note: 'Practical guide to images, containers, volumes, networks and Docker Compose.' }],
  modules: [
    mod(
      'Containers & Dockerfiles',
      les('docker-images-containers', 'Images, Layers and Production Dockerfiles', 15, String.raw`
A container packages your app and its exact runtime dependencies so it runs identically on your laptop and in the cloud.

~~~dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
~~~
`, { free: true }),
      les('docker-multistage-dockerignore', 'Multi-Stage Builds and .dockerignore', 14, String.raw`
Add §.env§, §.git§ and §node_modules§ to §.dockerignore§ so secrets never enter image layers.
`, {
        exercises: [
          ex('Write a Node.js Dockerfile', String.raw`Write a Dockerfile using §FROM node:20-alpine§, §WORKDIR /app§, §EXPOSE 5000§ and §CMD ["node", "src/server.js"]§.`, 'bash',
            String.raw`# write Dockerfile`,
            String.raw`FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 5000
CMD ["node", "src/server.js"]`,
            [t('Uses node:20-alpine', 'contains', 'node:20-alpine'), t('Sets WORKDIR /app', 'contains', 'WORKDIR /app'), t('Exposes 5000', 'contains', 'EXPOSE 5000')]
          ),
        ],
      })
    ),
    mod(
      'Docker Compose Stacks',
      les('docker-compose-services', 'Running App + MySQL + Redis with Docker Compose', 15, String.raw`
Define your entire multi-container architecture in §docker-compose.yml§ with persistent named volumes and healthchecks.
`),
      les('docker-networks-secrets', 'Container Networking and Runtime Secrets', 14, String.raw`
Containers on the same Compose network reach each other by service name (e.g. §DB_HOST=mysql§) without exposing database ports publicly.
`)
    ),
    mod(
      'Cloud Hosting, Nginx & HTTPS',
      les('cloud-nginx-reverse-proxy', 'Nginx Reverse Proxy and TLS Certificates', 15, String.raw`
Terminate HTTPS in Nginx (or Caddy/Cloudflare) and proxy §/api§ traffic cleanly to your Node or FastAPI container.
`),
      les('cloud-zero-downtime-checklist', 'Production Launch & Monitoring Checklist', 14, String.raw`
Before going live: verify §NODE_ENV=production§, §COOKIE_SECURE=true§, automated database backups and §/health§ uptime alerts.
`, {
        exercises: [
          ex('Create a .dockerignore file', String.raw`Write a §.dockerignore§ excluding §.env§, §.git§ and §node_modules§.`, 'bash',
            String.raw`# add exclusions`,
            String.raw`.env
.git
node_modules`,
            [t('Excludes .env', 'contains', '.env'), t('Excludes .git', 'contains', '.git'), t('Excludes node_modules', 'contains', 'node_modules')]
          ),
        ],
        quiz: {
          title: 'Docker & Cloud Deployment Check',
          passing_score: 70,
          questions: [
            q('Why copy package*.json and run npm ci BEFORE copying the rest of your source code?', ['Security requirement', 'Docker caches the dependency layer when source files change', 'Smaller image', 'Enables HTTPS'], 1, 'Layer caching avoids reinstalling npm packages on every code edit.'),
            q('Why include .env in .dockerignore?', ['Faster builds', 'Prevents baking secret credentials into Docker image layers', 'Required by Alpine', 'Fixes CORS'], 1, 'Secrets should be injected at runtime, never baked into images.'),
            q('How do services talk inside Docker Compose?', ['Hardcoded public IPs', 'By Compose service name over the internal network', 'FTP', 'LocalStorage'], 1, 'Docker Compose provides internal DNS resolution by service name.'),
          ],
        },
      })
    ),
  ],
});

/* Run */
const COURSES = [
  python,
  gitLinuxApis,
  fastapi,
  aiMl,
  llmPrompts,
  llmApisHf,
  embeddingsVectorDb,
  ragDev,
  aiAgentsLangGraph,
  dockerCloud,
];

async function main() {
  for (const data of COURSES) {
    const r = await upsertCourse(data);
    console.log(
      (r.created ? 'created ' : 'updated ') +
        r.slug.padEnd(26) +
        `modules=${r.modules} lessons=${r.lessons} exercises=${r.exercises} quizzes=${r.quizzes}`
    );
  }
  console.log(`\nAI & Cloud catalog seeded: ${COURSES.length} courses.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  try { await pool.end(); } catch { /* ignore */ }
  process.exit(1);
});

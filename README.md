# HoheStack

HoheStack is a full-stack interactive coding, AI, and mobile development learning platform built with React, Node.js, Express, and MySQL.

Rather than serving static tutorials, HoheStack embeds a live browser code runtime, an automated exercise grading engine, timed assessments, and a context-aware AI tutor directly inside every lesson. The platform serves two distinct audiences from a single codebase: young learners (ages 7 to 14) with story-driven quests and parental screen-time controls, and adult developers (ages 15+) following structured career roadmaps in Full-Stack Web, AI Engineering, and Mobile Development.

---

## What I Engineered

### 1. Client-Side Sandboxed Code Editor and Automated Grading

- **Zero Server Execution Risk:** Built a split-pane HTML, CSS, and JavaScript editor using CodeMirror paired with an isolated `sandbox="allow-scripts"` preview iframe. Omitting `allow-same-origin` ensures user-written scripts cannot read parent DOM state, `localStorage`, or authentication tokens.
- **Automated Test Runner:** Engineered an injected browser test harness that communicates via `postMessage` (verified by `event.source` and per-run `runId` tokens) to assert DOM elements, computed RGB styles, console logs, and async JavaScript return values with a 4-second infinite-loop timeout.

### 2. Dual-Track Learning and Server-Enforced Parental Controls

- **Adaptive Onboarding and Curriculum:** Separated the learner experience into **Kids Explorer** (story intros, age-calibrated hints, quest filtering) and **Adults / Pro** (zero-to-advanced technical tracks).
- **PIN and Email Verification Locks:** Daily screen-time limits run client-side while unlocking time extensions, changing age brackets, or exiting Kids Mode requires verifying a bcrypt-hashed Parent PIN or a single-use 6-digit email verification code stored as a SHA-256 hash.

### 3. Production Authentication and Session Security

- **Token Rotation and Reuse Detection:** Short-lived JWT access tokens live strictly in memory, backed by `HttpOnly` rotating refresh tokens stored as SHA-256 hashes in MySQL. Reusing a revoked refresh token immediately invalidates all active sessions for that account.
- **Timing-Safe Queries and Runtime Validation:** Login checks compare against a dummy bcrypt hash when an email is unknown to prevent user enumeration via response timing. Every request payload, query parameter, and environment variable is validated at runtime with Zod.

### 4. Role-Based Platform Studios (Student, Instructor, Admin)

- **Student Workspace:** Course catalog with search and category filtering, lesson progress tracking, automated coding exercises, timed quizzes (multiple-choice, true/false, short-answer), and a resume-learning shortcut.
- **Instructor Studio:** Full course lifecycle management (draft, publish, archive), drag-free module and lesson reordering, live Markdown preview editor, downloadable resource uploads, and custom exercise/quiz builders.
- **Admin Console:** Platform-wide KPI telemetry, user role and account status management, featured course curation, certificate revocation, and content moderation queues.

### 5. Stateless PDF Certificate Generation and Public Verification

- **In-Memory Binary Streaming:** Completion certificates are generated on the fly in memory using PDFKit and QRCode without writing temporary files to disk, keeping the API stateless and compatible with serverless deployments.
- **Public QR Verification:** Each certificate includes a unique verification code and scannable QR code linked to `/verify/:code`, allowing employers or institutions to confirm authenticity and revocation status without logging in.

### 6. Context-Aware AI Tutor with Guardrails

- **Socratic Assistance:** Integrated an AI tutor (supporting Groq and Gemini providers) that reads the current lesson title, exercise prompt, and the student's live code to explain errors and offer incremental hints instead of giving away full solutions.
- **Prompt Injection Boundaries:** Delimited student code and chat inputs inside strict XML tags with system-level refusal rules against instruction overrides.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios (with queued silent token refresh), CodeMirror, Three.js, Framer Motion
- **Backend:** Node.js, Express, MySQL (`mysql2/promise` connection pooling and `FOR UPDATE` row-level transactions), Zod, Bcrypt, Multer, PDFKit, QRCode, Resend API
- **Database:** Normalized MySQL 8.0+ relational schema (`users`, `roles`, `courses`, `categories`, `course_modules`, `lessons`, `enrollments`, `lesson_progress`, `exercises`, `exercise_submissions`, `quizzes`, `questions`, `quiz_attempts`, `quiz_answers`, `certificates`, `course_reviews`, `content_reports`)

---

## Repository Structure

```text
├── backend/
│   ├── database/          # Relational schema SQL and migrations
│   ├── scripts/           # Database bootstrap and curriculum seeders
│   ├── src/
│   │   ├── config/        # Zod environment validation and MySQL pool
│   │   ├── middleware/    # JWT auth, RBAC guards, rate limiters, error handler
│   │   ├── modules/       # Auth, Users, Catalog, Courses, Instructor, Quizzes, Certificates, AI, Admin
│   │   └── utils/         # Transactional emailer, token crypto, serializers
│   └── vercel.json
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/    # Sandboxed CodePlayground, AiTutorDrawer, Quiz and Exercise engines
    │   ├── context/       # Auth session state and persistent theme provider
    │   ├── layouts/       # Public, Auth, and Role-based Dashboard shells
    │   ├── lib/           # Axios interceptors and role routing
    │   └── pages/         # Catalog, LessonViewer, Student/Instructor/Admin Studios, Certificate Verification
    └── vercel.json
```

---

## Local Development Setup

### Prerequisites

- Node.js 18+
- MySQL 8.0+

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your MySQL credentials, a 32+ character `JWT_ACCESS_SECRET`, and API keys (`RESEND_API_KEY`, `GROQ_API_KEY`, or `GEMINI_API_KEY`).

Create the database tables and seed roles and starter courses:

```bash
npm run db:init
npm run seed:all
npm run dev
```

The API runs on `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The client runs on `http://localhost:5173` and connects to `http://localhost:5000/api/v1` (configurable via `VITE_API_URL` in `frontend/.env`).

---

## Production Deployment (Vercel)

Deploy the repository as two separate Vercel projects:

1. **Backend (`Root Directory: backend`)**
   - Configure environment variables: `NODE_ENV=production`, `CLIENT_URL`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `JWT_ACCESS_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `RESEND_API_KEY`, `MAIL_FROM`, and `GROQ_API_KEY` or `GEMINI_API_KEY`.
2. **Frontend (`Root Directory: frontend`)**
   - Configure environment variable: `VITE_API_URL=https://<your-backend-domain>.vercel.app/api/v1`.

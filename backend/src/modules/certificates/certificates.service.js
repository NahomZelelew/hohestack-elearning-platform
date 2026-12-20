import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { pool } from '../../config/db.js';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { recalculateCourseProgress } from './progress.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_CANDIDATES = [
  path.resolve(__dirname, '../../../../frontend/public/HoheStack_logo.jpeg'),
  path.resolve(__dirname, '../../../public/HoheStack_logo.jpeg'),
];
const LOGO_PATH = LOGO_CANDIDATES.find((p) => fs.existsSync(p)) || null;

const CERT_TITLES = {
  html: 'HTML Fundamentals for Web Development',
  css: 'CSS3 Styling & Responsive Web Design',
  javascript: 'Modern JavaScript & Asynchronous Programming',
  'react-js': 'React.js Component & Application Architecture',
  'node-js': 'Node.js Backend Systems & Runtime Engineering',
  'express-js': 'Express.js REST API Design & Security',
  mysql: 'MySQL Relational Database Design & SQL',
  mongodb: 'MongoDB Document Modeling & Aggregation',
  postgresql: 'PostgreSQL Advanced SQL & Data Engineering',
  python: 'Python Programming & Software Automation',
  'git-github-linux-apis': 'Git, GitHub, Linux & REST API Engineering',
  'python-fastapi': 'Python Backend Engineering with FastAPI',
  'ai-ml-fundamentals': 'Artificial Intelligence & Machine Learning Foundations',
  'llms-prompt-engineering': 'Large Language Models & Prompt Engineering',
  'llm-apis-hugging-face': 'LLM APIs, Tool Calling & Hugging Face Systems',
  'embeddings-vector-db': 'Embeddings & Vector Database Engineering',
  'rag-development': 'Retrieval-Augmented Generation (RAG) Engineering',
  'ai-agents-langgraph': 'Autonomous AI Agents & LangGraph Workflows',
  'docker-cloud-deployment': 'Docker Containerization & Cloud Deployment',
  'react-native-expo': 'Cross-Platform Mobile Development with React Native & Expo',
  'flutter-dart': 'Cross-Platform Mobile Development with Flutter & Dart',
  'kotlin-jetpack-compose': 'Modern Android Development with Kotlin & Jetpack Compose',
  'kids-logic-coding': 'Kids Explorer: Coding Logic & Computational Thinking',
  'kids-web-creator': 'Kids Explorer: Web Creator with HTML & CSS',
  'kids-python-game-lab': 'Kids Explorer: Python Game Lab & Programming',
};

function formatCertCourseTitle(slug, title) {
  return CERT_TITLES[slug] || (title && title.length < 18 ? `${title} Fundamentals & Applied Development` : title);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUuid(code) {
  if (!UUID_RE.test(String(code || ''))) {
    throw ApiError.badRequest('Invalid certificate code format');
  }
}

export async function getStudentDashboard(userId) {
  const [enrollmentRows] = await pool.query(
    `SELECT e.id AS enrollment_id, e.course_id, e.status, e.last_lesson_id, e.last_accessed_at, e.enrolled_at, e.completed_at, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, u.full_name AS instructor_name, ll.title AS last_lesson_title
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      JOIN users u ON u.id = c.instructor_id
      LEFT JOIN lessons ll ON ll.id = e.last_lesson_id
      WHERE e.user_id = ? AND e.status <> 'dropped'
      ORDER BY COALESCE(e.last_accessed_at, e.enrolled_at) DESC`,
    [userId]
  );

  const courses = await Promise.all(
    enrollmentRows.map(async (row) => {
      const summary = await recalculateCourseProgress(userId, row.course_id);
      return {
        enrollmentId: row.enrollment_id,
        status: summary?.eligible ? 'completed' : row.status,
        enrolledAt: row.enrolled_at,
        lastAccessedAt: row.last_accessed_at,
        completedAt: row.completed_at,
        course: {
          id: row.course_id,
          title: row.title,
          slug: row.slug,
          shortDescription: row.short_description,
          thumbnailUrl: row.thumbnail_url,
          difficulty: row.difficulty,
          instructorName: row.instructor_name,
        },
        lastLesson: row.last_lesson_id
          ? { id: row.last_lesson_id, title: row.last_lesson_title }
          : null,
        progressSummary: summary ?? {
          lessons: { completed: 0, total: 0 },
          exercises: { passed: 0, total: 0 },
          quizzes: { passed: 0, total: 0 },
          percent: 0,
          eligible: false,
          certificateCode: null,
        },
      };
    })
  );

  const certificates = await listMyCertificates(userId);

  const [quizActivity] = await pool.query(
    `SELECT a.id, 'quiz' AS type, q.title, c.title AS course_title, c.id AS course_id, a.percentage AS score_percent, a.passed, a.submitted_at AS occurred_at
    FROM quiz_attempts a
      JOIN quizzes q ON q.id = a.quiz_id
      JOIN courses c ON c.id = q.course_id
      WHERE a.user_id = ? AND a.status = 'submitted'
      ORDER BY a.submitted_at DESC
      LIMIT 6`,
    [userId]
  );

  const [exerciseActivity] = await pool.query(
    `SELECT s.id, 'exercise' AS type, e.title, c.title AS course_title, c.id AS course_id, ROUND((s.score / NULLIF(e.points, 0)) * 100) AS score_percent, s.is_correct AS passed, s.submitted_at AS occurred_at
      FROM exercise_submissions s
      JOIN exercises e ON e.id = s.exercise_id
      JOIN courses c ON c.id = e.course_id
      WHERE s.user_id = ?
      ORDER BY s.submitted_at DESC
      LIMIT 6`,
    [userId]
  );

  const recentActivity = [...quizActivity, ...exerciseActivity]
    .sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at))
    .slice(0, 8)
    .map((item) => ({
      id: `${item.type}-${item.id}`,
      type: item.type,
      title: item.title,
      courseId: item.course_id,
      courseTitle: item.course_title,
      scorePercent: item.score_percent !== null ? Number(item.score_percent) : null,
      passed: Boolean(Number(item.passed)),
      occurredAt: item.occurred_at,
    }));

  const continueTarget =
    courses.find((c) => c.status !== 'completed') ?? courses[0] ?? null;

  const stats = {
    enrolledCount: courses.length,
    completedLessons: courses.reduce((sum, c) => sum + c.progressSummary.lessons.completed, 0),
    passedAssessments: courses.reduce(
      (sum, c) => sum + c.progressSummary.exercises.passed + c.progressSummary.quizzes.passed,
      0
    ),
    certificatesCount: certificates.length,
  };

  return {
    continueLearning: continueTarget
      ? {
          courseId: continueTarget.course.id,
          courseTitle: continueTarget.course.title,
          lastLessonId: continueTarget.lastLesson?.id ?? null,
          lastLessonTitle: continueTarget.lastLesson?.title ?? null,
          percent: continueTarget.progressSummary.percent,
        }
      : null,
    stats,
    courses,
    recentActivity,
    certificates,
  };
}

export async function listMyCertificates(userId) {
  const [rows] = await pool.query(
    `SELECT cert.certificate_code, cert.issued_at, c.id AS course_id, c.title AS course_title, c.slug AS course_slug, inst.full_name AS instructor_name
      FROM certificates cert
      JOIN enrollments e ON e.id = cert.enrollment_id
      JOIN courses c ON c.id = e.course_id
      JOIN users inst ON inst.id = c.instructor_id
      WHERE e.user_id = ? AND cert.revoked_at IS NULL
      ORDER BY cert.issued_at DESC`,
    [userId]
  );

  return rows.map((r) => ({
    certificateCode: r.certificate_code,
    issuedAt: r.issued_at,
    courseId: r.course_id,
    courseTitle: formatCertCourseTitle(r.course_slug, r.course_title),
    courseSlug: r.course_slug,
    instructorName: r.instructor_name,
  }));
}

export async function verifyCertificate(certificateCode) {
  assertValidUuid(certificateCode);

  const [[row]] = await pool.query(
    `SELECT cert.certificate_code, cert.issued_at, cert.revoked_at, cert.revoked_reason, stu.full_name AS student_name, c.title AS course_title, c.slug AS course_slug, inst.full_name AS instructor_name
      FROM certificates cert
      JOIN enrollments e ON e.id = cert.enrollment_id
      JOIN users stu ON stu.id = e.user_id
      JOIN courses c ON c.id = e.course_id
      JOIN users inst ON inst.id = c.instructor_id
      WHERE cert.certificate_code = ?
      LIMIT 1`,
    [certificateCode]
  );

  if (!row) throw ApiError.notFound('Certificate not found');

  return {
    valid: !row.revoked_at,
    revoked: Boolean(row.revoked_at),
    revokedReason: row.revoked_reason ?? null,
    certificateCode: row.certificate_code,
    studentName: row.student_name,
    courseTitle: formatCertCourseTitle(row.course_slug, row.course_title),
    courseSlug: row.course_slug,
    instructorName: row.instructor_name,
    issuedAt: row.issued_at,
  };
}

export async function generateCertificatePdf(userId, certificateCode) {
  assertValidUuid(certificateCode);

  const [[row]] = await pool.query(
    `SELECT cert.certificate_code, cert.issued_at, cert.revoked_at, e.user_id, stu.full_name AS student_name, c.title AS course_title, c.slug AS course_slug, inst.full_name AS instructor_name
      FROM certificates cert
      JOIN enrollments e ON e.id = cert.enrollment_id
      JOIN users stu ON stu.id = e.user_id
      JOIN courses c ON c.id = e.course_id
      JOIN users inst ON inst.id = c.instructor_id
      WHERE cert.certificate_code = ?
      LIMIT 1`,
    [certificateCode]
  );

  if (!row || row.revoked_at) throw ApiError.notFound('Certificate not found');
  if (Number(row.user_id) !== Number(userId)) {
    throw ApiError.forbidden('You do not have access to this certificate');
  }

  const verifyUrl = `${env.CLIENT_URL.replace(/\/$/, '')}/verify/${row.certificate_code}`;
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    width: 140,
    margin: 1,
    color: { dark: '#0b0b0c', light: '#ffffff' },
  });

  const issuedDate = new Date(row.issued_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const pdfBuffer = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 48 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const w = doc.page.width;
    const h = doc.page.height;

    doc.rect(0, 0, w, h).fill('#0b0b0c');
    doc.rect(24, 24, w - 48, h - 48).lineWidth(2).stroke('#c6f432');
    doc.rect(34, 34, w - 68, h - 68).lineWidth(0.5).stroke('#2a2a2e');

    const headerX = LOGO_PATH ? 118 : 64;
    if (LOGO_PATH) {
      doc.save();
      doc.roundedRect(64, 54, 42, 42, 10).clip();
      doc.image(LOGO_PATH, 64, 54, { width: 42, height: 42 });
      doc.restore();
    }

    doc.fillColor('#c6f432').font('Helvetica-Bold').fontSize(20).text('HoheStack', headerX, 57);
    doc
      .fillColor('#a1a1aa')
      .font('Helvetica')
      .fontSize(10)
      .text('VERIFIED CERTIFICATE OF COMPLETION', headerX, 83, { characterSpacing: 2 });

    doc.fillColor('#a1a1aa').font('Helvetica').fontSize(13).text('This certifies that', 64, 150);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(34)
      .text(row.student_name, 64, 175, { width: w - 280 });

    doc
      .fillColor('#a1a1aa')
      .font('Helvetica')
      .fontSize(13)
      .text('has successfully completed the course and all required assessments for', 64, 240);

    const displayCourseTitle = formatCertCourseTitle(row.course_slug, row.course_title);
    doc
      .fillColor('#c6f432')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(displayCourseTitle, 64, 268, { width: w - 280 });

    doc.fillColor('#a1a1aa').font('Helvetica').fontSize(10).text('INSTRUCTOR', 64, 385);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(13).text(row.instructor_name, 64, 402);

    doc.fillColor('#a1a1aa').font('Helvetica').fontSize(10).text('ISSUED ON', 290, 385);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(13).text(issuedDate, 290, 402);

    doc.fillColor('#a1a1aa').font('Helvetica').fontSize(9).text(`Certificate ID: ${row.certificate_code}`, 64, 465);
    doc.fillColor('#71717a').fontSize(9).text(`Verify at: ${verifyUrl}`, 64, 480);

    const qrX = w - 210;
    const qrY = h - 225;
    doc.roundedRect(qrX - 10, qrY - 10, 150, 175, 8).fill('#ffffff');
    doc.image(qrBuffer, qrX, qrY, { width: 130, height: 130 });
    doc
      .fillColor('#0b0b0c')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('SCAN TO VERIFY', qrX - 10, qrY + 138, { width: 150, align: 'center' });

    doc.end();
  });

  return { buffer: pdfBuffer, filename: `certificate-${row.course_slug}.pdf` };
}

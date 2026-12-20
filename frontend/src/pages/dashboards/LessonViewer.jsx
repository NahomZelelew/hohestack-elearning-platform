import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../../lib/api';
import { Alert, Button, Spinner } from '../../components/ui/ui';
import { assetUrl, formatDuration } from '../tracks/CoursesCatalog';
import ReportLessonModal from '../../components/learning/ReportLessonModal';
import AiTutorDrawer from '../../components/learning/AiTutorDrawer';
import CourseExercisesPanel from '../../components/learning/CourseExercisesPanel';
import CourseQuizzesPanel from '../../components/learning/CourseQuizzesPanel';
import YouTubeEmbed from '../../components/ui/YouTubeEmbed';

const same = (a, b) => String(a) === String(b);

const LANG_LABELS = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  ts: 'TypeScript',
  sql: 'SQL',
  json: 'JSON',
  bash: 'Bash',
  sh: 'Shell',
  python: 'Python',
  php: 'PHP',
};

// Markdown

const FENCE = /^\s*(```|~~~)\s*([\w+-]*)/;
const HEADING = /^(#{1,4})\s+(.*)$/;
const UL = /^\s*[-*+]\s+/;
const OL = /^\s*\d+[.)]\s+/;
const QUOTE = /^\s*>\s?/;
const HR = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;
const TABLE_ROW = /^\s*\|.+\|\s*$/;
const TABLE_SEP = /^\s*\|[\s:|-]+\|\s*$/;

const startsBlock = (line) =>
  FENCE.test(line) || HEADING.test(line) || UL.test(line) || OL.test(line) || QUOTE.test(line) || HR.test(line) || TABLE_ROW.test(line);

const splitCells = (row) =>
  row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

function parseBlocks(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(FENCE);
    if (fence) {
      const marker = fence[1];
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: 'code', lang: fence[2].toLowerCase(), text: buf.join('\n') });
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] });
      i += 1;
      continue;
    }

    if (HR.test(line)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    if (TABLE_ROW.test(line) && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      const headers = splitCells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && TABLE_ROW.test(lines[i])) {
        rows.push(splitCells(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (QUOTE.test(line)) {
      const buf = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        buf.push(lines[i].replace(QUOTE, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', text: buf.join(' ') });
      continue;
    }

    if (UL.test(line) || OL.test(line)) {
      const ordered = OL.test(line);
      const pattern = ordered ? OL : UL;
      const items = [];
      while (i < lines.length && pattern.test(lines[i])) {
        items.push(lines[i].replace(pattern, ''));
        i += 1;
      }
      blocks.push({ type: ordered ? 'ol' : 'ul', items });
      continue;
    }

    const buf = [];
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) {
      buf.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'p', text: buf.join(' ') });
  }

  return blocks;
}

function renderInline(text) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, i) => {
    if (!part) return null;
    if (part.length > 1 && part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-ink-3 px-1.5 py-0.5 font-mono text-[0.9em] text-lime">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = link[2].trim();
      if (!/^(https:\/\/|http:\/\/|\/(?!\/)|#)/i.test(href)) return link[1];
      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-lime underline decoration-lime/40 underline-offset-2 hover:decoration-lime"
        >
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

function CodeBlock({ lang, text }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-ink">
      <div className="flex items-center justify-between border-b border-line bg-ink-2 px-4 py-2">
        <span className="text-xs font-medium text-zinc-400">{LANG_LABELS[lang] || (lang ? lang : 'Code')}</span>
        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-line px-2.5 py-1 text-xs text-zinc-300 transition hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-zinc-200">
        <code>{text}</code>
      </pre>
    </div>
  );
}

const HEADING_CLASSES = {
  1: 'mt-10 font-display text-3xl font-bold text-white',
  2: 'mt-10 font-display text-2xl font-bold text-white',
  3: 'mt-8 font-display text-xl font-semibold text-white',
  4: 'mt-6 text-lg font-semibold text-white',
};

function Markdown({ source }) {
  const blocks = useMemo(() => parseBlocks(source || ''), [source]);

  return (
    <div className="space-y-5 leading-relaxed text-zinc-300">
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'code':
            return <CodeBlock key={i} lang={block.lang} text={block.text} />;
          case 'heading': {
            const Tag = `h${Math.max(2, block.level)}`;
            return (
              <Tag key={i} className={HEADING_CLASSES[block.level]}>
                {renderInline(block.text)}
              </Tag>
            );
          }
          case 'ul':
            return (
              <ul key={i} className="list-disc space-y-1.5 pl-6 marker:text-lime">
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className="list-decimal space-y-1.5 pl-6 marker:text-lime">
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ol>
            );
          case 'quote':
            return (
              <blockquote key={i} className="rounded-r-lg border-l-2 border-lime bg-ink-2 px-4 py-3 text-zinc-300">
                {renderInline(block.text)}
              </blockquote>
            );
            case 'hr':
              return <hr key={i} className="border-line" />;
            case 'table':
              return (
                <div key={i} className="overflow-x-auto rounded-xl border border-line bg-ink-2">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-line bg-ink-3 text-xs uppercase tracking-wider text-zinc-300">
                      <tr>
                        {block.headers.map((h, hi) => (
                          <th key={hi} className="px-4 py-3 font-semibold text-white">
                            {renderInline(h)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {block.rows.map((row, ri) => (
                        <tr key={ri} className="hover:bg-ink-3/50">
                          {row.map((cell, ci) => (
                            <td key={ci} className="px-4 py-3 align-top text-zinc-300">
                              {renderInline(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            default:
              return <p key={i}>{renderInline(block.text)}</p>;  
        }
      })}
    </div>
  );
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusIcon({ status }) {
  if (status === 'completed') {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-lime" aria-label="Completed">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path d="M6 10.5l2.7 2.7L14 7.8" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === 'in_progress') {
    return (
      <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-lime" aria-label="In progress">
        <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="10" cy="10" r="3.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-line" aria-label="Not started">
      <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M3 5h14M3 10h14M3 15h14" />
    </svg>
  );
}

function CenteredState({ children }) {
  return <div className="flex min-h-screen items-center justify-center bg-ink px-6">{children}</div>;
}

function ResourceList({ resources }) {
  if (!resources?.length) return null;
  return (
    <section className="mt-12">
      <h2 className="font-display text-lg font-semibold text-white">Downloads</h2>
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-ink-2">
        {resources.map((file) => (
          <li key={file.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm text-white">{file.title}</p>
              <p className="text-xs text-zinc-500">
                {[file.mimeType, formatBytes(file.sizeBytes)].filter(Boolean).join(' · ')}
              </p>
            </div>
            <a
              href={assetUrl(file.fileUrl)}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-sm text-lime transition hover:border-lime"
            >
              Download
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Enrolled reader

function Sidebar({ courseId, modules, currentLessonId, collapsed, onToggleModule, onNavigate }) {
  return (
    <nav aria-label="Course contents" className="py-3">
      {modules.map((mod) => {
        const isCollapsed = collapsed.has(mod.id);
        const done = mod.lessons.filter((l) => l.status === 'completed').length;
        return (
          <div key={mod.id} className="border-b border-line last:border-b-0">
            <button
              type="button"
              onClick={() => onToggleModule(mod.id)}
              aria-expanded={!isCollapsed}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-ink-3"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">{mod.title}</span>
                <span className="text-xs text-zinc-500">
                  {done}/{mod.lessons.length} completed
                </span>
              </span>
              <svg
                viewBox="0 0 20 20"
                className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 8l5 5 5-5" />
              </svg>
            </button>
            {!isCollapsed && (
              <ul className="pb-2">
                {mod.lessons.map((lesson) => {
                  const current = same(lesson.id, currentLessonId);
                  return (
                    <li key={lesson.id}>
                      <Link
                        to={`/learn/${courseId}/lessons/${lesson.id}`}
                        onClick={onNavigate}
                        aria-current={current ? 'page' : undefined}
                        className={`flex items-center gap-3 border-l-2 px-4 py-2 text-sm transition ${
                          current
                            ? 'border-lime bg-ink-3 text-white'
                            : 'border-transparent text-zinc-400 hover:bg-ink-3 hover:text-white'
                        }`}
                      >
                        <StatusIcon status={lesson.status} />
                        <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                        {lesson.estimatedMinutes ? (
                          <span className="shrink-0 text-xs text-zinc-600">{lesson.estimatedMinutes}m</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function LearnReader() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();

  const [outline, setOutline] = useState(null);
  const [outlineError, setOutlineError] = useState('');
  const [lessonData, setLessonData] = useState(null);
  const [lessonError, setLessonError] = useState('');
  const [loadingLesson, setLoadingLesson] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [certificateCode, setCertificateCode] = useState(null);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [tutorExercise, setTutorExercise] = useState({ exerciseTitle: '', code: '' });


  useEffect(() => {
    let alive = true;
    setOutline(null);
    setOutlineError('');
    setCertificateCode(null);
    api
      .get(`/me/courses/${courseId}/learn`)
      .then(({ data }) => {
        if (!alive) return;
        setOutline(data.data);
        if (data.data.progressSummary?.certificateCode) {
          setCertificateCode(data.data.progressSummary.certificateCode);
        }
      })
      .catch((err) => alive && setOutlineError(getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [courseId]);

  const syncProgress = useCallback((payload) => {
    if (!payload?.progressSummary) return;
    setOutline((prev) =>
      prev
        ? {
            ...prev,
            enrollment: {
              ...prev.enrollment,
              status: payload.progressSummary.eligible ? 'completed' : prev.enrollment.status,
              progress: {
                ...prev.enrollment.progress,
                percent: payload.progressSummary.percent,
              },
            },
          }
        : prev
    );
    if (payload.certificateCode) {
      setCertificateCode(payload.certificateCode);
    }
  }, []);

  async function handleDownloadCertificate() {
    if (!certificateCode || downloadingCert) return;
    setDownloadingCert(true);
    try {
      const res = await api.get(`/me/certificates/${certificateCode}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${outline?.course?.slug || certificateCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setDownloadingCert(false);
    }
  }

  useEffect(() => {
    let alive = true;
    setLoadingLesson(true);
    setLessonError('');
    setActionError('');
    window.scrollTo(0, 0);
    api
      .get(`/me/courses/${courseId}/lessons/${lessonId}`)
      .then(({ data }) => {
        if (!alive) return;
        const payload = data.data;
        setLessonData(payload);
        setOutline((prev) =>
          prev
            ? {
                ...prev,
                modules: prev.modules.map((m) => ({
                  ...m,
                  lessons: m.lessons.map((l) =>
                    same(l.id, lessonId) && l.status === 'not_started' && payload.progress?.status
                      ? { ...l, status: payload.progress.status }
                      : l
                  ),
                })),
              }
            : prev
        );
      })
      .catch((err) => alive && setLessonError(getErrorMessage(err)))
      .finally(() => alive && setLoadingLesson(false));
    return () => {
      alive = false;
    };
  }, [courseId, lessonId]);

  const currentStatus = useMemo(() => {
    const fromOutline = outline?.modules
      .flatMap((m) => m.lessons)
      .find((l) => same(l.id, lessonId))?.status;
    return fromOutline || lessonData?.progress?.status || 'not_started';
  }, [outline, lessonData, lessonId]);

  const isDone = currentStatus === 'completed';

  async function toggleComplete() {
    if (saving) return;
    setSaving(true);
    setActionError('');
    try {
      const { data } = await api.post(`/me/courses/${courseId}/lessons/${lessonId}/complete`, {
        completed: !isDone,
      });
      const result = data.data;
      setOutline((prev) => ({
        ...prev,
        enrollment: { ...prev.enrollment, status: result.enrollmentStatus, progress: result.progress },
        modules: prev.modules.map((m) => ({
          ...m,
          lessons: m.lessons.map((l) => (same(l.id, lessonId) ? { ...l, status: result.status } : l)),
        })),
      }));
      if (result.certificateCode) setCertificateCode(result.certificateCode);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function toggleModule(id) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (outlineError) {
    return (
      <CenteredState>
        <div className="w-full max-w-md space-y-4">
          <Alert type="error">{outlineError}</Alert>
          <Link to="/courses" className="text-sm text-lime hover:underline">
            Browse courses
          </Link>
        </div>
      </CenteredState>
    );
  }

  if (!outline) {
    return (
      <CenteredState>
        <Spinner />
      </CenteredState>
    );
  }

  const percent = outline.enrollment.progress?.percent ?? 0;
  const lesson = lessonData?.lesson;
  const prev = lessonData?.prevLesson;
  const next = lessonData?.nextLesson;

  return (
    <div className="min-h-screen bg-ink text-zinc-200">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? 'Hide course contents' : 'Show course contents'}
            aria-expanded={sidebarOpen}
            className="rounded-md border border-line p-2 text-zinc-300 hover:border-lime hover:text-lime"
          >
            <MenuIcon />
          </button>
          <Link
            to={`/courses/${outline.course.slug}`}
            className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-white hover:text-lime sm:text-base"
          >
            {outline.course.title}
          </Link>
          <div className="flex w-28 items-center gap-2 sm:w-56">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-3"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label="Course progress"
            >
              <div className="h-full rounded-full bg-lime transition-all duration-500" style={{ width: `${percent}%` }} />
            </div>
            <span className="w-9 text-right text-xs tabular-nums text-zinc-400">{percent}%</span>
          </div>
        </div>
      </header>

      <div className="flex">
        {sidebarOpen && (
          <>
            <button
              type="button"
              aria-label="Close course contents"
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 top-14 z-10 bg-black/60 lg:hidden"
            />
            <aside className="fixed bottom-0 left-0 top-14 z-20 w-80 max-w-[85vw] overflow-y-auto border-r border-line bg-ink-2 lg:sticky lg:h-[calc(100vh-3.5rem)] lg:max-w-none lg:shrink-0">
              <Sidebar
                courseId={courseId}
                modules={outline.modules}
                currentLessonId={lessonId}
                collapsed={collapsed}
                onToggleModule={toggleModule}
                onNavigate={() => window.innerWidth < 1024 && setSidebarOpen(false)}
              />
            </aside>
          </>
        )}

        <main className="min-w-0 flex-1">
          {certificateCode && (
            <div className="border-b border-lime/40 bg-lime/10 px-4 py-3 text-sm">
              <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
                <span className="font-medium text-lime">
                  Course completed! Your certificate is ready.
                </span>
                <div className="flex items-center gap-4">
                  <Link
                    to={`/verify/${certificateCode}`}
                    className="text-white underline hover:text-lime"
                  >
                    Verify Certificate
                  </Link>
                  <button
                    type="button"
                    disabled={downloadingCert}
                    onClick={handleDownloadCertificate}
                    className="rounded-lg bg-lime px-3 py-1 font-semibold text-ink transition hover:brightness-110 disabled:opacity-60"
                  >
                    {downloadingCert ? 'Generating PDF…' : 'Download PDF'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <article className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
            {lessonError ? (
              <Alert type="error">{lessonError}</Alert>
            ) : loadingLesson || !lesson ? (
              <div className="flex justify-center py-24">
                <Spinner />
              </div>
            ) : (
              <>
                <p className="text-sm text-zinc-500">{lesson.moduleTitle}</p>
                <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">{lesson.title}</h1>
                {lesson.estimatedMinutes ? (
                  <p className="mt-2 text-sm text-zinc-500">{formatDuration(lesson.estimatedMinutes)} to read</p>
                ) : null}

                {lesson.storyIntro && (
                  <aside
                    aria-label="Story introduction"
                    className="mt-6 rounded-2xl border border-lime/40 bg-lime/10 p-5 text-sm leading-relaxed text-zinc-100"
                  >
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-lime">
                      Story Clue
                    </p>
                    <p className="whitespace-pre-line">{lesson.storyIntro}</p>
                  </aside>
                )}

                {lesson.videoUrl && (
                  <div className="mt-6">
                    <YouTubeEmbed url={lesson.videoUrl} title={lesson.title} />
                  </div>
                )}

                <div className="mt-8">
                  <Markdown source={lesson.content} />
                </div>

                <ResourceList resources={lessonData.resources} />

                {actionError && (
                  <div className="mt-8">
                    <Alert type="error">{actionError}</Alert>
                  </div>
                )}

                <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    variant="ghost"
                    disabled={!prev}
                    onClick={() => prev && navigate(`/learn/${courseId}/lessons/${prev.id}`)}
                  >
                    Previous
                  </Button>
                  <Button variant={isDone ? 'ghost' : 'primary'} loading={saving} onClick={toggleComplete}>
                    {isDone ? 'Completed – undo' : 'Mark as Completed'}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={!next}
                    onClick={() => next && navigate(`/learn/${courseId}/lessons/${next.id}`)}
                  >
                    Next
                  </Button>
                </div>
                {(prev || next) && (
                  <p className="mt-3 hidden text-xs text-zinc-600 sm:block">
                    {prev ? `Previous: ${prev.title}` : ''}
                    {prev && next ? '  |  ' : ''}
                    {next ? `Next: ${next.title}` : ''}
                  </p>
                )}
              </>
            )}
          </article>

          {!loadingLesson && lesson && (
            <>
              <div className="mx-auto flex max-w-3xl justify-end px-4 pb-6 sm:px-8">
                <ReportLessonModal lessonId={lesson.id} lessonTitle={lesson.title} />
              </div>

              <section id="practice" className="border-t border-line px-4 py-12 sm:px-8">
                <CourseExercisesPanel
                  courseId={courseId}
                  lessonId={lesson.id}
                  onSubmitted={syncProgress}
                  onContextChange={setTutorExercise}
                />
              </section>
            </>
          )}

{!loadingLesson && lesson && (
            <section id="quizzes" className="border-t border-line px-4 py-12 sm:px-8">
              <CourseQuizzesPanel courseId={courseId} onQuizSubmitted={syncProgress} />
            </section>
          )}
        </main>
      </div>

      <AiTutorDrawer
        context={{
          courseTitle: outline?.course?.title || '',
          lessonTitle: lesson?.title || '',
          exerciseTitle: tutorExercise.exerciseTitle,
          code: tutorExercise.code,
        }}
      />
    </div>
  );
}

function LearnRedirect() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .get(`/me/courses/${courseId}/learn`)
      .then(({ data }) => {
        if (!alive) return;
        const { enrollment, modules } = data.data;
        const firstLesson = modules.flatMap((m) => m.lessons)[0];
        const target = enrollment.lastLessonId || firstLesson?.id;
        if (!target) {
          setError('This course has no lessons yet.');
          return;
        }
        navigate(`/learn/${courseId}/lessons/${target}`, { replace: true });
      })
      .catch((err) => alive && setError(getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [courseId, navigate]);

  return (
    <CenteredState>
      {error ? (
        <div className="w-full max-w-md space-y-4">
          <Alert type="error">{error}</Alert>
          <Link to="/courses" className="text-sm text-lime hover:underline">
            Browse courses
          </Link>
        </div>
      ) : (
        <Spinner />
      )}
    </CenteredState>
  );
}

// Guest free preview

function PreviewReader() {
  const { slug, lessonSlug } = useParams();
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLesson(null);
    setError('');
    window.scrollTo(0, 0);
    api
      .get(`/courses/${slug}/lessons/${lessonSlug}/preview`)
      .then(({ data }) => alive && setLesson(data.data))
      .catch((err) => alive && setError(getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [slug, lessonSlug]);

  return (
    <div className="min-h-screen bg-ink text-zinc-200">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4">
          <Link to={`/courses/${slug}`} className="min-w-0 truncate text-sm text-zinc-300 hover:text-lime">
            {lesson ? lesson.course_title : 'Back to course'}
          </Link>
          <span className="shrink-0 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs text-lime">
            Free preview
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        {error ? (
          <div className="space-y-4">
            <Alert type="error">{error}</Alert>
            <Link to={`/courses/${slug}`} className="text-sm text-lime hover:underline">
              Back to course
            </Link>
          </div>
        ) : !lesson ? (
          <div className="flex justify-center py-24">
            <Spinner />
          </div>
        ) : (
          <>
            <p className="text-sm text-zinc-500">{lesson.module_title}</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">{lesson.title}</h1>
            {lesson.estimated_minutes ? (
              <p className="mt-2 text-sm text-zinc-500">{formatDuration(lesson.estimated_minutes)} to read</p>
            ) : null}

            {lesson.story_intro && (
              <aside
                aria-label="Story introduction"
                className="mt-6 rounded-2xl border border-lime/40 bg-lime/10 p-5 text-sm leading-relaxed text-zinc-100"
              >
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-lime">
                  Story Clue
                </p>
                <p className="whitespace-pre-line">{lesson.story_intro}</p>
              </aside>
            )}

            {lesson.video_url && (
              <div className="mt-6">
                <YouTubeEmbed url={lesson.video_url} title={lesson.title} />
              </div>
            )}

            <div className="mt-8">
              <Markdown source={lesson.content} />
            </div>

            <div className="mt-12 rounded-xl border border-line bg-ink-2 p-6">
              <h2 className="font-display text-xl font-semibold text-white">Want the rest of the course?</h2>
              <p className="mt-2 text-sm text-zinc-400">
                Enroll to unlock every lesson, track your progress, and download the resources.
              </p>
              <Link
                to={`/courses/${slug}`}
                className="mt-4 inline-flex rounded-lg bg-lime px-5 py-2.5 text-sm font-semibold text-ink transition hover:brightness-110"
              >
                View course and enroll
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

// Entry

export default function LessonViewer() {
  const { lessonSlug, lessonId } = useParams();
  if (lessonSlug) return <PreviewReader />;
  if (lessonId) return <LearnReader />;
  return <LearnRedirect />;
}
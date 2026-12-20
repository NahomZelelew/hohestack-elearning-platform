import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RevealSection, TiltCard3D } from '../../components/ui/MotionPrimitives';
import { Alert, Button, FullScreenLoader } from '../../components/ui/ui';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { assetUrl, formatDuration } from './CoursesCatalog';

const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0 text-lime" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeOpacity="0.4" />
      <path d="M6 10.5l2.6 2.6L14 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chevron({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`h-5 w-5 shrink-0 text-white/40 transition-transform ${open ? 'rotate-180' : ''}`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CourseDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState('');
  const [open, setOpen] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get(`/courses/${slug}`)
      .then((res) => {
        if (cancelled) return;
        const data = res.data.data;
        setCourse(data);
        setOpen(new Set(data.modules?.length ? [data.modules[0].id] : []));
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!user || !course) {
      setEnrolled(false);
      return undefined;
    }
    let cancelled = false;
    api
      .get('/me/enrollments')
      .then((res) => {
        if (!cancelled) setEnrolled((res.data.data || []).some((e) => e.course?.id === course.id));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, course]);

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleEnroll = async () => {
    setEnrolling(true);
    setEnrollError('');
    try {
      await api.post(`/courses/${course.id}/enroll`);
      navigate(`/learn/${course.id}`);
    } catch (err) {
      setEnrollError(getErrorMessage(err));
      setEnrolling(false);
    }
  };

  if (loading) return <FullScreenLoader />;

  if (error || !course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <Alert type="error">{error || 'Course not found.'}</Alert>
        <Link to="/courses" className="mt-6 inline-block text-sm text-lime hover:underline">
          Back to all courses
        </Link>
      </div>
    );
  }

  const thumb = assetUrl(course.thumbnail_url);
  const modules = course.modules || [];

  let cta;
  if (authLoading) {
    cta = (
      <Button variant="primary" className="w-full" disabled>
        Loading…
      </Button>
    );
  } else if (!user) {
    cta = (
      <Button variant="primary" className="w-full" onClick={() => navigate('/login')}>
        Log in to Enroll
      </Button>
    );
  } else if (enrolled) {
    cta = (
      <Button variant="primary" className="w-full" onClick={() => navigate(`/learn/${course.id}`)}>
        Continue Learning
      </Button>
    );
  } else {
    cta = (
      <Button variant="primary" className="w-full" loading={enrolling} onClick={handleEnroll}>
        Enroll in Course
      </Button>
    );
  }

  const facts = [
    ['Level', cap(course.difficulty)],
    ['Duration', formatDuration(course.estimated_duration_minutes)],
    ['Lessons', course.lesson_count],
    ['Pass mark', `${course.pass_percentage}%`],
    ['Enrolled', course.enrollment_count],
  ];

  return (
    <div>
      {}
      <section className="border-b border-line bg-[radial-gradient(ellipse_at_top_left,rgba(198,244,50,0.08),transparent_55%)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <Link to="/courses" className="text-sm text-white/40 transition-colors hover:text-white">
            ← All courses
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-line px-2.5 py-0.5 text-white/80">{cap(course.difficulty)}</span>
            {course.audience === 'kids' && (
              <span className="rounded-full border border-lime/40 bg-lime/10 px-2.5 py-0.5 font-medium text-lime">
                {course.story_theme || 'Kids Quest'}
              </span>
            )}
            {course.audience === 'adults' && (
              <span className="rounded-full border border-line bg-ink-2 px-2.5 py-0.5 font-medium text-white/80">
                Adults / Pro
              </span>
            )}
            {course.category_name ? <span className="text-white/40">{course.category_name}</span> : null}
          </div>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            {course.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/60">{course.short_description}</p>
          <p className="mt-6 text-sm text-white/40">
            Taught by <span className="text-white">{course.instructor_name}</span>
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_360px]">
        {}
        <aside className="order-first lg:order-last">
          <div className="space-y-5 rounded-2xl border border-line bg-ink-2 p-5 lg:sticky lg:top-24">
            {thumb ? (
              <img src={thumb} alt="" className="aspect-[16/9] w-full rounded-xl border border-line object-cover" />
            ) : null}
            {enrollError ? <Alert type="error">{enrollError}</Alert> : null}
            {cta}
            <dl className="divide-y divide-line text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between py-2.5">
                  <dt className="text-white/40">{label}</dt>
                  <dd className="text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>

        <div className="min-w-0 space-y-14">
          {}
          {course.description ? (
            <RevealSection>
              <h2 className="font-display text-3xl">About this course</h2>
              <p className="mt-4 max-w-2xl whitespace-pre-line leading-relaxed text-white/60">{course.description}</p>
            </RevealSection>
          ) : null}

          {}
          {course.objectives?.length ? (
            <RevealSection>
              <h2 className="font-display text-3xl">What you'll learn</h2>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {course.objectives.map((objective, i) => (
                  <li key={i}>
                    <TiltCard3D className="h-full">
                      <div className="flex h-full gap-3 rounded-xl border border-line bg-ink-2 p-4 text-white/80">
                        <CheckIcon />
                        <span className="leading-snug">{objective.objective ?? objective}</span>
                      </div>
                    </TiltCard3D>
                  </li>
                ))}
              </ul>
            </RevealSection>
          ) : null}

          {}
          <RevealSection>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl">Syllabus</h2>
              <span className="text-sm text-white/40">
                {modules.length} {modules.length === 1 ? 'module' : 'modules'} · {course.lesson_count}{' '}
                {course.lesson_count === 1 ? 'lesson' : 'lessons'}
              </span>
            </div>

            <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ink-2">
              {modules.map((mod) => {
                const isOpen = open.has(mod.id);
                return (
                  <div key={mod.id}>
                    <button
                      type="button"
                      onClick={() => toggle(mod.id)}
                      aria-expanded={isOpen}
                      aria-controls={`module-${mod.id}`}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-ink-3"
                    >
                      <span>
                        <span className="block font-medium text-white">{mod.title}</span>
                        <span className="mt-0.5 block text-xs text-white/40">
                          {mod.lessons.length} {mod.lessons.length === 1 ? 'lesson' : 'lessons'}
                        </span>
                      </span>
                      <Chevron open={isOpen} />
                    </button>

                    {isOpen ? (
                      <div id={`module-${mod.id}`} className="border-t border-line bg-ink/40">
                        {mod.description ? <p className="px-5 pt-4 text-sm text-white/60">{mod.description}</p> : null}
                        <ul className="py-2">
                          {mod.lessons.map((lesson) => {
                            const inner = (
                              <>
                                <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                                {lesson.is_preview ? (
                                  <span className="rounded-full border border-lime/40 px-2 py-0.5 text-xs text-lime">
                                    Free preview
                                  </span>
                                ) : null}
                                <span className="w-12 text-right text-xs text-white/40">
                                  {lesson.estimated_minutes ? `${lesson.estimated_minutes}m` : ''}
                                </span>
                              </>
                            );
                            return (
                              <li key={lesson.id}>
                                {lesson.is_preview ? (
                                  <Link
                                    to={`/courses/${course.slug}/preview/${lesson.slug}`}
                                    className="flex items-center gap-3 px-5 py-2.5 text-sm text-white transition-colors hover:bg-ink-3"
                                  >
                                    {inner}
                                  </Link>
                                ) : (
                                  <div className="flex items-center gap-3 px-5 py-2.5 text-sm text-white/60">{inner}</div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </RevealSection>
        </div>
      </div>
    </div>
  );
}

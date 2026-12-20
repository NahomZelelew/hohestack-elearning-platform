import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdultsRoadmap from '../../components/tracks/AdultsRoadmap';
import CourseThumbnail from '../../components/ui/CourseThumbnail';
import HeroScene3D from '../../components/ui/HeroScene3D';
import KidsStoryBanner from '../../components/tracks/KidsStoryBanner';
import { TiltCard3D, StaggerGrid, StaggerItem } from '../../components/ui/MotionPrimitives';
import { Alert, Spinner } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';

const DIFFICULTIES = ['all', 'beginner', 'intermediate', 'advanced'];
const AUDIENCE_TABS = [
  { value: 'all', label: 'All Tracks' },
  { value: 'kids', label: 'Kids Explorer (7–14)' },
  { value: 'adults', label: 'Adults / Pro (15+)' },
];
const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'title', label: 'Title A–Z' },
];

export const formatDuration = (min = 0) => {
  if (!min) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
};

export const assetUrl = (url) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  try {
    return new URL(url, new URL(api.defaults.baseURL).origin).href;
  } catch {
    return url;
  }
};

const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

function Pill({ active, onClick, children, small }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`whitespace-nowrap rounded-full border transition-colors ${
        small ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm'
      } ${
        active
          ? 'border-lime bg-lime font-semibold text-ink'
          : 'border-line bg-ink-2 text-white/60 hover:border-white/30 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

function CourseCard({ course }) {
  const thumb = assetUrl(course.thumbnail_url);
  return (
    <StaggerItem className="h-full">
      <TiltCard3D className="h-full">
        <Link
          to={`/courses/${course.slug}`}
          className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-ink-2 transition-colors hover:bg-ink-3 ${
            course.is_featured ? 'border-lime/40' : 'border-line'
          }`}
        >
          <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-ink-3">
            {thumb ? (
              <img
                src={thumb}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-ink">
                <CourseThumbnail slug={course.slug} title={course.title} variant="badge" />
              </div>
            )}
            {course.is_featured ? (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-medium text-lime backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                Featured
              </span>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-line px-2.5 py-0.5 text-white/80">
                {cap(course.difficulty)}
              </span>
              {course.audience === 'kids' && (
                <span className="rounded-full border border-lime/40 bg-lime/10 px-2.5 py-0.5 font-medium text-lime">
                  {course.story_theme || 'Kids Quest'}
                </span>
              )}
              {course.category_name ? <span className="text-white/40">{course.category_name}</span> : null}
            </div>

            <h3 className="font-display text-xl leading-snug text-white">{course.title}</h3>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/60">{course.short_description}</p>

            <div className="mt-auto pt-5">
              <div className="flex items-center justify-between border-t border-line pt-4 text-xs text-white/40">
                <span>{course.instructor_name}</span>
                <span>
                  {course.lesson_count} {course.lesson_count === 1 ? 'lesson' : 'lessons'} ·{' '}
                  {formatDuration(course.estimated_duration_minutes)}
                </span>
              </div>
            </div>
          </div>
        </Link>
      </TiltCard3D>
    </StaggerItem>
  );
}

export default function CoursesCatalog() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const difficulty = params.get('difficulty') || 'all';
  const audience = params.get('audience') || user?.audienceTrack || 'all';
  const sort = params.get('sort') || 'newest';

  const [search, setSearch] = useState(q);
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const update = (patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([key, value]) => {
          if (!value || value === 'all' || (key === 'sort' && value === 'newest')) next.delete(key);
          else next.set(key, value);
        });
        return next;
      },
      { replace: true }
    );

  // Debounce the search box into the URL
  useEffect(() => {
    const term = search.trim();
    if (term === q) return undefined;
    const t = setTimeout(() => update({ q: term }), 350);
    return () => clearTimeout(t);
  }, [search, q]);

  // Keep the box in sync with back/forward navigation
  useEffect(() => {
    setSearch(q);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/categories')
      .then((res) => !cancelled && setCategories(res.data.data || []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const query = {};
    if (q) query.q = q;
    if (category) query.category = category;
    if (difficulty !== 'all') query.difficulty = difficulty;
    if (audience !== 'all') query.audience = audience;
    query.sort = sort;

    Promise.all([
      api.get('/courses', { params: { ...query, page: 1, limit: 20 } }),
      api.get('/courses', { params: { ...query, page: 2, limit: 20 } }),
    ])
      .then(([r1, r2]) => {
        if (cancelled) return;
        const p1 = r1.data?.data || [];
        const p2 = r2.data?.data || [];
        const merged = [...p1, ...p2];
        setCourses(Array.from(new Map(merged.map((c) => [c.slug || c.id, c])).values()));
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [q, category, difficulty, audience, sort]);

  const activeParent = useMemo(
    () => categories.find((c) => c.slug === category || c.children?.some((ch) => ch.slug === category)),
    [categories, category]
  );

  const hasFilters = Boolean(q || category || difficulty !== 'all' || params.get('audience'));
  const clearAll = () => {
    setSearch('');
    setParams({}, { replace: true });
  };

  const onHeroSearch = (e) => {
    e.preventDefault();
    update({ q: search.trim() });
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-7xl grid-cols-[1.2fr_0.8fr] items-center gap-3 px-4 py-6 sm:gap-8 sm:px-6 sm:py-12 lg:grid-cols-2 lg:py-16">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-7xl">
              Learn to code by writing code.
            </h1>
            <p className="mt-3 max-w-lg text-xs leading-relaxed text-white/60 sm:mt-6 sm:text-lg">
              Short lessons, a live editor in every tutorial, and exercises that check your answer.
              Finish a course, pass the quiz, get a certificate.
            </p>

            <form onSubmit={onHeroSearch} role="search" className="mt-4 flex max-w-lg gap-2 sm:mt-8">
              <label htmlFor="hero-search" className="sr-only">
                Search courses
              </label>
              <input
                id="hero-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses..."
                className="min-w-0 flex-1 rounded-xl border border-line bg-ink-2 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-lime focus:outline-none sm:px-4 sm:py-3 sm:text-base"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-lime px-3.5 py-2 text-sm font-semibold text-ink transition-opacity hover:opacity-90 sm:px-5 sm:py-3 sm:text-base"
              >
                Search
              </button>
            </form>
          </div>

          <div className="relative h-[180px] sm:h-[320px] lg:h-[490px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(198,244,50,0.20),transparent_62%)]"
            />
            <HeroScene3D className="relative h-full w-full" />
          </div>
        </div>
      </section>


            {}
      <section id="catalog" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6">
        <div className="mb-8 space-y-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Audience track">
            {AUDIENCE_TABS.map((t) => (
              <Pill
                key={t.value}
                active={audience === t.value}
                onClick={() => {
                  setSearch('');
                  setParams({ audience: t.value }, { replace: true });
                }}
              >
                {t.label}
              </Pill>
            ))}
          </div>

          {audience === 'kids' && (
            <KidsStoryBanner
              onPickQuest={({ q: nextQ, difficulty: nextDiff }) => {
                setSearch(nextQ);
                update({ category: '', q: nextQ, difficulty: nextDiff, audience: 'kids' });
              }}
            />
          )}

          {audience === 'adults' && (
            <AdultsRoadmap
              onSelectTrack={({ category: nextCat = '', q: nextQ = '', difficulty: nextDiff = 'all' }) => {
                setSearch(nextQ);
                update({ category: nextCat, q: nextQ, difficulty: nextDiff, audience: 'adults' });
              }}
            />
          )}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">

            <Pill active={!category} onClick={() => update({ category: '' })}>
              All categories
            </Pill>
            {categories.map((c) => (
              <Pill key={c.id} active={activeParent?.id === c.id} onClick={() => update({ category: c.slug })}>
                {c.name}
              </Pill>
            ))}
          </div>

          {activeParent?.children?.length ? (
            <div className="flex flex-wrap gap-2 border-l border-line pl-4">
              <Pill small active={category === activeParent.slug} onClick={() => update({ category: activeParent.slug })}>
                All {activeParent.name}
              </Pill>
              {activeParent.children.map((ch) => (
                <Pill small key={ch.id} active={category === ch.slug} onClick={() => update({ category: ch.slug })}>
                  {ch.name}
                </Pill>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Difficulty">
              {DIFFICULTIES.map((d) => (
                <Pill small key={d} active={difficulty === d} onClick={() => update({ difficulty: d })}>
                  {cap(d)}
                </Pill>
              ))}
            </div>

            <div className="flex items-center gap-3 text-sm">
              <label htmlFor="sort" className="text-white/40">
                Sort by
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => update({ sort: e.target.value })}
                className="rounded-lg border border-line bg-ink-2 px-3 py-2 text-white focus:border-lime focus:outline-none"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-8" aria-live="polite">
          {error ? (
            <Alert type="error">{error}</Alert>
          ) : loading ? (
            <div className="flex justify-center py-24">
              <Spinner />
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center">
              <p className="font-display text-2xl text-white">No courses match these filters.</p>
              <p className="mt-2 text-white/60">Try a different category or difficulty, or search with fewer words.</p>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-6 rounded-lg border border-line px-4 py-2 text-sm text-white hover:bg-ink-3"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <p className="mb-5 text-sm text-white/40">
                {courses.length} {courses.length === 1 ? 'course' : 'courses'}
              </p>
              <StaggerGrid
                key={`${q}|${category}|${difficulty}|${sort}`}
                className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </StaggerGrid>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

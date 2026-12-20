import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, FullScreenLoader, Spinner } from '../../components/ui/ui'
import { RevealSection, StaggerGrid, StaggerItem, TiltCard3D } from '../../components/ui/MotionPrimitives'
import { api, getErrorMessage } from '../../lib/api'
import { assetUrl } from '../tracks/CoursesCatalog'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'published', label: 'Published' },
  { key: 'draft', label: 'Draft' },
  { key: 'archived', label: 'Archived' },
]

const STATUS_STYLE = {
  published: 'border-lime/50 bg-lime/10 text-lime',
  draft: 'border-line bg-ink-3 text-zinc-300',
  archived: 'border-line bg-ink text-zinc-500',
}

const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)

function Kpi({ label, value, accent }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4">
      <span className="text-sm text-zinc-400">{label}</span>
      <span className={`font-display text-4xl leading-none ${accent ? 'text-lime' : 'text-white'}`}>{value}</span>
    </div>
  )
}

function CourseRow({ course, busy, error, confirming, onToggle, onArchive, onAskDelete, onCancelDelete, onDelete }) {
  const isPublished = course.status === 'published'
  const isArchived = course.status === 'archived'
  const thumb = course.thumbnail_url ? assetUrl(course.thumbnail_url) : null

  return (
    <Card className="overflow-hidden border border-line bg-ink-2 p-0">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-line bg-ink-3 sm:w-44">
          {thumb ? (
            <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-display text-4xl text-zinc-600">
              {(course.title || '?').charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[course.status] || STATUS_STYLE.draft}`}>
              {cap(course.status)}
            </span>
            {course.difficulty && (
              <span className="rounded-full border border-line bg-ink-3 px-2.5 py-0.5 text-xs text-zinc-300">
                {cap(course.difficulty)}
              </span>
            )}
          </div>
          <h3 className="mt-2 truncate font-display text-xl text-white">{course.title}</h3>
          {course.short_description && (
            <p className="mt-1 line-clamp-2 max-w-prose text-sm text-zinc-400">{course.short_description}</p>
          )}
          <p className="mt-2 text-sm text-zinc-500">
            {course.module_count ?? 0} {course.module_count === 1 ? 'module' : 'modules'} ·{' '}
            {course.lesson_count ?? 0} {course.lesson_count === 1 ? 'lesson' : 'lessons'}
            {course.updated_at && <> · Updated {new Date(course.updated_at).toLocaleDateString()}</>}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:w-44 sm:flex-col sm:items-stretch">
          <Link
            to={`/instructor/courses/${course.id}`}
            className="rounded-lg border border-line bg-ink-3 px-4 py-2 text-center text-sm font-medium text-white transition hover:border-lime hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
          >
            Edit Studio
          </Link>
          {!isArchived && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggle(course)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-lime ${
                isPublished ? 'border border-line bg-ink text-zinc-200 hover:border-zinc-500' : 'bg-lime text-ink hover:brightness-110'
              }`}
            >
              {busy && <Spinner />}
              {isPublished ? 'Unpublish' : 'Publish'}
            </button>
          )}
          {!isArchived ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onArchive(course, 'archived')}
              className="rounded-lg border border-line bg-ink px-4 py-2 text-sm text-zinc-300 transition hover:border-amber-400/60 hover:text-amber-200 disabled:opacity-60"
            >
              Archive
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => onArchive(course, 'draft')}
              className="rounded-lg border border-line bg-ink px-4 py-2 text-sm text-lime transition hover:border-lime disabled:opacity-60"
            >
              Restore to Draft
            </button>
          )}
          {!isPublished && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAskDelete(course.id)}
              className="rounded-lg px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-red-400"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="border-t border-line px-4 py-3">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {confirming && (
        <div className="flex flex-col gap-3 border-t border-red-500/30 bg-red-500/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-200">
            Delete “{course.title}” with all its modules and lessons? You can’t undo this.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancelDelete}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-zinc-300 hover:border-zinc-500"
            >
              Keep course
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(course)}
              className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-400 disabled:opacity-60"
            >
              Delete course
            </button>
          </div>
        </div>
      )}
    </Card>
  )
}

export default function InstructorDashboard() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [rowErrors, setRowErrors] = useState({})
  const [confirmId, setConfirmId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get('/instructor/courses')
      setCourses(data.data || [])
    } catch (err) {
      setLoadError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.status === 'published').length,
      drafts: courses.filter((c) => c.status === 'draft').length,
      lessons: courses.reduce((sum, c) => sum + (c.lesson_count || 0), 0),
    }),
    [courses]
  )

  const counts = useMemo(
    () => ({
      all: courses.length,
      published: stats.published,
      draft: stats.drafts,
      archived: courses.filter((c) => c.status === 'archived').length,
    }),
    [courses, stats]
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return courses.filter((c) => {
      if (tab !== 'all' && c.status !== tab) return false
      if (!q) return true
      return `${c.title} ${c.short_description || ''}`.toLowerCase().includes(q)
    })
  }, [courses, tab, query])

  const setRowError = (id, message) => setRowErrors((prev) => ({ ...prev, [id]: message }))

  async function toggleStatus(course) {
    const next = course.status === 'published' ? 'draft' : 'published'
    setBusyId(course.id)
    setRowError(course.id, '')
    try {
      const { data } = await api.patch(`/instructor/courses/${course.id}/status`, { status: next })
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, ...data.data, status: data.data?.status || next } : c)))
    } catch (err) {
      const message = getErrorMessage(err)
      setRowError(
        course.id,
        err?.response?.status === 422 && next === 'published'
          ? `Can’t publish yet. ${message} Publish at least one lesson in the Edit Studio first.`
          : message
      )
    } finally {
      setBusyId(null)
    }
  }

  async function setCourseStatus(course, next) {
    setBusyId(course.id)
    setRowError(course.id, '')
    try {
      const { data } = await api.patch(`/instructor/courses/${course.id}/status`, { status: next })
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, ...data.data, status: data.data?.status || next } : c)))
      setConfirmId(null)
    } catch (err) {
      setRowError(course.id, getErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  async function removeCourse(course) {
    setBusyId(course.id)
    setRowError(course.id, '')
    try {
      await api.delete(`/instructor/courses/${course.id}`)
      setCourses((prev) => prev.filter((c) => c.id !== course.id))
      setConfirmId(null)
    } catch (err) {
      setRowError(course.id, getErrorMessage(err))
      setConfirmId(null)
    } finally {
      setBusyId(null)
    }
  }

  if (loading && courses.length === 0 && !loadError) return <FullScreenLoader />

  return (
    <div className="min-h-screen bg-ink font-sans text-zinc-200">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <RevealSection>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-4xl text-white sm:text-5xl">Your courses</h1>
              <p className="mt-2 max-w-prose text-zinc-400">
                Build, publish and maintain everything you teach on HoheStack.
              </p>
            </div>
            <Link
              to="/instructor/courses/new"
              className="inline-flex items-center justify-center rounded-lg bg-lime px-5 py-2.5 font-semibold text-ink transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              + New Course
            </Link>
          </div>
        </RevealSection>

        <div className="mt-8">
          <TiltCard3D className="rounded-2xl border border-line bg-ink-2">
            <div className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
              <Kpi label="Total courses" value={stats.total} />
              <Kpi label="Published" value={stats.published} accent />
              <Kpi label="Drafts" value={stats.drafts} />
              <Kpi label="Total lessons" value={stats.lessons} />
            </div>
          </TiltCard3D>
        </div>

        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Filter courses by status" className="flex flex-wrap gap-1 rounded-xl border border-line bg-ink-2 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                type="button"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-lime ${
                  tab === t.key ? 'bg-lime text-ink' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label} <span className={tab === t.key ? 'text-ink/70' : 'text-zinc-600'}>{counts[t.key]}</span>
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your courses"
            aria-label="Search your courses"
            className="w-full rounded-lg border border-line bg-ink-2 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-lime focus:outline-none lg:w-80"
          />
        </div>

        {loadError && (
          <div className="mt-6">
            <Alert variant="error">{loadError}</Alert>
            <button type="button" onClick={load} className="mt-2 text-sm text-lime underline">
              Try again
            </button>
          </div>
        )}

        <div className="mt-6">
          {!loadError && visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-ink-2 px-6 py-16 text-center">
              <h2 className="font-display text-2xl text-white">
                {courses.length === 0 ? 'No courses yet' : 'No courses match'}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-zinc-400">
                {courses.length === 0
                  ? 'Create your first course, add a module and publish a lesson to go live.'
                  : 'Try another status tab or clear your search.'}
              </p>
              {courses.length === 0 && (
                <Link
                  to="/instructor/courses/new"
                  className="mt-6 inline-flex rounded-lg bg-lime px-5 py-2.5 font-semibold text-ink hover:brightness-110"
                >
                  + New Course
                </Link>
              )}
            </div>
          ) : (
            <StaggerGrid className="grid gap-4">
              {visible.map((course) => (
                <StaggerItem key={course.id}>
                  <CourseRow
                    course={course}
                    busy={busyId === course.id}
                    error={rowErrors[course.id]}
                    confirming={confirmId === course.id}
                    onToggle={toggleStatus}
                    onArchive={setCourseStatus}
                    onAskDelete={setConfirmId}
                    onCancelDelete={() => setConfirmId(null)}
                    onDelete={removeCourse}
                  />
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </div>
      </div>
    </div>
  )
}
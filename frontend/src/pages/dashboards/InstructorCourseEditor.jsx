import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Field, FullScreenLoader, Spinner } from '../../components/ui/ui'
import { RevealSection } from '../../components/ui/MotionPrimitives'
import { api, getErrorMessage, getFieldErrors } from '../../lib/api'
import { assetUrl, formatDuration } from '../tracks/CoursesCatalog'
import InstructorExercisesTab from '../../components/learning/InstructorExercisesTab';
import InstructorQuizzesTab from '../../components/learning/InstructorQuizzesTab';
import YouTubeEmbed, { getYouTubeId } from '../../components/ui/YouTubeEmbed';

// helpers 

const inputCls =
  'w-full rounded-lg border border-line bg-ink px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-lime focus:outline-none'
const ghostBtn =
  'rounded-lg border border-line bg-ink-3 px-3 py-1.5 text-sm text-zinc-200 transition hover:border-lime hover:text-lime disabled:opacity-40 disabled:hover:border-line disabled:hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-lime'
const dangerBtn =
  'rounded-lg px-3 py-1.5 text-sm text-red-400 transition hover:bg-red-500/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-red-400'

  const EMPTY_FORM = {
    title: '',
    category_id: '',
    short_description: '',
    description: '',
    difficulty: 'beginner',
    audience: 'all',
    story_theme: '',
    estimated_duration_minutes: '',
    pass_percentage: 70,
  }
  
  const EMPTY_LESSON = {
    title: '',
    content: '',
    video_url: '',
    story_intro: '',
    estimated_minutes: '',
    is_preview: false,
    status: 'draft',
  }  

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced']
const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)

function flattenCategories(tree = []) {
  const out = []
  tree.forEach((parent) => {
    if (parent.children?.length) {
      parent.children.forEach((child) =>
        out.push({ id: child.id, label: `${parent.name} › ${child.name}` })
      )
    } else {
      out.push({ id: parent.id, label: parent.name })
    }
  })
  return out
}

function move(list, index, dir) {
  const j = index + dir
  if (j < 0 || j >= list.length) return list
  const copy = [...list]
  ;[copy[index], copy[j]] = [copy[j], copy[index]]
  return copy
}

function formatBytes(n = 0) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

function renderMarkdown(src = '') {
  const esc = (s) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const inline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noreferrer noopener">$1</a>'
      )

  const lines = src.replace(/\r\n/g, '\n').split('\n')
  const html = []
  let i = 0
  let para = []
  let list = null

  const flushPara = () => {
    if (para.length) html.push(`<p>${inline(para.join(' '))}</p>`)
    para = []
  }
  const flushList = () => {
    if (list) html.push(`<${list.type}>${list.items.map((x) => `<li>${inline(x)}</li>`).join('')}</${list.type}>`)
    list = null
  }

  while (i < lines.length) {
    const line = lines[i]
    const fence = line.match(/^\s*(~~~|```)\s*([\w-]*)\s*$/)
    if (fence) {
      flushPara()
      flushList()
      const marker = fence[1]
      const lang = fence[2]
      const code = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        code.push(lines[i])
        i++
      }
      html.push(
        `<pre data-lang="${esc(lang)}"><code>${esc(code.join('\n'))}</code></pre>`
      )
      i++
      continue
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      flushPara()
      flushList()
      html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`)
      i++
      continue
    }
    const ul = line.match(/^\s*[-*]\s+(.*)$/)
    const ol = line.match(/^\s*\d+\.\s+(.*)$/)
    if (ul || ol) {
      flushPara()
      const type = ul ? 'ul' : 'ol'
      if (!list || list.type !== type) {
        flushList()
        list = { type, items: [] }
      }
      list.items.push((ul || ol)[1])
      i++
      continue
    }
    const quote = line.match(/^>\s?(.*)$/)
    if (quote) {
      flushPara()
      flushList()
      html.push(`<blockquote>${inline(quote[1])}</blockquote>`)
      i++
      continue
    }
    if (!line.trim()) {
      flushPara()
      flushList()
    } else {
      flushList()
      para.push(line.trim())
    }
    i++
  }
  flushPara()
  flushList()
  return html.join('\n')
}

const previewCls = [
  'text-sm leading-relaxed text-zinc-300',
  '[&_h1]:mb-3 [&_h1]:font-display [&_h1]:text-3xl [&_h1]:text-white',
  '[&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-white',
  '[&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-white',
  '[&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6',
  '[&_a]:text-lime [&_a]:underline [&_strong]:text-white',
  '[&_code]:rounded [&_code]:bg-ink-3 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.85em] [&_code]:text-lime',
  '[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-line [&_pre]:bg-ink [&_pre]:p-4',
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-zinc-200',
  '[&_blockquote]:border-l-2 [&_blockquote]:border-lime [&_blockquote]:pl-4 [&_blockquote]:text-zinc-400',
].join(' ')

function StatusPill({ status }) {
  const styles = {
    published: 'border-lime/50 bg-lime/10 text-lime',
    draft: 'border-line bg-ink-3 text-zinc-300',
    archived: 'border-line bg-ink text-zinc-500',
  }
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${styles[status] || styles.draft}`}>
      {cap(status || 'draft')}
    </span>
  )
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-ink px-3 py-2.5">
      <span>
        <span className="block text-sm text-white">{label}</span>
        {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
          checked ? 'bg-lime' : 'bg-ink-3 ring-1 ring-line'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${
            checked ? 'left-[22px] bg-ink' : 'left-0.5 bg-zinc-400'
          }`}
        />
      </button>
    </label>
  )
}

// Lesson drawer

function LessonDrawer({ moduleId, lessonId: initialLessonId, onClose, onChanged }) {
  const [lessonId, setLessonId] = useState(initialLessonId)
  const [form, setForm] = useState(EMPTY_LESSON)
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(Boolean(initialLessonId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [pane, setPane] = useState('split')
  const [uploading, setUploading] = useState(false)
  const [resTitle, setResTitle] = useState('')
  const [resError, setResError] = useState('')
  const taRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    if (!initialLessonId) return
    let alive = true
    ;(async () => {
      try {
        const { data } = await api.get(`/instructor/lessons/${initialLessonId}`)
        if (!alive) return
        const l = data.data
        setForm({
          title: l.title || '',
          content: l.content || '',
          video_url: l.video_url || '',
          story_intro: l.story_intro || '',
          estimated_minutes: l.estimated_minutes ?? '',
          is_preview: Boolean(l.is_preview),
          status: l.status || 'draft',
        })
        setResources(l.resources || [])
      } catch (err) {
        if (alive) setError(getErrorMessage(err))
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [initialLessonId])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const preview = useMemo(() => renderMarkdown(form.content), [form.content])

  function insert(before, after = '', placeholder = '') {
    const el = taRef.current
    const start = el ? el.selectionStart : form.content.length
    const end = el ? el.selectionEnd : form.content.length
    const selected = form.content.slice(start, end) || placeholder
    const next = form.content.slice(0, start) + before + selected + after + form.content.slice(end)
    set({ content: next })
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + selected.length)
    })
  }

  const toolbar = [
    { label: 'Heading', run: () => insert('\n## ', '\n', 'Heading') },
    { label: 'Bold', run: () => insert('**', '**', 'bold text') },
    { label: 'Inline code', run: () => insert('`', '`', 'code') },
    { label: 'List', run: () => insert('\n- ', '\n', 'List item') },
    { label: 'Link', run: () => insert('[', '](https://)', 'link text') },
    { label: 'JS snippet', run: () => insert('\n~~~js\n', '\n~~~\n', "console.log('Hello, HoheStack')") },
    { label: 'HTML snippet', run: () => insert('\n~~~html\n', '\n~~~\n', '<h1>Hello</h1>') },
  ]

  async function save(closeAfter) {
    setSaving(true)
    setError('')
    setNotice('')
    setFieldErrors({})
    const body = {
      title: form.title.trim(),
      content: form.content,
      video_url: form.video_url.trim() || null,
      story_intro: form.story_intro.trim() || null,
      is_preview: form.is_preview,
      status: form.status,
    }
    if (form.estimated_minutes !== '') body.estimated_minutes = Number(form.estimated_minutes)
    try {
      if (lessonId) {
        await api.patch(`/instructor/lessons/${lessonId}`, body)
      } else {
        const { data } = await api.post(`/instructor/modules/${moduleId}/lessons`, body)
        setLessonId(data.data.id)
      }
      await onChanged()
      if (closeAfter) onClose()
      else setNotice(lessonId ? 'Lesson saved.' : 'Lesson created. You can now attach resources.')
    } catch (err) {
      setError(getErrorMessage(err))
      setFieldErrors(getFieldErrors(err) || {})
    } finally {
      setSaving(false)
    }
  }

  async function uploadResource(file) {
    if (!file || !lessonId) return
    setUploading(true)
    setResError('')
    const fd = new FormData()
    fd.append('file', file)
    if (resTitle.trim()) fd.append('title', resTitle.trim())
    try {
      const { data } = await api.post(`/instructor/lessons/${lessonId}/resources`, fd)
      setResources((r) => [...r, data.data])
      setResTitle('')
      if (fileRef.current) fileRef.current.value = ''
      onChanged()
    } catch (err) {
      setResError(getErrorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  async function deleteResource(id) {
    setResError('')
    try {
      await api.delete(`/instructor/resources/${id}`)
      setResources((r) => r.filter((x) => x.id !== id))
      onChanged()
    } catch (err) {
      setResError(getErrorMessage(err))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Lesson editor">
      <button type="button" aria-label="Close lesson editor" onClick={onClose} className="absolute inset-0 bg-black/70" />
      <div className="relative flex h-full w-full max-w-6xl flex-col border-l border-line bg-ink-2 shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-2xl text-white">{lessonId ? 'Edit lesson' : 'New lesson'}</h2>
            <p className="text-xs text-zinc-500">Write in Markdown. Code blocks use ~~~js or ~~~html fences.</p>
          </div>
          <button type="button" onClick={onClose} className={ghostBtn}>
            Close
          </button>
        </header>

        {loading ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {error && <Alert variant="error">{error}</Alert>}
            {notice && <Alert variant="success">{notice}</Alert>}

            <div className="grid gap-4 md:grid-cols-[1fr_140px]">
              <Field label="Lesson title" error={fieldErrors.title}>
                <input
                  className={inputCls}
                  value={form.title}
                  onChange={(e) => set({ title: e.target.value })}
                  placeholder="e.g. Variables and data types"
                />
              </Field>
              <Field label="Minutes" error={fieldErrors.estimated_minutes}>
                <input
                  type="number"
                  min="0"
                  className={inputCls}
                  value={form.estimated_minutes}
                  onChange={(e) => set({ estimated_minutes: e.target.value })}
                />
              </Field>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Toggle
                checked={form.is_preview}
                onChange={(v) => set({ is_preview: v })}
                label="Free preview"
                hint="Anyone can read this lesson without enrolling."
              />
              <Toggle
                checked={form.status === 'published'}
                onChange={(v) => set({ status: v ? 'published' : 'draft' })}
                label={form.status === 'published' ? 'Published' : 'Draft'}
                hint="Only published lessons are visible to learners."
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="YouTube video URL (optional)" error={fieldErrors.video_url}>
                <input
                  type="url"
                  className={inputCls}
                  value={form.video_url}
                  onChange={(e) => set({ video_url: e.target.value })}
                  placeholder="https://youtube.com..."
                  />
                  {form.video_url.trim() && !getYouTubeId(form.video_url.trim()) && (
                    <p className="mt-1 text-xs text-amber-300">
                      Use a valid https://youtube.com... or https://youtu.be... link.
                    </p>
                  )}  
              </Field>
              <Field label="Kids Story Intro / Clue (optional)" error={fieldErrors.story_intro}>
                <textarea
                  className={`${inputCls} h-20`}
                  value={form.story_intro}
                  onChange={(e) => set({ story_intro: e.target.value })}
                  placeholder="Short story hook shown before the lesson..."
                />
              </Field>
            </div>

            {getYouTubeId(form.video_url.trim()) && (
              <div className="max-w-lg">
                <YouTubeEmbed url={form.video_url.trim()} title={form.title || 'Preview'} />
              </div>
            )}

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {toolbar.map((t) => (
                    <button key={t.label} type="button" onClick={t.run} className={ghostBtn}>
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1 rounded-lg border border-line bg-ink p-0.5 lg:hidden">
                  {['write', 'preview'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPane(p)}
                      className={`rounded-md px-3 py-1 text-xs ${
                        (pane === 'split' ? 'write' : pane) === p ? 'bg-lime text-ink' : 'text-zinc-400'
                      }`}
                    >
                      {cap(p)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <div className={pane === 'preview' ? 'hidden lg:block' : ''}>
                  <textarea
                    ref={taRef}
                    value={form.content}
                    onChange={(e) => set({ content: e.target.value })}
                    spellCheck={false}
                    aria-label="Lesson content in Markdown"
                    className={`${inputCls} h-[420px] resize-y font-mono leading-relaxed`}
                    placeholder={'## What you will learn\n\nWrite your lesson here...'}
                  />
                  {fieldErrors.content && <p className="mt-1 text-xs text-red-400">{fieldErrors.content}</p>}
                </div>
                <div
                  className={`h-[420px] overflow-y-auto rounded-lg border border-line bg-ink-3/50 p-4 ${
                    pane === 'write' || pane === 'split' ? 'hidden lg:block' : ''
                  }`}
                >
                  {form.content.trim() ? (
                    <div className={previewCls} dangerouslySetInnerHTML={{ __html: preview }} />
                  ) : (
                    <p className="text-sm text-zinc-500">Your live preview appears here as you type.</p>
                  )}
                </div>
              </div>
            </div>

            <section className="rounded-xl border border-line bg-ink p-4">
              <h3 className="font-display text-lg text-white">Resources</h3>
              {!lessonId ? (
                <p className="mt-1 text-sm text-zinc-500">Save the lesson first, then attach files for learners to download.</p>
              ) : (
                <>
                  {resError && (
                    <div className="mt-3">
                      <Alert variant="error">{resError}</Alert>
                    </div>
                  )}
                  <ul className="mt-3 divide-y divide-line">
                    {resources.length === 0 && <li className="py-2 text-sm text-zinc-500">No files attached yet.</li>}
                    {resources.map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                        <a
                          href={assetUrl(r.file_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-0 truncate text-sm text-lime hover:underline"
                        >
                          {r.title}
                          <span className="ml-2 text-xs text-zinc-500">{formatBytes(r.size_bytes)}</span>
                        </a>
                        <button type="button" onClick={() => deleteResource(r.id)} className={dangerBtn}>
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      className={inputCls}
                      value={resTitle}
                      onChange={(e) => setResTitle(e.target.value)}
                      placeholder="File title (optional)"
                      aria-label="Resource title"
                    />
                    <input
                      ref={fileRef}
                      type="file"
                      disabled={uploading}
                      onChange={(e) => uploadResource(e.target.files?.[0])}
                      aria-label="Upload resource file"
                      className="w-full text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-ink-3 file:px-3 file:py-2 file:text-sm file:text-white sm:w-auto"
                    />
                    {uploading && <Spinner />}
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
          <button type="button" onClick={onClose} className={ghostBtn}>
            Cancel
          </button>
          <button type="button" disabled={saving || loading} onClick={() => save(false)} className={ghostBtn}>
            Save lesson
          </button>
          <Button type="button" disabled={saving || loading} onClick={() => save(true)}>
            {saving ? 'Saving…' : 'Save and close'}
          </Button>
        </footer>
      </div>
    </div>
  )
}

// Module card 

function ModuleCard({
  module: mod,
  index,
  total,
  open,
  onToggle,
  onMove,
  onSaved,
  onDelete,
  onMoveLesson,
  onOpenLesson,
  onDeleteLesson,
}) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(mod.title)
  const [description, setDescription] = useState(mod.description || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmLesson, setConfirmLesson] = useState(null)

  async function saveModule() {
    setBusy(true)
    setError('')
    try {
      await api.patch(`/instructor/modules/${mod.id}`, { title: title.trim(), description: description.trim() })
      await onSaved()
      setEditing(false)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const lessons = mod.lessons || []

  return (
    <Card className="overflow-hidden border border-line bg-ink-2 p-0">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-lime"
        >
          <span className={`text-lime transition-transform ${open ? 'rotate-90' : ''}`}>▸</span>
          <span className="min-w-0">
            <span className="block truncate font-display text-lg text-white">
              Module {index + 1}: {mod.title}
            </span>
            <span className="block text-xs text-zinc-500">
              {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
            </span>
          </span>
        </button>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" disabled={index === 0} onClick={() => onMove(-1)} className={ghostBtn} aria-label="Move module up">
            Move up
          </button>
          <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} className={ghostBtn} aria-label="Move module down">
            Move down
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v)
              setTitle(mod.title)
              setDescription(mod.description || '')
            }}
            className={ghostBtn}
          >
            {editing ? 'Cancel' : 'Rename'}
          </button>
          <button type="button" onClick={() => setConfirmDelete(true)} className={dangerBtn}>
            Delete
          </button>
        </div>
      </div>

      {confirmDelete && (
        <div className="flex flex-col gap-2 border-t border-red-500/30 bg-red-500/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-200">Delete this module and its {lessons.length} lessons?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirmDelete(false)} className={ghostBtn}>
              Keep module
            </button>
            <button
              type="button"
              onClick={() => onDelete(mod.id).catch((e) => setError(getErrorMessage(e)))}
              className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-400"
            >
              Delete module
            </button>
          </div>
        </div>
      )}

      {editing && (
        <div className="space-y-3 border-t border-line bg-ink px-4 py-4">
          <Field label="Module title">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Description">
            <textarea className={`${inputCls} h-20`} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Button type="button" disabled={busy || !title.trim()} onClick={saveModule}>
            {busy ? 'Saving…' : 'Save module'}
          </Button>
        </div>
      )}

      {error && (
        <div className="border-t border-line px-4 py-3">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {open && (
        <div className="border-t border-line px-4 py-3">
          {mod.description && <p className="mb-3 text-sm text-zinc-400">{mod.description}</p>}
          {lessons.length === 0 && <p className="py-2 text-sm text-zinc-500">No lessons yet. Add the first one below.</p>}
          <ul className="space-y-2">
            {lessons.map((lesson, li) => (
              <li key={lesson.id} className="rounded-lg border border-line bg-ink px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-white">{lesson.title}</span>
                      {lesson.is_preview && (
                        <span className="rounded-full border border-lime/40 px-2 py-0.5 text-xs text-lime">Free preview</span>
                      )}
                      <StatusPill status={lesson.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {lesson.estimated_minutes ? formatDuration(lesson.estimated_minutes) : 'No duration set'}
                      {lesson.resources?.length > 0 && ` · ${lesson.resources.length} ${lesson.resources.length === 1 ? 'file' : 'files'}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" disabled={li === 0} onClick={() => onMoveLesson(mod.id, li, -1)} className={ghostBtn}>
                      Move up
                    </button>
                    <button type="button" disabled={li === lessons.length - 1} onClick={() => onMoveLesson(mod.id, li, 1)} className={ghostBtn}>
                      Move down
                    </button>
                    <button type="button" onClick={() => onOpenLesson(mod.id, lesson.id)} className={ghostBtn}>
                      Edit
                    </button>
                    <button type="button" onClick={() => setConfirmLesson(lesson.id)} className={dangerBtn}>
                      Delete
                    </button>
                  </div>
                </div>
                {confirmLesson === lesson.id && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-red-500/5 px-3 py-2">
                    <span className="text-sm text-red-200">Delete “{lesson.title}”?</span>
                    <span className="flex gap-2">
                      <button type="button" onClick={() => setConfirmLesson(null)} className={ghostBtn}>
                        Keep lesson
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDeleteLesson(lesson.id)
                            .then(() => setConfirmLesson(null))
                            .catch((e) => setError(getErrorMessage(e)))
                        }
                        className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-400"
                      >
                        Delete lesson
                      </button>
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onOpenLesson(mod.id, null)} className="mt-3 rounded-lg border border-dashed border-lime/50 px-4 py-2 text-sm text-lime transition hover:bg-lime/10">
            + Add lesson
          </button>
        </div>
      )}
    </Card>
  )
}

// Main page 

export default function InstructorCourseEditor() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const isNew = !courseId

  const [tab, setTab] = useState('details')
  const [course, setCourse] = useState(null)
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [objectives, setObjectives] = useState([''])
  const [thumbFile, setThumbFile] = useState(null)
  const [thumbPreview, setThumbPreview] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [thumbBusy, setThumbBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [openModules, setOpenModules] = useState({})
  const [newModule, setNewModule] = useState({ title: '', description: '' })
  const [addingModule, setAddingModule] = useState(false)
  const [curriculumError, setCurriculumError] = useState('')
  const [drawer, setDrawer] = useState(null)
  const fileInputRef = useRef(null)

  const categoryOptions = useMemo(() => flattenCategories(categories), [categories])
  const modules = course?.modules || []

  const applyCourse = useCallback((c) => {
    setCourse(c)
    setForm({
      title: c.title || '',
      category_id: c.category_id ?? c.category?.id ?? '',
      short_description: c.short_description || '',
      description: c.description || '',
      difficulty: c.difficulty || 'beginner',
      audience: c.audience || 'all',
      story_theme: c.story_theme || '',
      estimated_duration_minutes: c.estimated_duration_minutes ?? '',
      pass_percentage: c.pass_percentage ?? 70,
    })
    const list = (c.objectives || []).slice().sort((a, b) => a.position - b.position).map((o) => o.objective)
    setObjectives(list.length ? list : [''])
  }, [])

  const reload = useCallback(
    async (initial = false) => {
      if (!courseId) return
      try {
        const { data } = await api.get(`/instructor/courses/${courseId}`)
        if (initial) applyCourse(data.data)
        else setCourse(data.data)
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        if (initial) setLoading(false)
      }
    },
    [courseId, applyCourse]
  )

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.data || []))
      .catch((err) => setError(getErrorMessage(err)))
  }, [])

  useEffect(() => {
    if (isNew) {
      setCourse(null)
      setForm(EMPTY_FORM)
      setObjectives([''])
      setThumbFile(null)
      setTab('details')
      setLoading(false)
      return
    }
    setLoading(true)
    reload(true)
  }, [isNew, courseId, reload])

  useEffect(() => {
    if (!thumbFile) return undefined
    const url = URL.createObjectURL(thumbFile)
    setThumbPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [thumbFile])

  const setField = (patch) => setForm((f) => ({ ...f, ...patch }))
  const cleanObjectives = () => objectives.map((o) => o.trim()).filter(Boolean)

  /* ---- thumbnail ---- */
  async function handleThumb(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file for the thumbnail (PNG, JPG or WebP).')
      return
    }
    setError('')
    if (isNew) {
      setThumbFile(file)
      return
    }
    setThumbBusy(true)
    const fd = new FormData()
    fd.append('thumbnail', file)
    try {
      const { data } = await api.post(`/instructor/courses/${courseId}/thumbnail`, fd)
      setThumbFile(null)
      setCourse((c) => ({ ...c, thumbnail_url: data.data.thumbnail_url }))
      setSuccess('Thumbnail updated.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setThumbBusy(false)
    }
  }

  /* ---- save details ---- */
  async function saveDetails(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    setFieldErrors({})
    const body = {
      title: form.title.trim(),
      category_id: Number(form.category_id),
      short_description: form.short_description.trim(),
      difficulty: form.difficulty,
      audience: form.audience,
      story_theme: form.story_theme.trim() || null,
      pass_percentage: Number(form.pass_percentage),
    }
    if (form.estimated_duration_minutes !== '') body.estimated_duration_minutes = Number(form.estimated_duration_minutes)
    try {
      if (isNew) {
        if (form.description.trim()) body.description = form.description.trim()
        const objs = cleanObjectives()
        if (objs.length) body.objectives = objs
        const { data } = await api.post('/instructor/courses', body)
        const id = data.data.id
        if (thumbFile) {
          const fd = new FormData()
          fd.append('thumbnail', thumbFile)
          try {
            await api.post(`/instructor/courses/${id}/thumbnail`, fd)
          } catch {
            /* course exists; thumbnail can be re-uploaded from the editor */
          }
        }
        navigate(`/instructor/courses/${id}`, { replace: true })
      } else {
        body.description = form.description.trim()
        await api.patch(`/instructor/courses/${courseId}`, body)
        await api.put(`/instructor/courses/${courseId}/objectives`, { objectives: cleanObjectives() })
        await reload(true)
        setSuccess('Course details saved.')
      }
    } catch (err) {
      setError(getErrorMessage(err))
      setFieldErrors(getFieldErrors(err) || {})
    } finally {
      setSaving(false)
    }
  }

  // modules
  const patchModules = (fn) => setCourse((c) => ({ ...c, modules: fn(c.modules || []) }))

  async function addModule(e) {
    e.preventDefault()
    if (!newModule.title.trim()) return
    setAddingModule(true)
    setCurriculumError('')
    try {
      const body = { title: newModule.title.trim() }
      if (newModule.description.trim()) body.description = newModule.description.trim()
      const { data } = await api.post(`/instructor/courses/${courseId}/modules`, body)
      setNewModule({ title: '', description: '' })
      await reload()
      setOpenModules((o) => ({ ...o, [data.data.id]: true }))
    } catch (err) {
      setCurriculumError(getErrorMessage(err))
    } finally {
      setAddingModule(false)
    }
  }

  async function moveModule(index, dir) {
    const next = move(modules, index, dir)
    if (next === modules) return
    patchModules(() => next)
    try {
      await api.put(`/instructor/courses/${courseId}/modules/reorder`, { ids: next.map((m) => m.id) })
    } catch (err) {
      setCurriculumError(getErrorMessage(err))
      reload()
    }
  }

  async function deleteModule(id) {
    await api.delete(`/instructor/modules/${id}`)
    await reload()
  }

  // lessons
  async function moveLesson(moduleId, index, dir) {
    const mod = modules.find((m) => m.id === moduleId)
    const next = move(mod.lessons, index, dir)
    if (next === mod.lessons) return
    patchModules((list) => list.map((m) => (m.id === moduleId ? { ...m, lessons: next } : m)))
    try {
      await api.put(`/instructor/modules/${moduleId}/lessons/reorder`, { ids: next.map((l) => l.id) })
    } catch (err) {
      setCurriculumError(getErrorMessage(err))
      reload()
    }
  }

  async function deleteLesson(id) {
    await api.delete(`/instructor/lessons/${id}`)
    await reload()
  }

  // render
  if (loading) return <FullScreenLoader />

  const currentThumb = thumbFile ? thumbPreview : course?.thumbnail_url ? assetUrl(course.thumbnail_url) : ''

  const tabs = [
    { key: 'details', label: 'Details & media' },
    { key: 'curriculum', label: 'Curriculum', disabled: isNew },
    { key: 'exercises', label: 'Exercises', disabled: isNew },
    { key: 'quizzes', label: 'Quizzes', disabled: isNew },
  ];  

  return (
    <div className="min-h-screen bg-ink font-sans text-zinc-200">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <RevealSection>
          <Link to="/instructor" className="text-sm text-zinc-400 hover:text-lime">
            ‹ Back to your courses
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl text-white sm:text-4xl">
              {isNew ? 'New course' : form.title || 'Untitled course'}
            </h1>
            {course && <StatusPill status={course.status} />}
          </div>
          {isNew && (
            <p className="mt-2 text-sm text-zinc-400">
              Save the details first. The curriculum builder unlocks right after.
            </p>
          )}
        </RevealSection>

        <div role="tablist" className="mt-6 flex gap-1 border-b border-line">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              disabled={t.disabled}
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-lime ${
                tab === t.key ? 'border-lime text-lime' : 'border-transparent text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          {error && <Alert variant="error">{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}
        </div>

        {tab === 'details' && (
          <form onSubmit={saveDetails} className="mt-6 space-y-6">
            <Card className="space-y-5 border border-line bg-ink-2 p-5">
              <Field label="Course title" error={fieldErrors.title}>
                <input
                  className={inputCls}
                  value={form.title}
                  onChange={(e) => setField({ title: e.target.value })}
                  placeholder="e.g. JavaScript from zero to confident"
                  required
                />
              </Field>

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Category" error={fieldErrors.category_id}>
                  <select
                    className={inputCls}
                    value={form.category_id}
                    onChange={(e) => setField({ category_id: e.target.value })}
                    required
                  >
                    <option value="" disabled>
                      Choose a category
                    </option>
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Difficulty" error={fieldErrors.difficulty}>
                  <select className={inputCls} value={form.difficulty} onChange={(e) => setField({ difficulty: e.target.value })}>
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {cap(d)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Audience track" error={fieldErrors.audience}>
                  <select className={inputCls} value={form.audience} onChange={(e) => setField({ audience: e.target.value })}>
                    <option value="all">All learners</option>
                    <option value="kids">Kids Explorer (7–14)</option>
                    <option value="adults">Adults / Pro (15+)</option>
                  </select>
                </Field>
                <Field label="Kids story theme badge (optional)" error={fieldErrors.story_theme}>
                  <input
                    className={inputCls}
                    value={form.story_theme}
                    onChange={(e) => setField({ story_theme: e.target.value })}
                    placeholder="e.g. Web Village Quest"
                    maxLength={100}
                  />
                </Field>
              </div>

              <Field label="Short description" error={fieldErrors.short_description}>
                <textarea
                  className={`${inputCls} h-20`}
                  value={form.short_description}
                  onChange={(e) => setField({ short_description: e.target.value })}
                  placeholder="One or two sentences shown on course cards."
                  maxLength={300}
                  required
                />
              </Field>

              <Field label="Full description" error={fieldErrors.description}>
                <textarea
                  className={`${inputCls} h-40`}
                  value={form.description}
                  onChange={(e) => setField({ description: e.target.value })}
                  placeholder="Who is this for, and what will they be able to build?"
                />
              </Field>

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Estimated duration (minutes)" error={fieldErrors.estimated_duration_minutes}>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    value={form.estimated_duration_minutes}
                    onChange={(e) => setField({ estimated_duration_minutes: e.target.value })}
                  />
                </Field>
                <Field label="Pass percentage" error={fieldErrors.pass_percentage}>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className={inputCls}
                    value={form.pass_percentage}
                    onChange={(e) => setField({ pass_percentage: e.target.value })}
                  />
                </Field>
              </div>
            </Card>

            <Card className="border border-line bg-ink-2 p-5">
              <h2 className="font-display text-xl text-white">Thumbnail</h2>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  handleThumb(e.dataTransfer.files?.[0])
                }}
                className={`mt-3 flex flex-col items-center gap-4 rounded-xl border-2 border-dashed p-4 transition sm:flex-row ${
                  dragOver ? 'border-lime bg-lime/5' : 'border-line'
                }`}
              >
                <div className="aspect-video w-full overflow-hidden rounded-lg border border-line bg-ink-3 sm:w-56">
                  {currentThumb ? (
                    <img src={currentThumb} alt="Course thumbnail preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-zinc-600">No image yet</div>
                  )}
                </div>
                <div className="text-center sm:text-left">
                  <p className="text-sm text-zinc-300">Drag an image here, or choose a file.</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    16:9 works best.{isNew && ' It uploads when you create the course.'}
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleThumb(e.target.files?.[0])}
                  />
                  <button type="button" disabled={thumbBusy} onClick={() => fileInputRef.current?.click()} className={`${ghostBtn} mt-3 inline-flex items-center gap-2`}>
                    {thumbBusy && <Spinner />}
                    {currentThumb ? 'Replace image' : 'Choose image'}
                  </button>
                </div>
              </div>
            </Card>

            <Card className="border border-line bg-ink-2 p-5">
              <h2 className="font-display text-xl text-white">What you’ll learn</h2>
              <p className="mt-1 text-sm text-zinc-500">Short outcomes, one per line.</p>
              <ul className="mt-4 space-y-2">
                {objectives.map((obj, i) => (
                  <li key={i} className="flex gap-2">
                    <input
                      className={inputCls}
                      value={obj}
                      aria-label={`Objective ${i + 1}`}
                      onChange={(e) => setObjectives((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
                      placeholder="e.g. Build a REST API with Express"
                    />
                    <button type="button" disabled={i === 0} onClick={() => setObjectives((l) => move(l, i, -1))} className={ghostBtn} aria-label="Move objective up">
                      ↑
                    </button>
                    <button type="button" disabled={i === objectives.length - 1} onClick={() => setObjectives((l) => move(l, i, 1))} className={ghostBtn} aria-label="Move objective down">
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => setObjectives((l) => (l.length === 1 ? [''] : l.filter((_, j) => j !== i)))}
                      className={dangerBtn}
                      aria-label="Remove objective"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => setObjectives((l) => [...l, ''])} className={`${ghostBtn} mt-3`}>
                + Add objective
              </button>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : isNew ? 'Create course' : 'Save changes'}
              </Button>
            </div>
          </form>
        )}

        {tab === 'curriculum' && !isNew && (
          <div className="mt-6 space-y-4">
            {curriculumError && <Alert variant="error">{curriculumError}</Alert>}

            {modules.length === 0 && (
              <div className="rounded-2xl border border-dashed border-line bg-ink-2 px-6 py-12 text-center">
                <h2 className="font-display text-2xl text-white">Start with a module</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-400">
                  Modules group related lessons. Add one below, then fill it with lessons.
                </p>
              </div>
            )}

            {modules.map((m, i) => (
              <ModuleCard
                key={m.id}
                module={m}
                index={i}
                total={modules.length}
                open={Boolean(openModules[m.id])}
                onToggle={() => setOpenModules((o) => ({ ...o, [m.id]: !o[m.id] }))}
                onMove={(dir) => moveModule(i, dir)}
                onSaved={reload}
                onDelete={deleteModule}
                onMoveLesson={moveLesson}
                onOpenLesson={(moduleId, lessonId) => setDrawer({ moduleId, lessonId })}
                onDeleteLesson={deleteLesson}
              />
            ))}

            <Card className="border border-line bg-ink-2 p-5">
              <form onSubmit={addModule} className="space-y-3">
                <h2 className="font-display text-lg text-white">Add a module</h2>
                <input
                  className={inputCls}
                  value={newModule.title}
                  onChange={(e) => setNewModule((n) => ({ ...n, title: e.target.value }))}
                  placeholder="Module title"
                  aria-label="Module title"
                />
                <textarea
                  className={`${inputCls} h-16`}
                  value={newModule.description}
                  onChange={(e) => setNewModule((n) => ({ ...n, description: e.target.value }))}
                  placeholder="Description (optional)"
                  aria-label="Module description"
                />

                <Button type="submit" disabled={addingModule || !newModule.title.trim()}>
                  {addingModule ? 'Adding…' : 'Add module'}
                </Button>
              </form>
            </Card>
          </div>
        )}

        {tab === 'exercises' && !isNew && (
          <div className="mt-6">
            <InstructorExercisesTab
              courseId={courseId}
              lessons={modules.flatMap((m) => m.lessons ?? [])}
            />
          </div>
        )}

        {tab === 'quizzes' && !isNew && (
          <div className="mt-6">
            <InstructorQuizzesTab courseId={courseId} modules={modules} />
          </div>
        )}
      </div>


      {drawer && (
        <LessonDrawer
          key={`${drawer.moduleId}-${drawer.lessonId ?? 'new'}`}
          moduleId={drawer.moduleId}
          lessonId={drawer.lessonId}
          onClose={() => setDrawer(null)}
          onChanged={() => reload()}
        />
      )}
    </div>
  )
}
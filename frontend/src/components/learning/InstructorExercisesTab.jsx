import { useCallback, useEffect, useState } from 'react';
import { api, getErrorMessage, getFieldErrors } from '../../lib/api';
import { Alert, Button, Card, Field, Spinner } from '../ui/ui';

const TYPES = [
  ['html_css_js', 'HTML, CSS and JS'],
  ['javascript_function', 'JavaScript function'],
  ['output_match', 'Output match'],
];

const TESTS = {
  selector_exists: { name: 'Element exists', fields: ['selector'] },
  text_includes: { name: 'Text includes', fields: ['selector', 'value'] },
  text_equals: { name: 'Text equals', fields: ['selector', 'value'] },
  css_property: { name: 'CSS property', fields: ['selector', 'property', 'value'] },
  js_return: { name: 'Function returns', fields: ['call', 'expect'] },
  console_includes: { name: 'Console includes', fields: ['value'] },
};

const FIELD_META = {
  selector: ['CSS selector', '.card h2'],
  property: ['CSS property', 'display'],
  value: ['Expected value', 'flex'],
  call: ['Function call', 'add(2, 3)'],
  expect: ['Expected result', '5, true, [1,2] or hello'],
};

const LANGS = ['Html', 'Css', 'Js'];

const control =
  'w-full rounded-lg border border-line bg-ink-2 px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-lime';
const quietButton =
  'rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-ink-3 focus-visible:ring-2 focus-visible:ring-lime disabled:opacity-50';

const parseExpect = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

const formatExpect = (v) => {
  if (v === undefined) return '';
  return typeof v === 'string' && parseExpect(v) === v ? v : JSON.stringify(v);
};

const readConfig = (config) => (typeof config === 'string' ? parseExpect(config) : config) || {};

const newKey = () => Math.random().toString(36).slice(2);

const emptyTest = () => ({
  _key: newKey(),
  type: 'selector_exists',
  label: '',
  selector: '',
  property: '',
  value: '',
  call: '',
  expect: '',
});

function toForm(exercise, position) {
  const e = exercise || {};
  const form = {
    lessonId: e.lessonId ?? '',
    title: e.title ?? '',
    instructions: e.instructions ?? '',
    exerciseType: e.exerciseType ?? 'html_css_js',
    hint: e.hint ?? '',
    points: e.points ?? 10,
    position: e.position ?? position,
    isRequired: e.isRequired === undefined ? true : Boolean(e.isRequired),
    status: e.status ?? 'draft',
    tests: (readConfig(e.checkConfig).tests ?? []).map((t) => ({
      ...emptyTest(),
      ...t,
      expect: formatExpect(t.expect),
    })),
  };
  for (const kind of ['starter', 'solution']) {
    for (const lang of LANGS) form[kind + lang] = e[kind + lang] ?? '';
  }
  return form;
}

function toPayload(form, config) {
  const { tests, ...rest } = form;
  return {
    ...rest,
    title: form.title.trim(),
    lessonId: form.lessonId === '' ? null : Number(form.lessonId),
    points: Number(form.points),
    position: Number(form.position),
    checkConfig: {
      ...config,
      tests: tests.map((t) => {
        const test = { type: t.type, label: t.label.trim() };
        for (const f of TESTS[t.type].fields) {
          test[f] = f === 'expect' ? parseExpect(t.expect) : t[f];
        }
        return test;
      }),
    },
  };
}

function validate(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = 'Enter a title.';
  if (!form.instructions.trim()) errors.instructions = 'Enter instructions.';
  if (form.status === 'published' && form.tests.length === 0) {
    errors.checkConfig = 'Add at least one test before publishing.';
  }
  const bad = form.tests.findIndex(
    (t) => !t.label.trim() || TESTS[t.type].fields.some((f) => !String(t[f]).trim()),
  );
  if (bad !== -1) errors.checkConfig = `Fill in every field of test ${bad + 1}.`;
  return errors;
}

function StatusBadge({ status }) {
  const tone = status === 'published' ? 'bg-lime text-ink' : 'border border-line bg-ink-3';
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{status}</span>;
}

function Select({ label, value, onChange, options, error }) {
  return (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <select className={control} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
      {error && <span className="block text-red-400">{error}</span>}
    </label>
  );
}

function CodeEditor({ title, kind, form, set }) {
  const [lang, setLang] = useState('Html');
  const name = kind + lang;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-ink">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-ink-2 px-3 py-2">
        <h4 className="text-sm font-medium">{title}</h4>
        <div className="flex gap-1">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={l === lang}
              onClick={() => setLang(l)}
              className={`rounded px-3 py-1 text-xs ${l === lang ? 'bg-lime text-ink' : 'hover:bg-ink-3'}`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <textarea
        aria-label={`${title} ${lang.toUpperCase()}`}
        className="h-52 w-full resize-y bg-ink p-3 font-mono text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime"
        spellCheck={false}
        value={form[name]}
        onChange={(e) => set(name, e.target.value)}
      />
    </div>
  );
}

function TestBuilder({ tests, onChange, error }) {
  const update = (key, patch) =>
    onChange(tests.map((t) => (t._key === key ? { ...t, ...patch } : t)));

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-display text-lg">Tests ({tests.length})</h4>
        <button type="button" className={quietButton} onClick={() => onChange([...tests, emptyTest()])}>
          Add test
        </button>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {tests.length === 0 && (
        <p className="text-sm opacity-70">Add a test to decide what counts as a correct answer.</p>
      )}
      {tests.map((t, i) => (
        <fieldset key={t._key} className="space-y-3 rounded-xl border border-line bg-ink-2 p-4">
          <legend className="px-1 text-sm">Test {i + 1}</legend>
          <div className="grid gap-3 md:grid-cols-2">
            <Select
              label="Check"
              value={t.type}
              onChange={(type) => update(t._key, { type })}
              options={Object.entries(TESTS).map(([k, v]) => [k, v.name])}
            />
            <Field
              label="Label shown to students"
              value={t.label}
              placeholder="Heading is centered"
              onChange={(e) => update(t._key, { label: e.target.value })}
            />
            {TESTS[t.type].fields.map((f) => (
              <Field
                key={f}
                label={FIELD_META[f][0]}
                placeholder={FIELD_META[f][1]}
                value={t[f]}
                onChange={(e) => update(t._key, { [f]: e.target.value })}
              />
            ))}
          </div>
          <button
            type="button"
            className="text-sm text-red-400 hover:underline"
            onClick={() => onChange(tests.filter((x) => x._key !== t._key))}
          >
            Remove test
          </button>
        </fieldset>
      ))}
    </section>
  );
}

function ExerciseForm({ courseId, lessons, exercise, position, onSaved, onCancel }) {
  const [form, setForm] = useState(() => toForm(exercise, position));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const input = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (e) => set(name, e.target.value),
  });

  const save = async () => {
    const found = validate(form);
    setErrors(found);
    setFailure(Object.keys(found).length ? 'Fix the highlighted fields.' : '');
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const body = toPayload(form, readConfig(exercise?.checkConfig));
      if (exercise) await api.patch(`/instructor/exercises/${exercise.id}`, body);
      else await api.post(`/instructor/courses/${courseId}/exercises`, body);
      onSaved();
    } catch (err) {
      setErrors(getFieldErrors(err) || {});
      setFailure(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-5">
      <h3 className="font-display text-xl">{exercise ? 'Edit exercise' : 'New exercise'}</h3>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title" {...input('title')} />
        <Select
          label="Lesson"
          value={form.lessonId}
          error={errors.lessonId}
          onChange={(v) => set('lessonId', v)}
          options={[['', 'Course-wide (no specific lesson)'], ...lessons.map((l) => [l.id, l.title])]}
        />
        <Select
          label="Exercise type"
          value={form.exerciseType}
          error={errors.exerciseType}
          onChange={(v) => set('exerciseType', v)}
          options={TYPES}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Points" type="number" min="0" {...input('points')} />
          <Field label="Position" type="number" min="0" {...input('position')} />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-lime"
            checked={form.isRequired}
            onChange={(e) => set('isRequired', e.target.checked)}
          />
          Required exercise
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            role="switch"
            className="size-4 accent-lime"
            checked={form.status === 'published'}
            onChange={(e) => set('status', e.target.checked ? 'published' : 'draft')}
          />
          Published <StatusBadge status={form.status} />
        </label>
      </div>

      <Field label="Instructions" multiline {...input('instructions')} />
      <Field label="Hint" placeholder="Optional nudge for stuck students" {...input('hint')} />

      <CodeEditor title="Starter code" kind="starter" form={form} set={set} />
      <CodeEditor title="Solution code" kind="solution" form={form} set={set} />

      <TestBuilder
        tests={form.tests}
        error={errors.checkConfig}
        onChange={(tests) => set('tests', tests)}
      />

      {failure && <Alert type="error">{failure}</Alert>}
      <div className="flex gap-3">
        <Button type="button" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : exercise ? 'Save changes' : 'Create exercise'}
        </Button>
        <button type="button" className={quietButton} onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </Card>
  );
}

export default function InstructorExercisesTab({ courseId, lessons = [] }) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');
  const [editing, setEditing] = useState(null); // null = list, 'new', or an exercise
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailure('');
    try {
      const res = await api.get(`/instructor/courses/${courseId}/exercises`);
      setExercises(res.data.data);
    } catch (err) {
      setFailure(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    setDeleting(true);
    setFailure('');
    try {
      await api.delete(`/instructor/exercises/${id}`);
      setExercises((list) => list.filter((x) => x.id !== id));
      setConfirmId(null);
    } catch (err) {
      setFailure(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Spinner />;

  if (editing) {
    return (
      <ExerciseForm
        courseId={courseId}
        lessons={lessons}
        exercise={editing === 'new' ? null : editing}
        position={exercises.length}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-xl">Exercises</h3>
        <Button type="button" onClick={() => setEditing('new')}>New exercise</Button>
      </div>

      {failure && (
        <>
          <Alert>{failure}</Alert>
          <button type="button" className={quietButton} onClick={load}>Reload</button>
        </>
      )}

      {!failure && exercises.length === 0 && (
        <Card>No exercises yet. Create one so students can practise what they learn.</Card>
      )}

      {exercises.map((x) => {
        const lesson = lessons.find((l) => Number(l.id) === Number(x.lessonId));
        const count = readConfig(x.checkConfig).tests?.length ?? 0;
        return (
          <Card key={x.id} className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="break-words font-medium">{x.title}</h4>
                <StatusBadge status={x.status} />
              </div>
              <p className="flex flex-wrap gap-x-4 text-sm opacity-70">
                <span>{lesson?.title ?? 'Course-wide'}</span>
                <span>{x.points} points</span>
                <span>{count} {count === 1 ? 'test' : 'tests'}</span>
              </p>
            </div>

            {confirmId === x.id ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>Delete this exercise?</span>
                <button
                  type="button"
                  className={`${quietButton} text-red-400`}
                  disabled={deleting}
                  onClick={() => remove(x.id)}
                >
                  {deleting ? 'Deleting…' : 'Yes, delete'}
                </button>
                <button type="button" className={quietButton} disabled={deleting} onClick={() => setConfirmId(null)}>
                  Keep
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button type="button" className={quietButton} onClick={() => setEditing(x)}>Edit</button>
                <button type="button" className={quietButton} onClick={() => setConfirmId(x.id)}>Delete</button>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

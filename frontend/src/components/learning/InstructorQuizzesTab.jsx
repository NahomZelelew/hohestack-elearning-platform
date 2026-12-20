import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getErrorMessage, getFieldErrors } from '../../lib/api';
import { Alert, Button, Card, Spinner } from '../ui/ui';

// helpers
const TYPE_LABELS = {
  multiple_choice: 'Multiple choice',
  true_false: 'True / false',
  short_answer: 'Short answer',
};

const inputCls =
  'w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime';

const iconBtnCls =
  'rounded-md border border-line bg-ink-3 px-2 py-1 text-xs text-white/80 transition hover:border-lime hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line';

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

const isInt = (v) => /^\d+$/.test(String(v).trim());
const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);

const blankOption = () => ({ _key: nextKey(), body: '', isCorrect: false });
const blankAnswer = () => ({ _key: nextKey(), answerText: '', caseSensitive: false });

const blankQuestion = (type = 'multiple_choice') => ({
  _key: nextKey(),
  id: null,
  questionType: type,
  body: '',
  explanation: '',
  points: '1',
  options: [blankOption(), blankOption()],
  correctTf: 'true',
  answers: [blankAnswer()],
});

const blankForm = () => ({
  title: '',
  description: '',
  moduleId: '',
  timeLimitMinutes: '',
  passPercentage: '70',
  maxAttempts: '',
  isRequired: false,
  shuffleQuestions: false,
  status: 'draft',
});

const formFromQuiz = (quiz) => ({
  title: quiz.title || '',
  description: quiz.description || '',
  moduleId: quiz.moduleId ? String(quiz.moduleId) : '',
  timeLimitMinutes: quiz.timeLimitMinutes ? String(quiz.timeLimitMinutes) : '',
  passPercentage: String(quiz.passPercentage ?? 70),
  maxAttempts: quiz.maxAttempts ? String(quiz.maxAttempts) : '',
  isRequired: !!quiz.isRequired,
  shuffleQuestions: !!quiz.shuffleQuestions,
  status: quiz.status === 'published' ? 'published' : 'draft',
});

function questionFromServer(q) {
  const base = blankQuestion(q.questionType);
  base.id = q.id;
  base.body = q.body || '';
  base.explanation = q.explanation || '';
  base.points = String(q.points ?? 1);

  const options = [...(q.options || [])].sort(byPosition);

  if (q.questionType === 'multiple_choice' && options.length) {
    base.options = options.map((o) => ({
      _key: nextKey(),
      body: o.body || '',
      isCorrect: !!o.isCorrect,
    }));
  } else if (q.questionType === 'true_false') {
    const correct = options.find((o) => o.isCorrect);
    base.correctTf = correct && /false/i.test(correct.body) ? 'false' : 'true';
  } else if (q.questionType === 'short_answer' && q.acceptedAnswers?.length) {
    base.answers = q.acceptedAnswers.map((a) => ({
      _key: nextKey(),
      answerText: a.answerText || '',
      caseSensitive: !!a.caseSensitive,
    }));
  }
  return base;
}

function validate(form, questions) {
  const errors = {};
  const qErrors = {};

  if (!form.title.trim()) errors.title = 'Give the quiz a title.';

  if (!isInt(form.passPercentage) || Number(form.passPercentage) > 100) {
    errors.passPercentage = 'Pass percentage must be a whole number from 0 to 100.';
  }
  if (form.timeLimitMinutes.trim() !== '' && (!isInt(form.timeLimitMinutes) || Number(form.timeLimitMinutes) < 1)) {
    errors.timeLimitMinutes = 'Time limit must be 1 minute or more, or empty for untimed.';
  }
  if (form.maxAttempts.trim() !== '' && (!isInt(form.maxAttempts) || Number(form.maxAttempts) < 1)) {
    errors.maxAttempts = 'Attempts must be 1 or more, or empty for unlimited.';
  }
  if (form.status === 'published' && questions.length === 0) {
    errors.questions = 'Add at least one question before publishing.';
  }

  questions.forEach((q) => {
    const msgs = [];
    if (!q.body.trim()) msgs.push('Write the question text.');
    if (!isInt(q.points) || Number(q.points) < 1) msgs.push('Points must be a whole number of 1 or more.');

    if (q.questionType === 'multiple_choice') {
      if (q.options.length < 2) msgs.push('Add at least two options.');
      if (q.options.some((o) => !o.body.trim())) msgs.push('Fill in every option or remove the empty ones.');
      if (!q.options.some((o) => o.isCorrect)) msgs.push('Mark at least one correct option.');
    } else if (q.questionType === 'true_false') {
      if (q.correctTf !== 'true' && q.correctTf !== 'false') msgs.push('Choose whether True or False is correct.');
    } else if (q.questionType === 'short_answer') {
      if (q.answers.length < 1) msgs.push('Add at least one accepted answer.');
      else if (q.answers.some((a) => !a.answerText.trim())) msgs.push('Fill in every accepted answer or remove the empty ones.');
    }

    if (msgs.length) qErrors[q._key] = msgs;
  });

  return { errors, qErrors };
}

function buildQuestionPayload(q, index, isUpdate) {
  const payload = {
    questionType: q.questionType,
    body: q.body.trim(),
    points: Number(q.points),
    position: index + 1,
  };

  const explanation = q.explanation.trim();
  if (explanation || isUpdate) payload.explanation = explanation;

  if (q.questionType === 'multiple_choice') {
    payload.options = q.options.map((o, i) => ({
      body: o.body.trim(),
      isCorrect: !!o.isCorrect,
      position: i + 1,
    }));
  } else if (q.questionType === 'true_false') {
    payload.options = [
      { body: 'True', isCorrect: q.correctTf === 'true', position: 1 },
      { body: 'False', isCorrect: q.correctTf === 'false', position: 2 },
    ];
  } else {
    payload.acceptedAnswers = q.answers.map((a) => ({
      answerText: a.answerText.trim(),
      caseSensitive: !!a.caseSensitive,
    }));
  }
  return payload;
}

function buildSettingsPayload(form, isUpdate) {
  const payload = {
    title: form.title.trim(),
    passPercentage: Number(form.passPercentage),
    isRequired: form.isRequired,
    shuffleQuestions: form.shuffleQuestions,
  };
  const description = form.description.trim();
  const hasModule = form.moduleId !== '';
  const hasTime = form.timeLimitMinutes.trim() !== '';
  const hasAttempts = form.maxAttempts.trim() !== '';

  if (isUpdate) {
    payload.description = description;
    payload.moduleId = hasModule ? Number(form.moduleId) : null;
    payload.timeLimitMinutes = hasTime ? Number(form.timeLimitMinutes) : null;
    payload.maxAttempts = hasAttempts ? Number(form.maxAttempts) : null;
  } else {
    if (description) payload.description = description;
    if (hasModule) payload.moduleId = Number(form.moduleId);
    if (hasTime) payload.timeLimitMinutes = Number(form.timeLimitMinutes);
    if (hasAttempts) payload.maxAttempts = Number(form.maxAttempts);
  }
  return payload;
}

function StatusPill({ status }) {
  const published = status === 'published';
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
        published ? 'bg-lime text-ink' : 'border border-line bg-ink-3 text-white/70'
      }`}
    >
      {published ? 'Published' : 'Draft'}
    </span>
  );
}

function RequiredBadge() {
  return (
    <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
      Required
    </span>
  );
}

function FormRow({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-white/50">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function CheckRow({ id, checked, onChange, label, hint }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-lime"
      />
      <span>
        <span className="block text-sm text-white">{label}</span>
        {hint && <span className="block text-xs text-white/50">{hint}</span>}
      </span>
    </label>
  );
}
// Question Cards

function QuestionCard({ q, index, total, messages, onChange, onMove, onRemove }) {
  const id = `q-${q._key}`;

  const updateOption = (key, patch) =>
    onChange({ options: q.options.map((o) => (o._key === key ? { ...o, ...patch } : o)) });
  const removeOption = (key) => onChange({ options: q.options.filter((o) => o._key !== key) });
  const addOption = () => onChange({ options: [...q.options, blankOption()] });

  const updateAnswer = (key, patch) =>
    onChange({ answers: q.answers.map((a) => (a._key === key ? { ...a, ...patch } : a)) });
  const removeAnswer = (key) => onChange({ answers: q.answers.filter((a) => a._key !== key) });
  const addAnswer = () => onChange({ answers: [...q.answers, blankAnswer()] });

  return (
    <div
      className={`rounded-xl border bg-ink-2 p-4 sm:p-5 ${messages ? 'border-red-400/60' : 'border-line'}`}
      data-question-card
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-display text-base text-white">Question {index + 1}</h4>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={iconBtnCls}
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move question ${index + 1} up`}
          >
            Move up
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`Move question ${index + 1} down`}
          >
            Move down
          </button>
          <button
            type="button"
            className={`${iconBtnCls} hover:!border-red-400 hover:!text-red-300`}
            onClick={onRemove}
            aria-label={`Remove question ${index + 1}`}
          >
            Remove
          </button>
        </div>
      </div>

      {messages && (
        <ul className="mt-3 space-y-1 text-xs text-red-300" role="alert">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_8rem]">
        <FormRow id={`${id}-type`} label="Question type">
          <select
            id={`${id}-type`}
            className={inputCls}
            value={q.questionType}
            onChange={(e) => onChange({ questionType: e.target.value })}
          >
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormRow>
        <FormRow id={`${id}-points`} label="Points">
          <input
            id={`${id}-points`}
            type="number"
            min="1"
            step="1"
            className={inputCls}
            value={q.points}
            onChange={(e) => onChange({ points: e.target.value })}
          />
        </FormRow>
      </div>

      <div className="mt-4">
        <FormRow id={`${id}-body`} label="Question text">
          <textarea
            id={`${id}-body`}
            rows={3}
            className={inputCls}
            placeholder="What does Array.prototype.map return?"
            value={q.body}
            onChange={(e) => onChange({ body: e.target.value })}
          />
        </FormRow>
      </div>

      {}
      <div className="mt-4">
        {q.questionType === 'multiple_choice' && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-white">Options</legend>
            <p className="mb-2 text-xs text-white/50">Tick each correct option. A question needs at least two options.</p>
            <ul className="space-y-2">
              {q.options.map((o, i) => (
                <li key={o._key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={o.isCorrect}
                    onChange={(e) => updateOption(o._key, { isCorrect: e.target.checked })}
                    className="h-4 w-4 shrink-0 accent-lime"
                    aria-label={`Option ${i + 1} is correct`}
                  />
                  <input
                    type="text"
                    className={inputCls}
                    placeholder={`Option ${i + 1}`}
                    value={o.body}
                    onChange={(e) => updateOption(o._key, { body: e.target.value })}
                    aria-label={`Option ${i + 1} text`}
                  />
                  <button
                    type="button"
                    className={iconBtnCls}
                    onClick={() => removeOption(o._key)}
                    disabled={q.options.length <= 2}
                    aria-label={`Remove option ${i + 1}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2">
              <Button type="button" variant="ghost" onClick={addOption}>
                Add option
              </Button>
            </div>
          </fieldset>
        )}

        {q.questionType === 'true_false' && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-white">Correct answer</legend>
            <div className="flex flex-wrap gap-3">
              {['true', 'false'].map((v) => (
                <label
                  key={v}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm ${
                    q.correctTf === v ? 'border-lime bg-ink-3 text-white' : 'border-line text-white/70'
                  }`}
                >
                  <input
                    type="radio"
                    name={`tf-${q._key}`}
                    value={v}
                    checked={q.correctTf === v}
                    onChange={() => onChange({ correctTf: v })}
                    className="accent-lime"
                  />
                  {v === 'true' ? 'True' : 'False'}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {q.questionType === 'short_answer' && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-white">Accepted answers</legend>
            <p className="mb-2 text-xs text-white/50">Any one of these counts as correct. Add variants such as spellings.</p>
            <ul className="space-y-2">
              {q.answers.map((a, i) => (
                <li key={a._key} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    className={`${inputCls} min-w-[10rem] flex-1`}
                    placeholder={`Accepted answer ${i + 1}`}
                    value={a.answerText}
                    onChange={(e) => updateAnswer(a._key, { answerText: e.target.value })}
                    aria-label={`Accepted answer ${i + 1}`}
                  />
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-white/70">
                    <input
                      type="checkbox"
                      checked={a.caseSensitive}
                      onChange={(e) => updateAnswer(a._key, { caseSensitive: e.target.checked })}
                      className="h-4 w-4 accent-lime"
                    />
                    Case sensitive
                  </label>
                  <button
                    type="button"
                    className={iconBtnCls}
                    onClick={() => removeAnswer(a._key)}
                    disabled={q.answers.length <= 1}
                    aria-label={`Remove accepted answer ${i + 1}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2">
              <Button type="button" variant="ghost" onClick={addAnswer}>
                Add accepted answer
              </Button>
            </div>
          </fieldset>
        )}
      </div>

      <div className="mt-4">
        <FormRow
          id={`${id}-explanation`}
          label="Explanation (optional)"
          hint="Shown to students after they submit."
        >
          <textarea
            id={`${id}-explanation`}
            rows={2}
            className={inputCls}
            value={q.explanation}
            onChange={(e) => onChange({ explanation: e.target.value })}
          />
        </FormRow>
      </div>
    </div>
  );
}

// main tab

export default function InstructorQuizzesTab({ courseId, modules = [] }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');

  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState({ id: null, message: '' });

  const [editing, setEditing] = useState(null); // null | 'new' | quiz object
  const [form, setForm] = useState(blankForm());
  const [questions, setQuestions] = useState([]);
  const [errors, setErrors] = useState({});
  const [qErrors, setQErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const quizIdRef = useRef(null);
  const originalStatusRef = useRef(null);
  const removedRef = useRef([]);
  const topRef = useRef(null);

  const loadQuizzes = useCallback(async () => {
    try {
      const res = await api.get(`/instructor/courses/${courseId}/quizzes`);
      setQuizzes(res.data.data || []);
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorMessage(err));
    }
  }, [courseId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadQuizzes().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadQuizzes]);

  const moduleName = (quiz) => {
    if (!quiz.moduleId) return 'Course-wide / Final';
    const found = modules.find((m) => String(m.id) === String(quiz.moduleId));
    return found ? found.title : 'Unknown module';
  };

// editor open/close

  const openEditor = (target) => {
    setNotice('');
    setFormError('');
    setErrors({});
    setQErrors({});
    removedRef.current = [];
    if (target === 'new') {
      quizIdRef.current = null;
      originalStatusRef.current = null;
      setForm(blankForm());
      setQuestions([]);
    } else {
      quizIdRef.current = target.id;
      originalStatusRef.current = target.status;
      setForm(formFromQuiz(target));
      setQuestions([...(target.questions || [])].sort(byPosition).map(questionFromServer));
    }
    setEditing(target);
  };

  const closeEditor = () => {
    setEditing(null);
    loadQuizzes();
  };

  // delete quiz

  const handleDelete = async (quiz) => {
    setDeletingId(quiz.id);
    setDeleteError({ id: null, message: '' });
    try {
      await api.delete(`/instructor/quizzes/${quiz.id}`);
      setQuizzes((list) => list.filter((q) => q.id !== quiz.id));
      setConfirmId(null);
      setNotice('Quiz deleted.');
    } catch (err) {
      const message =
        err?.response?.status === 409
          ? 'Students have already attempted this quiz, so it can’t be deleted. Switch it to draft to hide it instead.'
          : getErrorMessage(err);
      setDeleteError({ id: quiz.id, message });
      setConfirmId(null);
    } finally {
      setDeletingId(null);
    }
  };

  // form helpers

  const setField = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const updateQuestion = (key, patch) =>
    setQuestions((list) => list.map((q) => (q._key === key ? { ...q, ...patch } : q)));

  const moveQuestion = (index, dir) =>
    setQuestions((list) => {
      const target = index + dir;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const removeQuestion = (key) =>
    setQuestions((list) => {
      const found = list.find((q) => q._key === key);
      if (found?.id) removedRef.current = [...removedRef.current, found.id];
      return list.filter((q) => q._key !== key);
    });

  const addQuestion = () => setQuestions((list) => [...list, blankQuestion()]);

  // save

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setFormError('');

    const { errors: errs, qErrors: qErrs } = validate(form, questions);
    setErrors(errs);
    setQErrors(qErrs);

    const issueCount = Object.keys(errs).length + Object.keys(qErrs).length;
    if (issueCount > 0) {
      setFormError(
        `Fix ${issueCount} ${issueCount === 1 ? 'issue' : 'issues'} below before saving.`,
      );
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setSaving(true);
    const learnedIds = {};
    let stage = 'settings';
    const wasNew = !quizIdRef.current;

    try {
      const target = form.status;
      let quizId = quizIdRef.current;

      // 1. Create or patch the quiz settings
      if (!quizId) {
        const res = await api.post(`/instructor/courses/${courseId}/quizzes`, buildSettingsPayload(form, false));
        quizId = res.data.data.id;
        quizIdRef.current = quizId;
        originalStatusRef.current = 'draft'; // new quizzes always start as draft
      } else {
        const patch = buildSettingsPayload(form, true);
        if (target === 'draft') patch.status = 'draft';
        await api.patch(`/instructor/quizzes/${quizId}`, patch);
      }

      // 2. Delete removed questions
      stage = 'questions';
      for (const qid of [...removedRef.current]) {
        await api.delete(`/instructor/questions/${qid}`);
        removedRef.current = removedRef.current.filter((x) => x !== qid);
      }

      // 3. Create / update questions in order
      for (let i = 0; i < questions.length; i += 1) {
        const q = questions[i];
        if (q.id) {
          await api.patch(`/instructor/questions/${q.id}`, buildQuestionPayload(q, i, true));
        } else {
          const res = await api.post(`/instructor/quizzes/${quizId}/questions`, buildQuestionPayload(q, i, false));
          learnedIds[q._key] = res.data.data.id;
        }
      }

      // 4. Publish once the questions are saved
      if (target === 'published' && originalStatusRef.current !== 'published') {
        stage = 'publish';
        await api.patch(`/instructor/quizzes/${quizId}`, { status: 'published' });
      }

      await loadQuizzes();
      setEditing(null);
      setNotice(wasNew ? 'Quiz created.' : 'Quiz saved.');
    } catch (err) {
      if (Object.keys(learnedIds).length) {
        setQuestions((list) =>
          list.map((q) => (learnedIds[q._key] ? { ...q, id: learnedIds[q._key] } : q)),
        );
      }
      const fieldErrs = getFieldErrors(err);
      setErrors(fieldErrs && typeof fieldErrs === 'object' ? fieldErrs : {});

      let message = getErrorMessage(err);
      if (stage === 'publish') message = `Saved as a draft, but publishing failed: ${message}`;
      else if (stage === 'questions') message = `Quiz settings saved, but questions didn’t finish saving: ${message}`;
      setFormError(message);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } finally {
      setSaving(false);
    }
  };

  // Form view
  if (editing) {
    const isNew = editing === 'new';
    return (
      <form onSubmit={handleSave} noValidate className="space-y-6">
        <div ref={topRef} className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-white">{isNew ? 'New quiz' : 'Edit quiz'}</h2>
          <Button type="button" variant="ghost" onClick={closeEditor} disabled={saving}>
            Cancel
          </Button>
        </div>

        {formError && <Alert type="error">{formError}</Alert>}

        <Card>
          <h3 className="mb-4 font-display text-lg text-white">Settings</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormRow id="quiz-title" label="Title" error={errors.title}>
                <input
                  id="quiz-title"
                  type="text"
                  className={inputCls}
                  placeholder="Module 2 checkpoint"
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                />
              </FormRow>
            </div>

            <div className="sm:col-span-2">
              <FormRow id="quiz-description" label="Description (optional)" error={errors.description}>
                <textarea
                  id="quiz-description"
                  rows={3}
                  className={inputCls}
                  value={form.description}
                  onChange={(e) => setField('description', e.target.value)}
                />
              </FormRow>
            </div>

            <FormRow id="quiz-module" label="Linked to" error={errors.moduleId}>
              <select
                id="quiz-module"
                className={inputCls}
                value={form.moduleId}
                onChange={(e) => setField('moduleId', e.target.value)}
              >
                <option value="">Course-wide / Final exam</option>
                {modules.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.title}
                  </option>
                ))}
              </select>
            </FormRow>

            <FormRow id="quiz-status" label="Status" hint={isNew ? 'Publishes after the questions are saved.' : undefined}>
              <select
                id="quiz-status"
                className={inputCls}
                value={form.status}
                onChange={(e) => setField('status', e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </FormRow>

            <FormRow
              id="quiz-time"
              label="Time limit (minutes)"
              hint="Leave empty for an untimed quiz."
              error={errors.timeLimitMinutes}
            >
              <input
                id="quiz-time"
                type="number"
                min="1"
                step="1"
                className={inputCls}
                placeholder="Untimed"
                value={form.timeLimitMinutes}
                onChange={(e) => setField('timeLimitMinutes', e.target.value)}
              />
            </FormRow>

            <FormRow id="quiz-pass" label="Pass percentage" error={errors.passPercentage}>
              <input
                id="quiz-pass"
                type="number"
                min="0"
                max="100"
                step="1"
                className={inputCls}
                value={form.passPercentage}
                onChange={(e) => setField('passPercentage', e.target.value)}
              />
            </FormRow>

            <FormRow
              id="quiz-attempts"
              label="Max attempts"
              hint="Leave empty for unlimited attempts."
              error={errors.maxAttempts}
            >
              <input
                id="quiz-attempts"
                type="number"
                min="1"
                step="1"
                className={inputCls}
                placeholder="Unlimited"
                value={form.maxAttempts}
                onChange={(e) => setField('maxAttempts', e.target.value)}
              />
            </FormRow>

            <div className="flex flex-col justify-end gap-3 pb-1">
              <CheckRow
                id="quiz-required"
                checked={form.isRequired}
                onChange={(v) => setField('isRequired', v)}
                label="Required"
                hint="Students must pass this to complete the course."
              />
              <CheckRow
                id="quiz-shuffle"
                checked={form.shuffleQuestions}
                onChange={(v) => setField('shuffleQuestions', v)}
                label="Shuffle questions"
              />
            </div>
          </div>
        </Card>

        <section aria-labelledby="quiz-questions-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="quiz-questions-heading" className="font-display text-lg text-white">
              Questions ({questions.length})
            </h3>
            <Button type="button" variant="ghost" onClick={addQuestion}>
              Add question
            </Button>
          </div>

          {errors.questions && (
            <p className="text-sm text-red-300" role="alert">
              {errors.questions}
            </p>
          )}

          {questions.length === 0 ? (
            <Card>
              <p className="text-sm text-white/60">
                No questions yet. Add a multiple choice, true / false or short answer question to get started.
              </p>
            </Card>
          ) : (
            questions.map((q, index) => (
              <QuestionCard
                key={q._key}
                q={q}
                index={index}
                total={questions.length}
                messages={qErrors[q._key]}
                onChange={(patch) => updateQuestion(q._key, patch)}
                onMove={(dir) => moveQuestion(index, dir)}
                onRemove={() => removeQuestion(q._key)}
              />
            ))
          )}

          {questions.length > 0 && (
            <Button type="button" variant="ghost" onClick={addQuestion}>
              Add question
            </Button>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <Button type="submit" variant="primary" loading={saving} disabled={saving}>
            {isNew ? 'Create quiz' : 'Save changes'}
          </Button>
          <Button type="button" variant="ghost" onClick={closeEditor} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  // List view

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-white">Quizzes</h2>
          <p className="mt-1 text-sm text-white/60">Graded checkpoints for a module, or one final exam for the whole course.</p>
        </div>
        <Button type="button" variant="primary" onClick={() => openEditor('new')}>
          New quiz
        </Button>
      </div>

      {notice && <Alert type="success">{notice}</Alert>}
      {loadError && <Alert type="error">{loadError}</Alert>}

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : quizzes.length === 0 && !loadError ? (
        <Card>
          <p className="text-sm text-white/60">No quizzes yet. Create one to test what students learned.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => {
            const count = quiz.questions?.length ?? 0;
            const confirming = confirmId === quiz.id;
            const rowError = deleteError.id === quiz.id ? deleteError.message : '';
            return (
              <Card key={quiz.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg text-white">{quiz.title}</h3>
                      <StatusPill status={quiz.status} />
                      {quiz.isRequired && <RequiredBadge />}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/60">
                      <span>{moduleName(quiz)}</span>
                      <span>
                        {count} {count === 1 ? 'question' : 'questions'}
                      </span>
                      <span>{quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} min` : 'Untimed'}</span>
                      <span>Pass at {quiz.passPercentage}%</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {confirming ? (
                      <>
                        <span className="text-sm text-white/80">Delete this quiz?</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(quiz)}
                          disabled={deletingId === quiz.id}
                          className="rounded-lg border border-red-400/60 bg-red-500/15 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/25 disabled:opacity-50"
                        >
                          {deletingId === quiz.id ? 'Deleting…' : 'Yes, delete'}
                        </button>
                        <Button type="button" variant="ghost" onClick={() => setConfirmId(null)} disabled={deletingId === quiz.id}>
                          Keep
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button type="button" variant="ghost" onClick={() => openEditor(quiz)}>
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setDeleteError({ id: null, message: '' });
                            setConfirmId(quiz.id);
                          }}
                        >
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {rowError && (
                  <div className="mt-3">
                    <Alert type="error">{rowError}</Alert>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// src/components/CourseQuizzesPanel.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, getErrorMessage } from '../../lib/api';
import { Alert, Button, Card, Spinner } from '../ui/ui';

// helpers

const formatClock = (totalSeconds) => {
  const s = Math.max(0, totalSeconds);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

const formatPercent = (value) =>
  value === null || value === undefined ? '—' : `${Math.round(Number(value) * 10) / 10}%`;

const isAnswered = (question, answer) =>
  question.questionType === 'short_answer'
    ? Boolean(answer?.answerText && answer.answerText.trim())
    : answer?.selectedOptionId !== null && answer?.selectedOptionId !== undefined;

const hasAttemptsLeft = (quiz) =>
  Boolean(quiz.inProgressAttemptId) ||
  quiz.maxAttempts === null ||
  quiz.maxAttempts === undefined ||
  quiz.attemptsCount < quiz.maxAttempts;

const TYPE_LABEL = {
  multiple_choice: 'Multiple choice',
  true_false: 'True / False',
  short_answer: 'Short answer',
};

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-ink-2 p-4">
      <p className="text-xs uppercase tracking-wider text-white/45">{label}</p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function PassedBadge() {
  return (
    <span className="rounded-full bg-lime/15 px-2 py-0.5 text-xs font-semibold text-lime">
      Passed
    </span>
  );
}

function QuizOverview({ quiz, starting, onStart }) {
  const exhausted = !hasAttemptsLeft(quiz);
  const label = quiz.inProgressAttemptId
    ? 'Resume Attempt'
    : quiz.attemptsCount > 0
      ? 'Retake Quiz'
      : 'Start Quiz';

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl text-white">{quiz.title}</h3>
            {quiz.passed && <PassedBadge />}
            {quiz.isRequired && (
              <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                Required
              </span>
            )}
          </div>
          {quiz.description && (
            <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-white/65">
              {quiz.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Questions" value={`${quiz.questionCount} · ${quiz.totalPoints} pts`} />
        <Stat label="Pass mark" value={`${quiz.passPercentage}%`} />
        <Stat
          label="Time limit"
          value={quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} min` : 'Untimed'}
        />
        <Stat label="Attempts" value={`${quiz.attemptsCount} / ${quiz.maxAttempts ?? '∞'}`} />
        <Stat label="Best score" value={formatPercent(quiz.bestPercentage)} />
      </div>

      {quiz.inProgressAttemptId && (
        <div className="mt-6">
          <Alert type="info">You have an attempt in progress. Resume it to continue.</Alert>
        </div>
      )}
      {exhausted && (
        <div className="mt-6">
          <Alert type="info">You have used all available attempts for this quiz.</Alert>
        </div>
      )}

      <div className="mt-8">
        <Button
          type="button"
          variant="primary"
          loading={starting}
          disabled={starting || exhausted}
          onClick={() => onStart(quiz)}
        >
          {label}
        </Button>
      </div>
    </Card>
  );
}

function QuestionBlock({ index, question, answer, disabled, onChange }) {
  const groupId = `quiz-q-${question.id}`;
  const labelId = `${groupId}-label`;

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/45">
          Question {index + 1} · {TYPE_LABEL[question.questionType] ?? 'Question'}
        </p>
        <span className="shrink-0 text-xs text-white/45">
          {question.points} {question.points === 1 ? 'pt' : 'pts'}
        </span>
      </div>

      <p id={labelId} className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-white">
        {question.body}
      </p>

      {question.questionType === 'short_answer' ? (
        <div className="mt-5">
          <label htmlFor={groupId} className="sr-only">
            Your answer
          </label>
          <input
            id={groupId}
            type="text"
            value={answer?.answerText ?? ''}
            onChange={(e) => onChange(question.id, { answerText: e.target.value })}
            disabled={disabled}
            maxLength={500}
            autoComplete="off"
            placeholder="Type your answer"
            className="w-full rounded-xl border border-line bg-ink px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-lime disabled:opacity-60"
          />
        </div>
      ) : (
        <div role="radiogroup" aria-labelledby={labelId} className="mt-5 grid gap-2.5">
          {(question.options ?? []).map((option) => {
            const selected = answer?.selectedOptionId === option.id;
            return (
              <label key={option.id} className="block cursor-pointer">
                <input
                  type="radio"
                  name={groupId}
                  value={option.id}
                  checked={selected}
                  disabled={disabled}
                  onChange={() => onChange(question.id, { selectedOptionId: option.id })}
                  className="peer sr-only"
                />
                <span
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition peer-focus-visible:ring-2 peer-focus-visible:ring-lime/60 ${
                    selected
                      ? 'border-lime bg-ink-3 text-white'
                      : 'border-line bg-ink text-white/75 hover:border-white/30'
                  } ${disabled ? 'opacity-60' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                      selected ? 'border-lime' : 'border-white/30'
                    }`}
                  >
                    {selected && <span className="h-2 w-2 rounded-full bg-lime" />}
                  </span>
                  <span className="min-w-0 whitespace-pre-wrap">{option.body}</span>
                </span>
              </label>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function ReviewCard({ index, result }) {
  const isShort = result.questionType === 'short_answer';
  const options = result.options ?? [];

  const chosen = options.find((o) => o.id === result.selectedOptionId);
  const studentAnswer = isShort ? (result.answerText ?? '').trim() : (chosen?.body ?? '');

  const correctAnswers = isShort
    ? (result.acceptedAnswers ?? [])
    : options
        .filter((o) => o.isCorrect || (result.correctOptionIds ?? []).includes(o.id))
        .map((o) => o.body);

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/45">
          Question {index + 1} · {TYPE_LABEL[result.questionType] ?? 'Question'}
        </p>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/50">
            {result.pointsAwarded} / {result.points} pts
          </span>
          {result.isCorrect ? (
            <span className="rounded-full bg-lime/15 px-2 py-0.5 text-xs font-semibold text-lime">
              Correct
            </span>
          ) : (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-300">
              Incorrect
            </span>
          )}
        </div>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-white">{result.body}</p>

      <dl className="mt-5 grid gap-3 text-sm">
        <div className="rounded-xl border border-line bg-ink px-4 py-3">
          <dt className="text-xs uppercase tracking-wider text-white/45">Your answer</dt>
          <dd
            className={`mt-1 whitespace-pre-wrap ${
              studentAnswer ? 'text-white' : 'italic text-white/40'
            }`}
          >
            {studentAnswer || 'No answer'}
          </dd>
        </div>

        {!result.isCorrect && correctAnswers.length > 0 && (
          <div className="rounded-xl border border-lime/30 bg-lime/5 px-4 py-3">
            <dt className="text-xs uppercase tracking-wider text-lime/80">
              {correctAnswers.length > 1 || isShort ? 'Correct answers' : 'Correct answer'}
            </dt>
            <dd className="mt-1 whitespace-pre-wrap text-white">{correctAnswers.join(', ')}</dd>
          </div>
        )}

        {result.explanation && (
          <div className="rounded-xl border border-line bg-ink-2 px-4 py-3">
            <dt className="text-xs uppercase tracking-wider text-white/45">Explanation</dt>
            <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-white/75">
              {result.explanation}
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
// main component

export default function CourseQuizzesPanel({ courseId, onQuizSubmitted, className = '' }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const [view, setView] = useState('overview'); // 'overview' | 'running' | 'results'
  const [session, setSession] = useState(null); // { attempt, questions }
  const [answers, setAnswers] = useState({});
  const [review, setReview] = useState(null); // { attempt, results }
  const [secondsLeft, setSecondsLeft] = useState(null);

  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  const requestKeyRef = useRef('');
  const sessionRef = useRef(null);
  const answersRef = useRef({});
  const submittingRef = useRef(false);
  const autoSubmitRef = useRef(false);
  const deadlineRef = useRef(null);
  const onSubmittedRef = useRef(onQuizSubmitted);

  useEffect(() => {
    onSubmittedRef.current = onQuizSubmitted;
  }, [onQuizSubmitted]);

  const resetRun = useCallback(() => {
    sessionRef.current = null;
    answersRef.current = {};
    autoSubmitRef.current = false;
    deadlineRef.current = null;
    setSession(null);
    setAnswers({});
    setReview(null);
    setSecondsLeft(null);
    setActionError('');
    setView('overview');
  }, []);

  useEffect(() => {
    const requestKey = `${courseId}:${Date.now()}:${Math.random()}`;
    requestKeyRef.current = requestKey;
    let cancelled = false;

    setQuizzes([]);
    setSelectedId(null);
    setLoadError('');
    resetRun();

    if (courseId === null || courseId === undefined || courseId === '') {
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    api
      .get(`/me/courses/${courseId}/quizzes`)
      .then((res) => {
        if (cancelled || requestKeyRef.current !== requestKey) return;
        const list = Array.isArray(res.data.data) ? res.data.data : [];
        setQuizzes(list);
        setSelectedId(list[0]?.id ?? null);
      })
      .catch((err) => {
        if (cancelled || requestKeyRef.current !== requestKey) return;
        setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (cancelled || requestKeyRef.current !== requestKey) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId, resetRun]);

  const quiz = useMemo(
    () => quizzes.find((q) => q.id === selectedId) ?? null,
    [quizzes, selectedId],
  );

  const updateQuizSummary = useCallback((quizId, updater) => {
    setQuizzes((prev) => prev.map((q) => (q.id === quizId ? { ...q, ...updater(q) } : q)));
  }, []);

  const submitAttempt = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setActionError('');
    const requestKey = requestKeyRef.current;

    try {
      const payload = {
        answers: current.questions.map((q) => {
          const a = answersRef.current[q.id] ?? {};
          if (q.questionType === 'short_answer') {
            const text = (a.answerText ?? '').trim();
            return { questionId: q.id, selectedOptionId: null, answerText: text || null };
          }
          return {
            questionId: q.id,
            selectedOptionId: a.selectedOptionId ?? null,
            answerText: null,
          };
        }),
      };

      const res = await api.post(`/me/quiz-attempts/${current.attempt.id}/submit`, payload);
      const data = res.data.data;

      onSubmittedRef.current?.(res.data.data);

      if (requestKeyRef.current !== requestKey) return;

      sessionRef.current = null;
      deadlineRef.current = null;
      setSession(null);
      setSecondsLeft(null);
      setReview(data);
      setView('results');

      const { attempt } = data;
      updateQuizSummary(attempt.quizId, (q) => ({
        passed: Boolean(q.passed || attempt.passed),
        bestPercentage: Math.max(Number(q.bestPercentage ?? 0), Number(attempt.percentage ?? 0)),
        attemptsCount: Math.max(q.attemptsCount, attempt.attemptNo),
        inProgressAttemptId: null,
      }));
    } catch (err) {
      if (requestKeyRef.current === requestKey) setActionError(getErrorMessage(err));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [updateQuizSummary]);

  useEffect(() => {
    if (view !== 'running' || !session) return undefined;

    const seconds = session.attempt.secondsRemaining;
    if (seconds === null || seconds === undefined) {
      setSecondsLeft(null);
      return undefined;
    }

    deadlineRef.current = Date.now() + Math.max(0, seconds) * 1000;

    const tick = () => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0 && !autoSubmitRef.current) {
        autoSubmitRef.current = true;
        submitAttempt();
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [view, session, submitAttempt]);

  const startAttempt = useCallback(
    async (target) => {
      if (starting) return;
      setStarting(true);
      setActionError('');
      const requestKey = requestKeyRef.current;

      try {
        const res = await api.post(`/me/quizzes/${target.id}/attempts`);
        if (requestKeyRef.current !== requestKey) return;
        const data = res.data.data;

        autoSubmitRef.current = false;
        answersRef.current = {};
        sessionRef.current = data;
        setAnswers({});
        setReview(null);
        setSession(data);
        setView('running');

        updateQuizSummary(target.id, (q) => ({
          attemptsCount: Math.max(q.attemptsCount, data.attempt.attemptNo),
          inProgressAttemptId: data.attempt.id,
        }));
      } catch (err) {
        if (requestKeyRef.current === requestKey) setActionError(getErrorMessage(err));
      } finally {
        setStarting(false);
      }
    },
    [starting, updateQuizSummary],
  );

  const handleAnswerChange = useCallback((questionId, patch) => {
    const next = {
      ...answersRef.current,
      [questionId]: { ...answersRef.current[questionId], ...patch },
    };
    answersRef.current = next;
    setAnswers(next);
  }, []);

  const handleSelectQuiz = (id) => {
    if (view === 'running' || id === selectedId) return;
    setSelectedId(id);
    setReview(null);
    setActionError('');
    setView('overview');
  };

  const answeredCount = useMemo(() => {
    if (!session) return 0;
    return session.questions.filter((q) => isAnswered(q, answers[q.id])).length;
  }, [session, answers]);

  const totalQuestions = session?.questions.length ?? 0;
  const unanswered = totalQuestions - answeredCount;

  // render
  return (
    <div className={className}>
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">Assessments</p>
        <h2 className="mt-2 font-display text-3xl text-white sm:text-4xl">Quizzes</h2>
        <p className="mt-2 max-w-2xl text-sm text-white/60">
          Check what you have learned. Your best score counts toward passing.
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : loadError ? (
        <Alert type="error">{loadError}</Alert>
      ) : quizzes.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-white/60">This course has no quizzes yet.</p>
        </Card>
      ) : (
        <div>
          {quizzes.length > 1 && (
            <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Quizzes">
              {quizzes.map((q) => {
                const active = q.id === selectedId;
                return (
                  <button
                    key={q.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={view === 'running' && !active}
                    onClick={() => handleSelectQuiz(q.id)}
                    className={`flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      active
                        ? 'border-lime bg-ink-3 text-white'
                        : 'border-line text-white/60 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span>{q.title}</span>
                    {q.passed && <PassedBadge />}
                  </button>
                );
              })}
            </div>
          )}

          {actionError && (
            <div className="mb-6">
              <Alert type="error">{actionError}</Alert>
            </div>
          )}

          {quiz && view === 'overview' && (
            <QuizOverview quiz={quiz} starting={starting} onStart={startAttempt} />
          )}

          {quiz && view === 'running' && session && (
            <div>
              <div className="sticky top-0 z-20 mb-6 rounded-2xl border border-line bg-ink-2/95 px-5 py-4 backdrop-blur">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg text-white">{quiz.title}</p>
                    <p className="mt-0.5 text-xs text-white/55">
                      Attempt {session.attempt.attemptNo} · {answeredCount} of {totalQuestions}{' '}
                      answered
                    </p>
                  </div>
                  {secondsLeft !== null && (
                    <div
                      role="timer"
                      aria-label="Time remaining"
                      className={`rounded-full border px-4 py-1.5 font-mono text-lg font-semibold tabular-nums ${
                        secondsLeft <= 60
                          ? 'border-red-400/50 bg-red-500/10 text-red-300'
                          : 'border-line bg-ink-3 text-lime'
                      }`}
                    >
                      {formatClock(secondsLeft)}
                    </div>
                  )}
                </div>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-ink-3">
                  <div
                    className="h-full rounded-full bg-lime transition-all duration-300"
                    style={{
                      width: `${totalQuestions ? (answeredCount / totalQuestions) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-5">
                {session.questions.map((question, index) => (
                  <QuestionBlock
                    key={question.id}
                    index={index}
                    question={question}
                    answer={answers[question.id]}
                    disabled={submitting}
                    onChange={handleAnswerChange}
                  />
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  type="button"
                  variant="primary"
                  loading={submitting}
                  disabled={submitting}
                  onClick={submitAttempt}
                >
                  Submit Quiz
                </Button>
                {unanswered > 0 && (
                  <p className="text-sm text-white/50">
                    {unanswered} unanswered {unanswered === 1 ? 'question' : 'questions'} will be
                    marked incorrect.
                  </p>
                )}
              </div>
            </div>
          )}

          {quiz && view === 'results' && review && (
            <div>
              <div
                className={`rounded-2xl border p-6 sm:p-8 ${
                  review.attempt.passed
                    ? 'border-lime/40 bg-lime/10'
                    : 'border-amber-400/40 bg-amber-400/10'
                }`}
              >
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <p
                      className={`text-xs font-semibold uppercase tracking-[0.2em] ${
                        review.attempt.passed ? 'text-lime' : 'text-amber-300'
                      }`}
                    >
                      {review.attempt.passed ? 'Passed' : 'Not passed'}
                    </p>
                    <p className="mt-2 font-display text-4xl text-white">
                      {review.attempt.score} / {review.attempt.maxScore}
                      <span className="ml-3 text-2xl text-white/70">
                        ({formatPercent(review.attempt.percentage)})
                      </span>
                    </p>
                    <p className="mt-2 text-sm text-white/60">
                      {quiz.title} · Attempt {review.attempt.attemptNo} · Pass mark{' '}
                      {quiz.passPercentage}%
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {hasAttemptsLeft(quiz) && (
                      <Button
                        type="button"
                        variant="primary"
                        loading={starting}
                        disabled={starting}
                        onClick={() => startAttempt(quiz)}
                      >
                        Retake Quiz
                      </Button>
                    )}
                    <Button type="button" variant="ghost" onClick={resetRun}>
                      Back to overview
                    </Button>
                  </div>
                </div>

                {!hasAttemptsLeft(quiz) && (
                  <p className="mt-4 text-sm text-white/60">
                    You have used all {quiz.maxAttempts} attempts for this quiz.
                  </p>
                )}
              </div>

              <h3 className="mb-4 mt-10 font-display text-2xl text-white">Review</h3>
              <div className="grid gap-5">
                {review.results.map((result, index) => (
                  <ReviewCard key={result.questionId} index={index} result={result} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

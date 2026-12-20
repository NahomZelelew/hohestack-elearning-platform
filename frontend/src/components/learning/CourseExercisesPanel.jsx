import { useCallback, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../../lib/api';
import { Alert, Button, Spinner } from '../ui/ui';
import CodePlayground from './CodePlayground';

const INITIAL = { key: null, items: [], error: '' };

export default function CourseExercisesPanel({
  courseId,
  lessonId,
  onSubmitted,
  onContextChange,
  className = '',
}) {
  const [data, setData] = useState(INITIAL);
  const [activeId, setActiveId] = useState(null);
  const [reload, setReload] = useState(0);

  const requestKey = `${courseId}:${lessonId ?? ''}:${reload}`;
  const loading = data.key !== requestKey;

  useEffect(() => {
    let cancelled = false;

    api
      .get(`/me/courses/${courseId}/exercises`, lessonId ? { params: { lessonId } } : undefined)
      .then((res) => {
        if (!cancelled) setData({ key: requestKey, items: res.data.data ?? [], error: '' });
      })
      .catch((err) => {
        if (!cancelled) setData({ key: requestKey, items: [], error: getErrorMessage(err) });
      });

    return () => {
      cancelled = true;
    };
  }, [courseId, lessonId, requestKey]);

  const handleSubmitted = useCallback(
    (exerciseId, summary, submittedCode) => {
      setData((prev) => ({
        ...prev,
        items: prev.items.map((ex) =>
          ex.id === exerciseId
            ? {
                ...ex,
                passed: Boolean(ex.passed || summary.isCorrect),
                bestScore: Math.max(Number(ex.bestScore ?? 0), Number(summary.score ?? 0)),
                attemptsCount: summary.attemptNo ?? Number(ex.attemptsCount ?? 0) + 1,
                ...(submittedCode
                  ? {
                      submittedHtml: submittedCode.html,
                      submittedCss: submittedCode.css,
                      submittedJs: submittedCode.js,
                    }
                  : {}),
              }
            : ex
        ),
      }));
      onSubmitted?.(summary);
    },
    [onSubmitted]
  );

  const { items, error } = data;
  const active = items.find((ex) => ex.id === activeId) ?? items[0];

  useEffect(() => {
    if (!onContextChange) return;
    if (!active) {
      onContextChange({ exerciseTitle: '', code: '' });
      return;
    }
    const initialCode =
      active.submittedJs ?? active.starterJs ?? active.submittedHtml ?? active.starterHtml ?? '';
    onContextChange({ exerciseTitle: active.title, code: initialCode });
  }, [active?.id, active?.title, onContextChange]);

  const handleCodeChange = useCallback(
    (nextCode) => {
      if (!active) return;
      onContextChange?.({ exerciseTitle: active.title, code: nextCode });
    },
    [active, onContextChange]
  );

  const passed = items.filter((ex) => ex.passed);
  const sumPoints = (list) => list.reduce((total, ex) => total + Number(ex.points ?? 0), 0);

  return (
    <div className={`mx-auto w-full min-w-0 max-w-7xl ${className}`}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl text-white sm:text-4xl">Practice &amp; Exercises</h2>
        {!loading && items.length > 0 && (
          <p className="text-sm text-white/60" aria-live="polite">
            <span className="text-lime">
              {passed.length} of {items.length} passed
            </span>
            {' · '}
            {sumPoints(passed)} of {sumPoints(items)} points
          </p>
        )}
      </header>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : error ? (
        <div className="mt-6 space-y-4">
          <Alert type="error">{error}</Alert>
          <Button onClick={() => setReload((n) => n + 1)}>Try again</Button>
        </div>
      ) : items.length === 0 ? (
        <p className="mt-6 rounded-xl border border-line bg-ink-2 p-8 text-center text-white/60">
          There are no exercises here yet.
        </p>
      ) : (
        <>
          <nav aria-label="Exercises" className="mt-6 flex gap-3 overflow-x-auto pb-3">
            {items.map((ex) => {
              const selected = ex.id === active.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveId(ex.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-full border px-5 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lime ${
                    selected
                      ? 'border-lime bg-ink-3 text-white'
                      : 'border-line bg-ink-2 text-white/70 hover:bg-ink-3 hover:text-white'
                  }`}
                >
                  <span className="max-w-64 truncate font-medium">{ex.title}</span>
                  <span className="text-white/50">{ex.points} pts</span>
                  {ex.passed && (
                    <span className="rounded-full bg-lime/15 px-2 py-0.5 text-xs font-semibold text-lime">
                      Passed
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-5 min-w-0">
            <CodePlayground
              key={active.id}
              exercise={active}
              onSubmitted={handleSubmitted}
              onCodeChange={handleCodeChange}
            />
          </div>
        </>
      )}
    </div>
  );
}
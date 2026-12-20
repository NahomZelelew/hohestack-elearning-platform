import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Alert, Button } from '../ui/ui';
import { api, getErrorMessage } from '../../lib/api';

const REASONS = [
  { value: 'Incorrect or outdated content', label: 'Incorrect or outdated content' },
  { value: 'Video or media will not play', label: 'Video or media will not play' },
  { value: 'Code example does not work', label: 'Code example does not work' },
  { value: 'Typo or unclear explanation', label: 'Typo or unclear explanation' },
  { value: 'Inappropriate or offensive content', label: 'Inappropriate or offensive content' },
  { value: 'Other', label: 'Other' },
];

const FIELD =
  'w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-fg placeholder:text-fg-muted ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-lime scheme-light dark:scheme-dark';

function FlagIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 17V3.5M4 4h10l-2 3.5L14 11H4" />
    </svg>
  );
}

export default function ReportLessonModal({ lessonId, lessonTitle }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0].value);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const triggerRef = useRef(null);
  const dialogRef = useRef(null);
  const reasonRef = useRef(null);
  const uid = useId();
  const titleId = `${uid}-title`;
  const reasonId = `${uid}-reason`;
  const detailsId = `${uid}-details`;

  function openModal() {
    setError('');
    setSent(false);
    setOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setOpen(false);
    setReason(REASONS[0].value);
    setDetails('');
    setError('');
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    reasonRef.current?.focus();

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeModal();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
    
  }, [open, submitting]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/reports', {
        targetType: 'lesson',
        targetId: Number(lessonId),
        reason,
        details: details.trim(),
      });
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openModal}
        className="inline-flex items-center gap-1.5 rounded-sm text-xs text-fg-muted underline-offset-4 transition-colors hover:text-fg hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-lime"
      >
        <FlagIcon />
        Report an issue with this lesson
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-ink-2 p-5 shadow-2xl"
            >
              {sent ? (
                <div className="space-y-4">
                  <h2 id={titleId} className="font-display text-lg font-semibold text-fg">
                    Report sent
                  </h2>
                  <div role="status">
                    <Alert type="success">
                      Thanks for flagging this. An admin will review it and fix the lesson if needed.
                    </Alert>
                  </div>
                  <div className="flex justify-end">
                    <Button type="button" variant="primary" onClick={closeModal}>
                      Close
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <h2 id={titleId} className="font-display text-lg font-semibold text-fg">
                      Report an issue with this lesson
                    </h2>
                    {lessonTitle && <p className="mt-1 text-sm text-fg-muted">{lessonTitle}</p>}
                  </div>

                  {error && (
                    <div role="alert">
                      <Alert type="error">{error}</Alert>
                    </div>
                  )}

                  <div>
                    <label htmlFor={reasonId} className="mb-1 block text-sm font-medium text-fg">
                      What is wrong?
                    </label>
                    <select
                      id={reasonId}
                      ref={reasonRef}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      disabled={submitting}
                      className={FIELD}
                    >
                      {REASONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={detailsId} className="mb-1 block text-sm font-medium text-fg">
                      Details <span className="font-normal text-fg-muted">(optional)</span>
                    </label>
                    <textarea
                      id={detailsId}
                      rows={4}
                      maxLength={1000}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      disabled={submitting}
                      placeholder="Where in the lesson did you notice it? What did you expect to see?"
                      className={`${FIELD} resize-y`}
                    />
                    <p className="mt-1 text-right text-xs text-fg-muted">{details.length}/1000</p>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={closeModal} disabled={submitting}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
                      Send report
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

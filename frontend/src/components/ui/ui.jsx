import { forwardRef } from 'react';

export function Spinner({ className = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function FullScreenLoader({ label = 'Loading…' }) {
  return (
    <div className="grid min-h-screen place-items-center bg-ink text-white/70" role="status">
      <div className="flex items-center gap-3 text-sm"><Spinner className="h-5 w-5 text-lime" />{label}</div>
    </div>
  );
}

const VARIANTS = {
  primary: 'bg-lime text-ink hover:brightness-110 active:scale-[0.98]',
  ghost: 'border border-line text-white/85 hover:bg-ink-3',
};

export function Button({ variant = 'primary', loading = false, className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-lime/60 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
      disabled={loading || props.disabled}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export const Field = forwardRef(function Field(
  { label, error, hint, multiline = false, className = '', children, ...props },
  ref,
) {
  const id = props.id ?? props.name;
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white/80">{label}</label>
      {children ?? (
        <Tag
          id={id}
          ref={ref}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-ink-2 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-lime/70 focus:ring-2 focus:ring-lime/20 ${error ? 'border-red-500/70' : 'border-line'}`}
          {...props}
        />
      )}
      {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : hint ? <p className="mt-1 text-xs text-white/40">{hint}</p> : null}
    </div>
  );
});

const ALERTS = {
  error: 'bg-red-500/15 border-red-500/50 text-red-200 shadow-lg',
  success: 'border-lime bg-ink-3 text-lime shadow-lg',
  info: 'border-white/30 bg-ink-3 text-white shadow-md',
};

export function Alert({ type, variant, children, className = '' }) {
  if (!children) return null;
  const tone = type || variant || 'info';
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border-2 px-4 py-3 text-sm font-semibold ${ALERTS[tone] || ALERTS.info} ${className}`}>
      {children}
    </div>
  );
}

export function Card({ className = '', children }) {
  return <div className={`rounded-2xl border border-line bg-ink-2 p-6 ${className}`}>{children}</div>;
}
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

const BONUS_MS = 15 * 60_000;
const today = () => new Date().toLocaleDateString('en-CA');

export default function ScreenTimeGuard({ children }) {
  const { user, logout } = useAuth();
  const limit = user?.audienceTrack === 'kids' ? user.dailyLimitMinutes : null;
  if (!limit) return children;
  return (
    <Timer key={user.id} user={user} limit={limit} logout={logout}>
      {children}
    </Timer>
  );
}

function Timer({ user, limit, logout, children }) {
  const storageKey = `hohestack-screentime-${user.id}`;
  const memory = useRef(null);
  const [left, setLeft] = useState(null);

  const read = useCallback(() => {
    let saved = memory.current;
    try {
      saved = JSON.parse(localStorage.getItem(storageKey)) ?? saved;
    } catch { /* storage blocked */ }
    return saved?.day === today() ? saved : { day: today(), used: 0, bonus: 0, last: Date.now() };
  }, [storageKey]);

  const write = useCallback((state) => {
    memory.current = state;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch { /* storage blocked */ }
  }, [storageKey]);

  const tick = useCallback(() => {
    const s = read();
    const now = Date.now();
    const remaining = () => limit * 60_000 + s.bonus - s.used;
    if (document.visibilityState === 'visible' && remaining() > 0) {
      s.used += Math.min(Math.max(now - s.last, 0), 2000);
    }
    s.last = now;
    write(s);
    setLeft(remaining());
  }, [limit, read, write]);

  useEffect(() => {
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tick]);

  function unlock() {
    const s = read();
    s.bonus += BONUS_MS + Math.max(0, s.used - limit * 60_000 - s.bonus);
    write(s);
    tick();
  }

  if (left !== null && left <= 0) {
    return <Break hasPin={user.hasParentPin} onUnlock={unlock} logout={logout} />;
  }

  const minutesLeft = left !== null ? Math.max(1, Math.ceil(left / 60_000)) : null;

  return (
    <>
      {children}
      {minutesLeft !== null && (
        <div
          role="status"
          className="fixed bottom-7 left-6 z-40 inline-flex items-center gap-2 rounded-full border border-lime/35 bg-ink-2/95 px-3.5 py-1.5 text-xs font-medium text-fg shadow-xl backdrop-blur-xs"
        >
          <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_8px_rgba(190,242,100,0.85)]" />
          <span>{minutesLeft} min left today</span>
        </div>
      )}
    </>
  );
}

function Break({ hasPin, onUnlock, logout }) {
  const ref = useRef(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/me/parent-controls/verify-pin', { pin });
      onUnlock();
    } catch (err) {
      setError(
        err.response?.status === 429
          ? 'Too many tries. Wait a while, then try again.'
          : 'That PIN did not work.'
      );
      setPin('');
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="break-title"
      onCancel={(e) => e.preventDefault()}
      onClose={() => ref.current?.showModal()}
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl border border-line bg-ink-2 p-6 text-center text-fg backdrop:bg-black/85"
    >
      <div aria-hidden="true" className="text-6xl motion-safe:animate-bounce">🌟</div>
      <h2 id="break-title" className="font-display mt-3 text-3xl">Great Job Today! Time for a Break</h2>
      <p className="mt-2 text-sm text-fg-muted">Stretch, drink some water, and come back tomorrow.</p>

      {hasPin && (
        <form onSubmit={submit} className="mt-6 grid gap-2 border-t border-line pt-4">
          <label htmlFor="unlock-pin" className="text-sm">Parent PIN for 15 more minutes</label>
          <input
            id="unlock-pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            className="min-h-10 rounded-lg border border-line bg-ink px-3 text-center"
          />
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={busy || pin.length < 4}
            className="min-h-11 rounded-lg bg-lime font-semibold text-ink disabled:opacity-60"
          >
            Add 15 minutes
          </button>
        </form>
      )}
      {logout && (
        <button type="button" onClick={logout} className="mt-4 min-h-10 text-sm underline">
          Log out
        </button>
      )}
    </dialog>
  );
}
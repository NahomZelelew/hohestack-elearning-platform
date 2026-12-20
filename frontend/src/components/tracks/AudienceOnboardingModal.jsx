import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';

const TRACKS = {
  kids: {
    title: 'Kids Explorer',
    note: 'Ages 7–14. Story-led lessons with optional parent controls.',
    ages: [['under_13', '7 to 12'], ['teen', '13 or 14']],
  },
  adults: {
    title: 'Adults / Pro',
    note: 'Ages 15+. Zero to advanced.',
    ages: [['teen', '15 to 17'], ['adult', '18 or older']],
  },
};
const LIMITS = [[30, '30 min'], [45, '45 min'], [60, '60 min'], [null, 'Unlimited']];

const choice = (on) =>
  `cursor-pointer rounded-xl border p-3 min-h-10 focus-within:ring-2 focus-within:ring-lime ${
    on ? 'border-lime bg-lime/15' : 'border-line'
  }`;

function Choice({ name, checked, onChange, children }) {
  return (
    <label className={choice(checked)}>
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      {children}
    </label>
  );
}

export default function AudienceOnboardingModal() {
  const { user, setUser } = useAuth();
  const open = Boolean(user) && user.role === 'student' && user.audienceTrack === null;
  return open ? <Dialog setUser={setUser} hasPin={user.hasParentPin} /> : null;
}

function Dialog({ setUser, hasPin }) {
  const ref = useRef(null);
  const [track, setTrack] = useState(null);
  const [age, setAge] = useState(null);
  const [limit, setLimit] = useState(45);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const pick = (key) => {
    setTrack(key);
    setAge(null);
    setError('');
  };

  async function save(e) {
    e.preventDefault();
    if (!track || !age) return setError('Choose a track and an age range.');
    const body = { audienceTrack: track, ageGroup: age };
    if (track === 'kids') {
      body.dailyLimitMinutes = limit;
      if (hasPin) {
        if (pin) body.parentPin = pin;
      } else if (pin || confirm) {
        if (!/^\d{4,6}$/.test(pin)) return setError('The PIN needs 4 to 6 digits.');
        if (pin !== confirm) return setError('The two PINs do not match.');
        body.newParentPin = pin;
      }
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch('/me', body);
      const updated = data?.user ?? data?.data?.user ?? data?.data;
      setUser((current) => ({ ...current, ...updated }));
    } catch (err) {
      setError(getErrorMessage(err, 'Your choice was not saved. Try again.'));
    } finally {
      setSaving(false);
    }
  }

  const pinInput = (label, value, set) => (
    <label className="grid gap-1 text-sm">
      {label}
      <input
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={value}
        onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
        className="min-h-10 rounded-lg border border-line bg-ink px-3"
      />
    </label>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="onboarding-title"
      onCancel={(e) => e.preventDefault()}
      onClose={() => ref.current?.showModal()}
      className="m-auto max-h-[90dvh] w-[min(34rem,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-line bg-ink-2 p-6 text-fg backdrop:bg-black/70"
    >
      <form onSubmit={save} className="grid gap-5">
        <h2 id="onboarding-title" className="font-display text-2xl">Who is learning today?</h2>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Learning track</legend>
          {Object.entries(TRACKS).map(([key, t]) => (
            <Choice key={key} name="track" checked={track === key} onChange={() => pick(key)}>
              <strong className="block">{t.title}</strong>
              <span className="text-sm opacity-80">{t.note}</span>
            </Choice>
          ))}
        </fieldset>

        {track && (
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 text-sm">Learner’s age</legend>
            {TRACKS[track].ages.map(([value, label]) => (
              <Choice key={value} name="age" checked={age === value} onChange={() => setAge(value)}>
                {label}
              </Choice>
            ))}
          </fieldset>
        )}

        {track === 'kids' && (
          <div className="grid gap-4 border-t border-line pt-4">
            <p className="text-sm">Grown-ups, set these up. Without a PIN, a child can change them.</p>
            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-2 text-sm">Daily screen time</legend>
              {LIMITS.map(([value, label]) => (
                <Choice key={label} name="limit" checked={limit === value} onChange={() => setLimit(value)}>
                  {label}
                </Choice>
              ))}
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              {pinInput(hasPin ? 'Current parent PIN' : 'Parent PIN (optional)', pin, setPin)}
              {!hasPin && pinInput('Repeat PIN', confirm, setConfirm)}
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-lg bg-lime font-semibold text-ink disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Start learning'}
        </button>
      </form>
    </dialog>
  );
}
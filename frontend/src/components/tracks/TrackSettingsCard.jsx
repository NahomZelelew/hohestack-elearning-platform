import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';
import { Alert, Button, Card } from '../ui/ui';

const LIMITS = [
  [30, '30 min'],
  [45, '45 min'],
  [60, '60 min'],
  [null, 'Unlimited'],
];

function ShieldIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default function TrackSettingsCard() {
  const { user, setUser } = useAuth();
  const [track, setTrack] = useState(user.audienceTrack ?? 'adults');
  const [ageGroup, setAgeGroup] = useState(user.ageGroup ?? (user.audienceTrack === 'kids' ? 'under_13' : 'adult'));
  const [limit, setLimit] = useState(user.dailyLimitMinutes ?? null);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [clearPin, setClearPin] = useState(false);
  const [emailCode, setEmailCode] = useState('');

  const [sendingCode, setSendingCode] = useState(false);
  const [codeHint, setCodeHint] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [saving, setSaving] = useState(false);

  const isKidsLocked = Boolean(user.audienceTrack === 'kids' && user.hasParentPin);
  const isSwitchingOutOfKids = Boolean(isKidsLocked && track === 'adults');
  const isChangingExistingPin = Boolean(user.hasParentPin && (newPin || clearPin));

  const selectTrack = (next) => {
    setTrack(next);
    setStatus({ type: '', message: '' });
    if (next === 'kids' && ageGroup === 'adult') setAgeGroup('under_13');
    if (next === 'adults' && ageGroup === 'under_13') setAgeGroup('adult');
  };

  async function handleSendEmailCode() {
    setStatus({ type: '', message: '' });
    setCodeHint('');
    setSendingCode(true);
    try {
      const { data } = await api.post('/me/parent-controls/request-pin-code');
      const devNote = data.devCode ? ` (Dev code: ${data.devCode})` : '';
      setCodeHint(`${data.message}${devNote}`);
    } catch (err) {
      setStatus({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSendingCode(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    if (track === 'kids' && !clearPin && newPin && !/^\d{4,6}$/.test(newPin)) {
      setStatus({ type: 'error', message: 'New PIN must be 4 to 6 digits.' });
      return;
    }

    if (track === 'kids' && isChangingExistingPin && !/^\d{6}$/.test(emailCode)) {
      setStatus({
        type: 'error',
        message: 'Email verification required: click "Send Email Code" and enter the 6-digit code first.',
      });
      return;
    }

    const body = {
      audienceTrack: track,
      ageGroup,
      dailyLimitMinutes: track === 'kids' ? limit : null,
    };

    if (currentPin) body.parentPin = currentPin;
    if (emailCode) body.emailCode = emailCode;

    if (track === 'adults' && isSwitchingOutOfKids) {
      body.newParentPin = null;
    } else if (track === 'kids') {
      if (clearPin) {
        body.newParentPin = null;
      } else if (newPin) {
        body.newParentPin = newPin;
      }
    }

    setSaving(true);
    try {
      const { data } = await api.patch('/me', body);
      setUser((prev) => ({ ...prev, ...data.user }));
      setCurrentPin('');
      setNewPin('');
      setClearPin(false);
      setEmailCode('');
      setCodeHint('');
      setStatus({ type: 'success', message: 'Track and parental settings saved.' });
    } catch (err) {
      setStatus({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }
  return (
    <Card className="lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold">Learning Track &amp; Parental Controls</h2>
          <p className="mt-1 text-sm text-white/50">
            {track === 'kids'
              ? 'Kids Explorer interface with daily screen-time and Parent PIN protection.'
              : 'Adults / Pro self-paced learning mode.'}
          </p>
        </div>

        {(track === 'kids' || isKidsLocked) && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/45 bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-400">
            <ShieldIcon />
            <span>Parent PIN Required</span>
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
        <Alert type={status.type || 'info'}>{status.message}</Alert>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: 'kids', title: 'Kids Explorer (Ages 7–14)', desc: 'Story-led lessons, break timer, and safe mode.' },
            { key: 'adults', title: 'Adults / Pro (Ages 15+)', desc: 'Zero-to-advanced roadmaps in Web, AI, and Mobile.' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              aria-pressed={track === opt.key}
              onClick={() => selectTrack(opt.key)}
              className={`rounded-xl border p-4 text-left transition ${
                track === opt.key ? 'border-lime bg-lime/10' : 'border-line bg-ink hover:border-white/30'
              }`}
            >
              <span className="block font-semibold text-white">{opt.title}</span>
              <span className="mt-1 block text-xs text-white/60">{opt.desc}</span>
            </button>
          ))}
        </div>

        {track === 'adults' && (
          <div className="space-y-4 rounded-2xl border border-line bg-ink p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-age" className="mb-1.5 block text-sm font-medium text-white/80">
                  Age group
                </label>
                <select
                  id="profile-age"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  className="w-full rounded-xl border border-line bg-ink-2 px-3.5 py-2.5 text-sm text-white focus:border-lime focus:outline-none"
                >
                  <option value="teen">15 to 17</option>
                  <option value="adult">18 or older</option>
                </select>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-line bg-ink-2 px-4 py-3 text-xs text-white/65">
                <span className="font-semibold text-white">Unrestricted Adult Workspace</span>
                <span className="mt-0.5">No daily screen-time timer or parental lock applies in Adults / Pro mode.</span>
              </div>
            </div>

            {isSwitchingOutOfKids && (
              <div className="space-y-3 border-t border-red-500/30 pt-4">
                <p className="text-xs font-semibold text-red-400">
                  Parent Unlock Required: Enter your Parent PIN (or send an email code) to switch from Kids Explorer to Adults / Pro.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="unlock-switch-pin" className="mb-1 block text-xs font-medium text-white/80">
                      Current Parent PIN
                    </label>
                    <input
                      id="unlock-switch-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={currentPin}
                      onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full rounded-xl border border-red-500/40 bg-ink-2 px-3.5 py-2 text-sm text-white placeholder:text-white/30 focus:border-red-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="unlock-switch-code" className="text-xs font-medium text-white/80">
                        Or Email Verification Code
                      </label>
                      <button
                        type="button"
                        onClick={handleSendEmailCode}
                        disabled={sendingCode}
                        className="text-xs font-semibold text-lime hover:underline disabled:opacity-50"
                      >
                        {sendingCode ? 'Sending...' : 'Send Code'}
                      </button>
                    </div>
                    <input
                      id="unlock-switch-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={emailCode}
                      onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-digit code"
                      className="w-full rounded-xl border border-line bg-ink-2 px-3.5 py-2 text-sm tracking-widest text-white placeholder:text-white/30 focus:border-lime focus:outline-none"
                    />
                  </div>
                </div>
                {codeHint && <p role="status" className="text-xs font-medium text-lime">{codeHint}</p>}
              </div>
            )}
          </div>
        )}
        {track === 'kids' && (
          <div className="space-y-4 rounded-2xl border border-line bg-ink p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-age" className="mb-1.5 block text-sm font-medium text-white/80">
                  Child age group
                </label>
                <select
                  id="profile-age"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  className="w-full rounded-xl border border-line bg-ink-2 px-3.5 py-2.5 text-sm text-white focus:border-lime focus:outline-none"
                >
                  <option value="under_13">7 to 12</option>
                  <option value="teen">13 or 14</option>
                </select>
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-white/80">Daily screen time</span>
                <div className="flex flex-wrap gap-2">
                  {LIMITS.map(([val, label]) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={limit === val}
                      onClick={() => setLimit(val)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        limit === val ? 'border-lime bg-lime text-ink' : 'border-line bg-ink-2 text-white/75'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              {user.hasParentPin && (
                <div>
                  <label htmlFor="current-pin" className="mb-1.5 block text-sm font-medium text-white/80">
                    Current Parent PIN
                  </label>
                  <input
                    id="current-pin"
                    name="currentPin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full rounded-xl border border-line bg-ink-2 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-lime focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="new-pin" className="mb-1.5 block text-sm font-medium text-white/80">
                  {user.hasParentPin ? 'New Parent PIN (optional)' : 'Set Parent PIN (optional)'}
                </label>
                <input
                  id="new-pin"
                  name="newPin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  disabled={clearPin}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="4–6 digits"
                  className="w-full rounded-xl border border-line bg-ink-2 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-lime focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            {user.hasParentPin && (
              <div className="space-y-3 rounded-xl border border-red-500/30 bg-ink-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-red-400">
                      Email Verification Required to Change or Remove PIN
                    </p>
                    <p className="mt-0.5 text-xs text-white/55">
                      Send a 6-digit code to <span className="text-white/80">{user.email}</span> before updating or turning off the PIN.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendEmailCode}
                    disabled={sendingCode}
                    className="rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/25 disabled:opacity-50"
                  >
                    {sendingCode ? 'Sending...' : 'Send Email Code'}
                  </button>
                </div>

                <div>
                  <label htmlFor="pin-email-code" className="mb-1.5 block text-sm font-medium text-white/80">
                    6-Digit Email Verification Code
                  </label>
                  <input
                    id="pin-email-code"
                    name="emailCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={emailCode}
                    onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    className="w-full rounded-xl border border-line bg-ink px-3.5 py-2.5 text-sm tracking-widest text-white placeholder:text-white/40 focus:border-lime focus:outline-none"
                  />
                </div>

                {codeHint && (
                  <p role="status" className="text-xs font-medium text-lime">
                    {codeHint}
                  </p>
                )}

                <label className="flex items-center gap-2 pt-1 text-xs text-white/70">
                  <input
                    type="checkbox"
                    checked={clearPin}
                    onChange={(e) => {
                      setClearPin(e.target.checked);
                      if (e.target.checked) setNewPin('');
                    }}
                  />
                  Turn off Parent PIN (requires email verification code above)
                </label>
              </div>
            )}
          </div>
        )}

        <Button type="submit" loading={saving}>Save track settings</Button>
      </form>
    </Card>
  );
}
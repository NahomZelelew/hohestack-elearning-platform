import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Field } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../layouts/AuthLayout';
import { api, getErrorMessage, getFieldErrors, setAccessToken } from '../../lib/api';
import { roleHome } from '../../lib/roles';

const ROLE_OPTIONS = [
  { value: 'student', label: 'Student', hint: 'Learn and earn certificates' },
  { value: 'instructor', label: 'Instructor', hint: 'Create and teach courses' },
  { value: 'admin', label: 'Admin', hint: 'Manage platform & users' },
];

export default function Register() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'student' });
  const [step, setStep] = useState('register');
  const [code, setCode] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/register', form);
      if (data.requiresVerification === false) {
        navigate('/login', { replace: true });
        return;
      }
      const devNote = data.devCode ? ` (Dev code: ${data.devCode})` : '';
      setInfoMsg(`${data.message}${devNote}`);
      setStep('verify');
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function onVerify(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/verify-email', {
        email: form.email,
        code: code.trim(),
      });
      setAccessToken(data.accessToken);
      setUser(data.user);
      navigate(roleHome(data.user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfoMsg('');
    setResending(true);
    try {
      const { data } = await api.post('/auth/resend-verification', { email: form.email });
      const devNote = data.devCode ? ` (Dev code: ${data.devCode})` : '';
      setInfoMsg(`${data.message}${devNote}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  }

  if (step === 'verify') {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle={`Enter the 6-digit code sent to ${form.email}`}
        footer={<>Already verified? <Link to="/login" className="font-medium text-lime hover:underline">Log in</Link></>}
      >
        <form onSubmit={onVerify} className="space-y-4" noValidate>
          <Alert type="error">{error}</Alert>
          <Alert type="info">{infoMsg}</Alert>

          <Field
            label="6-Digit Verification Code"
            name="code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={fieldErrors.code}
            placeholder="123456"
            required
          />

          <Button type="submit" loading={submitting} className="w-full">
            Verify &amp; Continue
          </Button>

          <div className="flex items-center justify-between pt-2 text-xs text-white/60">
            <button
              type="button"
              onClick={() => {
                setStep('register');
                setError('');
                setInfoMsg('');
              }}
              className="hover:text-lime"
            >
              ← Change email
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="font-medium text-lime hover:underline disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Resend code'}
            </button>
          </div>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start learning in under a minute."
      footer={<>Already have an account? <Link to="/login" className="font-medium text-lime hover:underline">Log in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Alert type="error">{error}</Alert>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-white/80">I want to join as</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {ROLE_OPTIONS.map((opt) => {
              const selected = form.role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setForm((f) => ({ ...f, role: opt.value }))}
                  className={`rounded-xl border px-3.5 py-3 text-left transition ${selected ? 'border-lime bg-lime/10' : 'border-line hover:border-white/30'}`}
                >
                  <span className="block text-sm font-semibold">{opt.label}</span>
                  <span className="block text-xs text-white/50">{opt.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field label="Full name" name="fullName" autoComplete="name" value={form.fullName} onChange={onChange} error={fieldErrors.fullName} required />
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} error={fieldErrors.email} placeholder="you@example.com" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={onChange}
          error={fieldErrors.password}
          hint="8+ chars with uppercase, lowercase, number, and special character."
          required
        />
        <Button type="submit" loading={submitting} className="w-full">Create account</Button>
      </form>
    </AuthLayout>
  );
}
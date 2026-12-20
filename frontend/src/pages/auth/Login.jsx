import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Field } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../layouts/AuthLayout';
import { api, getErrorMessage, getFieldErrors, setAccessToken } from '../../lib/api';
import { roleHome } from '../../lib/roles';

export default function Login() {
  const { login, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [needsVerify, setNeedsVerify] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    if (e.target.name === 'email') setNeedsVerify(false);
  };

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await login(form.email, form.password);
      navigate(roleHome(user.role), { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      setFieldErrors(getFieldErrors(err));
      if (msg.toLowerCase().includes('verify your email')) {
        setNeedsVerify(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function startVerification() {
    setError('');
    setInfoMsg('');
    setResending(true);
    try {
      const { data } = await api.post('/auth/resend-verification', { email: form.email });
      const devNote = data.devCode ? ` (Dev code: ${data.devCode})` : '';
      setInfoMsg(`${data.message}${devNote}`);
      setVerifying(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  }

  async function onVerifySubmit(e) {
    e.preventDefault();
    setError('');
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
    } finally {
      setSubmitting(false);
    }
  }

  if (verifying) {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle={`Enter the 6-digit code sent to ${form.email}`}
        footer={<button type="button" onClick={() => { setVerifying(false); setError(''); setInfoMsg(''); }} className="font-medium text-lime hover:underline">← Back to log in</button>}
      >
        <form onSubmit={onVerifySubmit} className="space-y-4" noValidate>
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
            placeholder="123456"
            required
          />

          <Button type="submit" loading={submitting} className="w-full">
            Verify &amp; Log in
          </Button>

          <div className="text-right">
            <button
              type="button"
              onClick={startVerification}
              disabled={resending}
              className="text-xs font-medium text-lime hover:underline disabled:opacity-50"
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
      title="Welcome back"
      subtitle="Log in to continue learning."
      footer={<>New here? <Link to="/register" className="font-medium text-lime hover:underline">Create an account</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Alert type="error">{error}</Alert>

        {needsVerify && (
          <div className="rounded-xl border-2 border-lime bg-lime/15 p-4 text-sm font-bold text-white shadow-lg">
            <p className="font-extrabold text-lime">Action Required: Your email is not verified yet.</p>
            <button
              type="button"
              onClick={startVerification}
              disabled={resending}
              className="mt-2.5 inline-flex items-center rounded-lg bg-lime px-3.5 py-1.5 text-xs font-extrabold text-ink transition hover:brightness-110 disabled:opacity-50"
            >
              {resending ? 'Sending verification code...' : 'Verify Email Now →'}
            </button>
          </div>
        )}

        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} error={fieldErrors.email} placeholder="you@example.com" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={onChange} error={fieldErrors.password} required />
        <div className="text-right">
          <Link to="/forgot-password" className="text-sm text-white/55 hover:text-lime">Forgot password?</Link>
        </div>
        <Button type="submit" loading={submitting} className="w-full">Log in</Button>
      </form>
    </AuthLayout>
  );
}


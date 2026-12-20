import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Field } from '../../components/ui/ui';
import AuthLayout from '../../layouts/AuthLayout';
import { api, getErrorMessage, getFieldErrors } from '../../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldError(getFieldErrors(err).email ?? '');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we'll send you a reset link."
      footer={<Link to="/login" className="font-medium text-lime hover:underline">Back to log in</Link>}
    >
      {result ? (
        <div className="space-y-4">
          <Alert type="success">{result.message}</Alert>
          {result.devResetUrl && (
            <Alert type="info">
              <span className="block text-xs uppercase tracking-wider text-white/40">Development only — no mailer yet</span>
              <a href={result.devResetUrl} className="mt-1 block break-all text-lime hover:underline">{result.devResetUrl}</a>
            </Alert>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Alert type="error">{error}</Alert>
          <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError} placeholder="you@example.com" required />
          <Button type="submit" loading={submitting} className="w-full">Send reset link</Button>
        </form>
      )}
    </AuthLayout>
  );
}

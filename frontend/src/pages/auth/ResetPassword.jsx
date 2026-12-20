import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Field } from '../../components/ui/ui';
import AuthLayout from '../../layouts/AuthLayout';
import { api, getErrorMessage, getFieldErrors } from '../../lib/api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldError('');
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldError(getFieldErrors(err).password ?? '');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Pick something you haven't used before.">
      {!token ? (
        <Alert type="error">This reset link is missing its token. <Link to="/forgot-password" className="underline">Request a new one</Link>.</Alert>
      ) : done ? (
        <div className="space-y-4">
          <Alert type="success">Password updated. You can now log in.</Alert>
          <Link to="/login" className="block"><Button className="w-full">Go to log in</Button></Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Alert type="error">{error}</Alert>
          <Field
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldError}
            hint="At least 8 characters, with a letter and a number."
            required
          />
          <Button type="submit" loading={submitting} className="w-full">Update password</Button>
        </form>
      )}
    </AuthLayout>
  );
}

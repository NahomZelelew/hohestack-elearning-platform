import { useState } from 'react';
import TrackSettingsCard from '../../components/tracks/TrackSettingsCard';
import { Alert, Button, Card, Field } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage, getFieldErrors } from '../../lib/api';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ fullName: user.fullName, bio: user.bio ?? '', avatarUrl: user.avatarUrl ?? '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setFieldErrors({});
    setSaving(true);
    try {
      const { data } = await api.patch('/me', form);
      setUser(data.user);
      setStatus({ type: 'success', message: 'Profile updated.' });
    } catch (err) {
      setStatus({ type: 'error', message: getErrorMessage(err) });
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <h2 className="font-display text-xl font-semibold">Profile</h2>
      <p className="mt-1 text-sm text-white/50">{user.email} · <span className="capitalize">{user.role}</span></p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <Alert type={status.type || 'info'}>{status.message}</Alert>
        <Field label="Full name" name="fullName" value={form.fullName} onChange={onChange} error={fieldErrors.fullName} required />
        <Field label="Bio" name="bio" multiline rows={4} value={form.bio} onChange={onChange} error={fieldErrors.bio} placeholder="Tell learners a little about yourself" />
        <Field label="Avatar URL" name="avatarUrl" value={form.avatarUrl} onChange={onChange} error={fieldErrors.avatarUrl} placeholder="https://…" />
        <Button type="submit" loading={saving}>Save changes</Button>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const { startSession } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setFieldErrors({});
    setSaving(true);
    try {
      const { data } = await api.patch('/me/password', form);
      startSession(data);
      setForm({ currentPassword: '', newPassword: '' });
      setStatus({ type: 'success', message: 'Password changed. Other devices were signed out.' });
    } catch (err) {
      setStatus({ type: 'error', message: getErrorMessage(err) });
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <h2 className="font-display text-xl font-semibold">Change password</h2>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <Alert type={status.type || 'info'}>{status.message}</Alert>
        <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={form.currentPassword} onChange={onChange} error={fieldErrors.currentPassword} required />
        <Field label="New password" name="newPassword" type="password" autoComplete="new-password" value={form.newPassword} onChange={onChange} error={fieldErrors.newPassword} hint="At least 8 characters, with a letter and a number." required />
        <Button type="submit" loading={saving}>Update password</Button>
      </form>
    </Card>
  );
}

export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="animate-fade-up grid gap-6 lg:grid-cols-2">
      {user.role === 'student' && <TrackSettingsCard />}
      <ProfileForm />
      <PasswordForm />
    </div>
  );
}
import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, AUTH_TOKEN_KEY } from '../lib/api';

const empty = { current: '', next: '', repeat: '' };

// Settings: the signed-in admin changes their own password.
export default function ChangePassword() {
  const { user, passwordChanged } = useAuth();
  const [form, setForm] = useState(empty);
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setFields({});
    setError('');
    setDone(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.repeat) {
      setFields({ repeat: 'The two new passwords do not match.' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.changePassword(form.current, form.next);
      localStorage.setItem(AUTH_TOKEN_KEY, res.token);
      setForm(empty);
      setFields({});
      setError('');
      setDone(true);
      passwordChanged();
    } catch (err) {
      setFields({ current: err.fields?.currentPassword, next: err.fields?.newPassword });
      setError(err.message);
    }
    setSaving(false);
  };

  const input = (key, id, label, autoComplete) => (
    <div>
      <label htmlFor={id} className="label-field">{label}</label>
      <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} className="input-field" value={form[key]} onChange={set(key)} required aria-invalid={Boolean(fields[key])} />
      {fields[key] && <p className="mt-1 text-xs text-red-600">{fields[key]}</p>}
    </div>
  );

  return (
    <section className="card mt-6 max-w-3xl p-6">
      <h2 className="flex items-center gap-2 font-semibold text-heading"><KeyRound className="h-4 w-4 text-primary" /> Change password</h2>
      <p className="mt-1 text-sm text-muted">For {user?.email || 'your account'}. Use at least 10 characters with a letter and a number. Other devices will be signed out.</p>
      {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {done && <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Password changed. Use the new password next time you sign in.</p>}
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:max-w-md">
        <input type="email" name="username" autoComplete="username" value={user?.email || ''} readOnly hidden />
        {input('current', 'pw-current', 'Current password', 'current-password')}
        {input('next', 'pw-new', 'New password', 'new-password')}
        {input('repeat', 'pw-repeat', 'New password again', 'new-password')}
        <label className="flex items-center gap-2 text-sm text-body">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
        </label>
        <button type="submit" className="btn-primary w-fit" disabled={saving}>{saving ? 'Saving...' : 'Change password'}</button>
      </form>
    </section>
  );
}

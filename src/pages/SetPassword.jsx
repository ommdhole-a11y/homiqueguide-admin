import { useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../lib/api';

// Opened from the email. The key sits after "#", so it never reaches a server log.
export default function SetPassword() {
  const [token] = useState(() => window.location.hash.slice(1));
  const [p, setP] = useState({ a: '', b: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (p.a !== p.b) return setError('The two passwords are not the same.');
    setBusy(true); setError('');
    try {
      const r = await request('/auth/setup', { method: 'POST', skipAuth: true, body: JSON.stringify({ token, password: p.a }) });
      setDone(r.data.email);
    } catch (x) { setError(x.message); }
    setBusy(false);
  };
  return (
    <main className="flex min-h-screen items-center justify-center p-6"><div className="card w-full max-w-md p-8">
      <img src="/logo.svg" alt="HomiqueGuide" className="h-11 w-auto" />
      {done ? <><h1 className="mt-6 text-2xl font-bold text-heading">Password saved</h1><p className="mt-2 text-sm text-body">Sign in with {done} and your new password.</p><Link to="/login" className="btn-primary mt-6 w-full">Sign in</Link></> : (
        <form onSubmit={save} className="mt-6 space-y-4">
          <div><h1 className="text-2xl font-bold text-heading">Choose your password</h1><p className="mt-2 text-sm text-body">At least 10 characters, with a letter and a number.</p></div>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div><label htmlFor="sp-a" className="label-field">New password</label><input id="sp-a" type="password" autoComplete="new-password" required className="input-field" value={p.a} onChange={(e) => setP({ ...p, a: e.target.value })} /></div>
          <div><label htmlFor="sp-b" className="label-field">Same password again</label><input id="sp-b" type="password" autoComplete="new-password" required className="input-field" value={p.b} onChange={(e) => setP({ ...p, b: e.target.value })} /></div>
          <button className="btn-primary w-full" disabled={busy || !token}>{busy ? 'Saving…' : 'Save password'}</button>
          {!token && <p className="text-sm text-red-600">Open the full link from your email.</p>}
        </form>
      )}
    </div></main>
  );
}

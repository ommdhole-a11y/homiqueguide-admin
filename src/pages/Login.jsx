import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/';

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      navigate(from, { replace: true });
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-primary to-secondary p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <img src="/logo-white.svg" alt="Homique" className="h-12 w-auto" />
          <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-semibold">Admin</span>
        </div>

        <div>
          <h1 className="text-4xl font-bold leading-tight">
            Manage properties across India, UK &amp; US
          </h1>
          <p className="mt-4 max-w-md text-lg text-white/80">
            Centralized admin dashboard for properties, leads, FAQs, and SEO page templates.
          </p>
        </div>

        <p className="text-sm text-white/60">&copy; 2026 HomiqueGuide. All rights reserved.</p>
      </div>

      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2.5">
              <img src="/logo.svg" alt="Homique" className="h-11 w-auto" />
              <span className="rounded-md bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">Admin</span>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-heading">Welcome back</h2>
          <p className="mt-2 text-sm text-muted">Sign in to access the admin dashboard</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="label-field">
                Email or employee ID
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  type="text"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-10"
                  placeholder="you@example.com or HQ101"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label-field">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-10"
                  placeholder="Enter your password"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

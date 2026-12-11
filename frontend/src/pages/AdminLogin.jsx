import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import skCover from '../assets/SKCOVER.jpg';
import './AdminLogin.css';

const apiBase = (
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:5000' : '')
).replace(/\/+$/, '');

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    if (!apiBase) {
      setErrorMsg('Backend URL is not configured. Set VITE_API_URL and rebuild the frontend.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || 'Invalid credentials. Please try again.');
        return;
      }

      const token = data.token || data.accessToken || data.jwt || '';
      if (token) {
        localStorage.setItem('sk_auth_token', token);
      }
      if (data.admin || data.user) {
        localStorage.setItem('sk_admin_user', JSON.stringify(data.admin || data.user));
      }

      navigate('/admin');
    } catch {
      setErrorMsg(`Unable to reach the server at ${apiBase}. Make sure the backend is running.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="sk-admin-login min-h-screen flex flex-col bg-[#f4f6fa] text-slate-900">
      <header className="sk-login-header bg-white border-b border-slate-200 px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            className="sk-login-mark"
            src="/sk-logo.png"
            alt="SK Potrero logo"
          />
          <div>
            <div className="text-sm font-semibold text-slate-900 leading-tight">
              Sangguniang Kabataan ng Potrero
            </div>
            <div className="text-xs text-slate-500">Barangay Potrero, Malabon City</div>
          </div>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
          Back to kiosk
        </Link>
      </header>

      <main className="sk-login-main flex-1 flex items-center justify-center px-4 py-10">
        <div className="sk-login-layout w-full max-w-6xl">
          <section
            className="sk-login-story"
            aria-label="Sangguniang Kabataan community"
          >
            <img
              className="sk-login-cover"
              src={skCover}
              alt="Sangguniang Kabataan ng Potrero members together"
            />
            <div className="sk-login-story-content">
              <div className="sk-login-story-label">
                <ShieldCheck className="h-4 w-4" />
                <span>Potrero SK · Administrator portal</span>
              </div>
              <h2>
                Welcome to
                <br />
                your workspace.
              </h2>
              <p>
                Attendance, NFC records, and monthly reports for the SK Council and Staff of SK Potrero.
              </p>
            </div>
          </section>

          <section className="sk-login-card">
            <div className="sk-login-eyebrow">
              <ShieldCheck className="h-4 w-4" />
              <span>Administrator access</span>
            </div>
            <h1>Welcome back</h1>
            <p className="sk-login-description">
              Sign in to continue to your attendance and reporting workspace.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700 font-medium"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="sk-login-form space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-500/15 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-500/15 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="sk-login-submit w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-60 text-white text-sm font-semibold py-2.5 px-4 transition cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </section>
        </div>
      </main>

      <footer className="sk-login-footer border-t border-slate-200/80 px-8 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div>SK ng Potrero · Malabon City</div>
        <div>Official attendance station / Philippine Time (UTC+08:00)</div>
      </footer>
    </div>
  );
}
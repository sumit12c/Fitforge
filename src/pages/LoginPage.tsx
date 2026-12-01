import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Database } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { setAuthenticatedUser, systemHealth } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      setAuthenticatedUser(res.data.user, res.data.token);
      showToast('Welcome back to FitForge.', 'success');
      if (!res.data.user.onboardingCompleted) {
        navigate('/onboarding');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0A] text-[#F5F7F5] grid lg:grid-cols-2">
      {/* Left Visual Column */}
      <div className="auth-visual-enter relative hidden lg:flex flex-col justify-between p-10 bg-[#111613] border-r border-[#26332B] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#090B0A] via-[#111613] to-[#171E19]">
          <img
            src="/src/assets/images/fitforge_auth_hero_1796038542378.jpg"
            alt="Strength training athlete in dark studio"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0A] via-[#090B0A]/55 to-[#090B0A]/30" />
        </div>

        <div className="relative z-10">
          <Link to="/login" className="font-display text-2xl font-bold tracking-tight text-[#F5F7F5]">
            Fit<span className="text-[#78E6A0]">Forge</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-medium text-[#78E6A0] mb-3">Training · Nutrition · Recovery · AI Coach</p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#F5F7F5] leading-tight">
            Structured training and measurable progress in one system.
          </h1>
          <p className="mt-4 text-sm text-[#929B94] leading-relaxed">
            Log progressive overload sets, track Indian and global nutrition staples, monitor sleep and soreness, and consult an AI coach grounded in your real records.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="auth-content-enter w-full max-w-md mx-auto">
          <div className="lg:hidden mb-8">
            <span className="font-display text-2xl font-bold text-[#F5F7F5]">
              Fit<span className="text-[#78E6A0]">Forge</span>
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7F5]">Sign in to FitForge</h2>
          <p className="mt-2 text-sm text-[#929B94]">
            Access your training schedule, nutrition log, and progress analytics.
          </p>

          {systemHealth && !systemHealth.database.connected && (
            <div className="mt-6 rounded-xl bg-[#171E19] border border-[#26332B] p-4 flex items-start gap-3">
              <Database className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-[#929B94] leading-relaxed">
                <p className="font-semibold text-[#F5F7F5]">MongoDB Atlas Not Connected</p>
                <p className="mt-1">
                  Configure <code className="font-mono text-[#78E6A0]">MONGODB_URI</code> in your <code className="font-mono">.env</code> file or environment Secrets before signing in.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-xl bg-rose-950/50 border border-rose-500/40 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#929B94] mb-1.5">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] placeholder-[#929B94]/50 focus:outline-none focus:border-[#78E6A0] transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-xs font-medium text-[#929B94]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-[#78E6A0] hover:text-[#35C878]">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 pr-10 text-sm text-[#F5F7F5] placeholder-[#929B94]/50 focus:outline-none focus:border-[#78E6A0] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#929B94] hover:text-[#F5F7F5]"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#929B94]">
            New to FitForge?{' '}
            <Link to="/register" className="text-[#78E6A0] font-medium hover:text-[#35C878]">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

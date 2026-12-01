import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { setAuthenticatedUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!termsAccepted) {
      setError('Please accept the terms and privacy notice to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/register', {
        fullName,
        email,
        dateOfBirth,
        password,
        confirmPassword,
        termsAccepted,
      });
      setAuthenticatedUser(res.data.user, res.data.token);
      showToast('Account created. Complete your setup to personalize targets.', 'success');
      navigate('/onboarding');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0A] text-[#F5F7F5] grid lg:grid-cols-2">
      <div className="auth-visual-enter relative hidden lg:flex flex-col justify-between p-10 bg-[#111613] border-r border-[#26332B] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#090B0A] via-[#111613] to-[#171E19]">
          <img
            src="/src/assets/images/fitforge_auth_hero_1796038542378.jpg"
            alt="Athlete training in dark studio"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-50"
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0A] via-[#090B0A]/60 to-[#090B0A]/30" />
        </div>
        <div className="relative z-10">
          <Link to="/login" className="font-display text-2xl font-bold tracking-tight text-[#F5F7F5]">
            Fit<span className="text-[#78E6A0]">Forge</span>
          </Link>
        </div>
        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-medium text-[#78E6A0] mb-3">Private · Persistent · Data-Grounded</p>
          <h1 className="font-display text-4xl font-bold text-[#F5F7F5] leading-tight">
            Build sustainable training habits backed by your own numbers.
          </h1>
          <p className="mt-4 text-sm text-[#929B94] leading-relaxed">
            Every calorie target, progressive overload suggestion, recovery recommendation, and AI Coach response adapts to your profile and real logs.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="auth-content-enter w-full max-w-md mx-auto">
          <div className="lg:hidden mb-6">
            <span className="font-display text-2xl font-bold text-[#F5F7F5]">
              Fit<span className="text-[#78E6A0]">Forge</span>
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7F5]">Create your account</h2>
          <p className="mt-2 text-sm text-[#929B94]">
            Start with your personal profile, then customize your fitness and nutrition targets.
          </p>

          {error && (
            <div className="mt-5 rounded-xl bg-rose-950/50 border border-rose-500/40 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fullName" className="block text-xs font-medium text-[#929B94] mb-1.5">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] placeholder-[#929B94]/50 focus:outline-none focus:border-[#78E6A0]"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-[#929B94] mb-1.5">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] placeholder-[#929B94]/50 focus:outline-none focus:border-[#78E6A0]"
              />
            </div>

            <div>
              <label htmlFor="dob" className="block text-xs font-medium text-[#929B94] mb-1.5">
                Date of birth
              </label>
              <input
                id="dob"
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-pw" className="block text-xs font-medium text-[#929B94] mb-1.5">
                  Password (8+ chars)
                </label>
                <div className="relative">
                  <input
                    id="reg-pw"
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars"
                    className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 pr-9 text-sm text-[#F5F7F5] placeholder-[#929B94]/50 focus:outline-none focus:border-[#78E6A0]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#929B94] hover:text-[#F5F7F5]"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reg-pw2" className="block text-xs font-medium text-[#929B94] mb-1.5">
                  Confirm password
                </label>
                <input
                  id="reg-pw2"
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] placeholder-[#929B94]/50 focus:outline-none focus:border-[#78E6A0]"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 rounded border-[#26332B] bg-[#111613] text-[#78E6A0] focus:ring-[#78E6A0]"
              />
              <span className="text-xs text-[#929B94] leading-relaxed">
                I agree to the FitForge Terms of Service and Privacy Policy, and understand that nutrition and workout estimates are educational tools rather than medical advice.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#929B94]">
            Already registered?{' '}
            <Link to="/login" className="text-[#78E6A0] font-medium hover:text-[#35C878]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [testingCode, setTestingCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.resetTokenForTesting) {
        setTestingCode(res.data.resetTokenForTesting);
      }
      showToast(res.data.message || 'Reset instructions generated.', 'info');
      setStep('reset');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to initiate password reset.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post('/auth/reset-password', { email, token, newPassword });
      showToast(res.data.message || 'Password updated.', 'success');
      navigate('/login');
    } catch (err) {
      setError(getErrorMessage(err, 'Password reset failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0A] text-[#F5F7F5] flex items-center justify-center p-6">
      <div className="auth-content-enter w-full max-w-md rounded-2xl bg-[#111613] border border-[#26332B] p-6 sm:p-8">
        <Link to="/login" className="inline-flex items-center gap-2 text-xs text-[#929B94] hover:text-[#F5F7F5] mb-6">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to sign in</span>
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <KeyRound className="w-5 h-5 text-[#78E6A0]" />
          <h1 className="font-display text-2xl font-bold text-[#F5F7F5]">Reset Password</h1>
        </div>
        <p className="text-sm text-[#929B94]">
          {step === 'request'
            ? 'Enter your account email to generate a 30-minute password reset code.'
            : 'Enter your verification code and choose a new password.'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-rose-950/50 border border-rose-500/40 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {testingCode && step === 'reset' && (
          <div className="mt-4 rounded-xl bg-[#171E19] border border-[#26332B] p-3 text-xs text-[#929B94]">
            Verification code (local preview mode):{' '}
            <code className="font-mono text-[#78E6A0] select-all">{testingCode}</code>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fp-email" className="block text-xs font-medium text-[#929B94] mb-1.5">
                Email address
              </label>
              <input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] py-2.5 text-sm font-semibold transition-colors"
            >
              {submitting ? 'Generating code...' : 'Generate Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fp-token" className="block text-xs font-medium text-[#929B94] mb-1.5">
                Verification code
              </label>
              <input
                id="fp-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset code"
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 font-mono text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
              />
            </div>
            <div>
              <label htmlFor="fp-newpw" className="block text-xs font-medium text-[#929B94] mb-1.5">
                New password (min 8 chars)
              </label>
              <input
                id="fp-newpw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] py-2.5 text-sm font-semibold transition-colors"
            >
              {submitting ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

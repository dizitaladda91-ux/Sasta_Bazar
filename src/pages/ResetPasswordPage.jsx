import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Lock } from 'lucide-react';
import { api } from '../services/api';
import { InlineSpinner } from '../components/common/LoadingStates';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get('uid') || '';
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.title = 'Reset Password | SASTA BAZAAR - Everyday Luxury';
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.resetPassword({ uid, token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-sasta-yellow-cream/30 min-h-[75vh] py-12 sm:py-20 px-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-sasta-border p-6 sm:p-8 shadow-sm space-y-5">
        {done ? (
          <div className="text-center space-y-4">
            <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
            <h1 className="font-serif text-2xl font-bold text-sasta-heading">Password Updated!</h1>
            <p className="text-xs text-sasta-body">Your password has been reset. You can now sign in with your new password.</p>
            <Link
              to="/login"
              className="inline-block w-full rounded-lg bg-sasta-gold hover:bg-sasta-gold-hover py-3 text-xs font-bold uppercase tracking-wider text-sasta-heading"
            >
              Go to Sign In
            </Link>
          </div>
        ) : !uid || !token ? (
          <div className="text-center space-y-3">
            <h1 className="font-serif text-2xl font-bold text-sasta-heading">Invalid Reset Link</h1>
            <p className="text-xs text-sasta-body">This password reset link is missing or expired. Please request a new one from the Sign In page.</p>
            <Link to="/login" className="inline-block text-xs font-bold text-sasta-gold-dark hover:underline">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-center space-y-1">
              <Lock className="w-8 h-8 text-sasta-gold-dark mx-auto" />
              <h1 className="font-serif text-2xl font-bold text-sasta-heading">Set New Password</h1>
              <p className="text-xs text-sasta-muted">Choose a strong password of at least 8 characters.</p>
            </div>
            {error && <p className="rounded border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">{error}</p>}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-sasta-border px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-sasta-border px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-sasta-gold hover:bg-sasta-gold-hover py-3 text-xs font-bold uppercase tracking-wider text-sasta-heading disabled:opacity-60"
            >
              <span className="inline-flex items-center justify-center gap-2">{submitting && <InlineSpinner />}{submitting ? 'Updating…' : 'Reset Password'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

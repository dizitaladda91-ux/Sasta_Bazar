import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { InlineSpinner } from '../components/common/LoadingStates';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const subscriberToken = searchParams.get('subscriberToken') || '';
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState({ loading: true, ok: false, message: '' });

  useEffect(() => {
    document.title = 'Verify Email | SASTA BAZAAR - Everyday Luxury';
    window.scrollTo(0, 0);
    if (!token && !subscriberToken) {
      setStatus({ loading: false, ok: false, message: 'Verification token is missing.' });
      return;
    }
    (subscriberToken ? api.verifyNewsletter(subscriberToken) : api.verifyEmail(token))
      .then((res) => {
        setStatus({ loading: false, ok: true, message: res.message || 'Email verified successfully!' });
        refreshUser?.().catch(() => {});
      })
      .catch((err) => {
        setStatus({ loading: false, ok: false, message: err.message || 'Invalid or expired verification link.' });
      });
  }, [token, subscriberToken, refreshUser]);

  return (
    <div className="bg-sasta-yellow-cream/30 min-h-[75vh] py-12 sm:py-20 px-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-sasta-border p-8 shadow-sm text-center space-y-4">
        {status.loading ? (
          <div className="flex flex-col items-center gap-3 text-sm text-sasta-muted"><InlineSpinner className="h-6 w-6" /><p>Verifying your email address…</p><div className="w-full space-y-2 pt-2" aria-busy="true"><div className="h-3 animate-pulse rounded bg-neutral-100" /><div className="h-3 w-4/5 animate-pulse rounded bg-neutral-100 mx-auto" /></div></div>
        ) : status.ok ? (
          <>
            <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
            <h1 className="font-serif text-2xl font-bold text-sasta-heading">Email Verified!</h1>
            <p className="text-xs text-sasta-body">{status.message}</p>
            <Link
              to="/account"
              className="inline-block w-full rounded-lg bg-sasta-gold hover:bg-sasta-gold-hover py-3 text-xs font-bold uppercase tracking-wider text-sasta-heading"
            >
              Go to My Account
            </Link>
          </>
        ) : (
          <>
            <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
            <h1 className="font-serif text-2xl font-bold text-sasta-heading">Verification Failed</h1>
            <p className="text-xs text-sasta-body">{status.message}</p>
            <Link
              to="/login"
              className="inline-block w-full rounded-lg bg-sasta-navy py-3 text-xs font-bold uppercase tracking-wider text-white"
            >
              Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

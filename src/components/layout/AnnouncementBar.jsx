import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { api } from '../../services/api';
import { InlineSpinner } from '../common/LoadingStates';
import { trackLead } from '../../utils/analytics';

export default function AnnouncementBar() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.subscribeNewsletter(trimmed);
      trackLead('announcement_bar');
      if (res.couponCode) setCouponCode(res.couponCode);
      else setConfirmationMessage(res.message || 'Check your email to confirm your subscription.');
      setEmail('');
    } catch (err) {
      setError(err.message || 'Enter a valid email');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#e9d7c4] px-4 py-1.5 text-[11px] font-medium text-[#253044] sm:text-xs border-b border-[#d9c3aa]">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <span className="font-semibold tracking-wide">
          Subscribe &amp; Verify Your Email for 10% Off
        </span>

        {couponCode ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-bold text-emerald-800">
            <Check className="h-3 w-3" />
            Code: <span className="font-mono">{couponCode}</span>
          </span>
        ) : confirmationMessage ? (
          <span role="status" className="text-[11px] font-semibold text-emerald-800">{confirmationMessage}</span>
        ) : (
          <form onSubmit={handleSubscribe} className="inline-flex items-center gap-1.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email..."
              aria-label="Subscribe email for 10% off"
              className="h-7 w-44 sm:w-52 rounded-full border border-[#c9b095] bg-white/95 px-3 text-[11px] text-[#1F1F1F] placeholder-[#777777] focus:border-[#B8862B] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-7 rounded-full bg-[#0F1E36] px-3.5 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1E2D48] transition-colors disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-1.5">{submitting && <InlineSpinner className="h-3 w-3" />}{submitting ? 'Sending…' : 'Subscribe'}</span>
            </button>
          </form>
        )}

        {error && <span className="text-[11px] font-semibold text-rose-700">{error}</span>}
      </div>
    </div>
  );
}

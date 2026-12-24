import React, { useEffect, useState } from 'react';
import { Check, Copy, Gift, Sparkles, X } from 'lucide-react';
import { api } from '../../services/api';
import { InlineSpinner } from './LoadingStates';
import { trackLead } from '../../utils/analytics';

const STORAGE_KEY = 'sb_subscribe_popup_seen';

export default function SubscribePopup({ pathname = '' }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (pathname.startsWith('/admin')) return undefined;
    try {
      if (localStorage.getItem(STORAGE_KEY)) return undefined;
    } catch {
      return undefined;
    }

    const timer = setTimeout(() => {
      setOpen(true);
    }, 3500);

    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const markSeen = (value = 'dismissed') => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Ignore storage errors in private browsing.
    }
  };

  const handleDismiss = () => {
    markSeen('dismissed');
    setOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.subscribeNewsletter(trimmed);
      trackLead('subscribe_popup');
      if (res.couponCode) setCouponCode(res.couponCode);
      else setConfirmationMessage(res.message || 'Check your email to confirm your subscription.');
      markSeen('subscribed');
    } catch (err) {
      setError(err.message || 'Please enter a valid email address.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!couponCode) return;
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-popup-title"
      onClick={handleDismiss}
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#B8862B]/40 bg-[#FFFCF5] shadow-2xl grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close offer popup"
          className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 text-sasta-heading shadow-xs transition-colors hover:bg-sasta-gold"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Image Panel */}
        <div className="relative hidden md:block md:col-span-5 bg-[#F6ECD9]">
          <img
            src="/hero-collection-1.png"
            alt="Sasta Bazaar Everyday Luxury Ethnic Wear"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sasta-gold">
              Everyday Luxury
            </p>
            <p className="text-xs font-medium text-white/90">
              Handcrafted Suits, Lehengas &amp; Hijabs
            </p>
          </div>
        </div>

        {/* Right Content Panel */}
        <div className="p-6 sm:p-8 md:col-span-7 flex flex-col justify-center space-y-4">
          <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#B8862B]/30 bg-[#F6ECD9]/70 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#B8862B]">
            <Gift className="h-3.5 w-3.5" />
            <span>Welcome Gift</span>
          </div>

          <div>
            <h2
              id="subscribe-popup-title"
              className="font-serif text-2xl sm:text-3xl font-bold text-sasta-heading leading-tight"
            >
              Subscribe &amp; Receive 10% Off Your First Order
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-sasta-body leading-relaxed">
              Join our VIP list for instant access to your 10% welcome discount, early festive drops, and exclusive offers.
            </p>
          </div>

          {!couponCode && !confirmationMessage ? (
            <form onSubmit={handleSubmit} className="space-y-3 pt-1">
              <div>
                <label htmlFor="popup-subscribe-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="popup-subscribe-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-lg border border-sasta-border bg-white px-4 py-3 text-xs sm:text-sm text-sasta-heading outline-none focus:border-[#B8862B]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-600 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-sasta-gold hover:bg-sasta-gold-hover py-3 text-xs font-bold uppercase tracking-wider text-sasta-heading shadow-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                {submitting ? <InlineSpinner className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>{submitting ? 'Unlocking Offer…' : 'Get My 10% Off'}</span>
              </button>

              <button
                type="button"
                onClick={handleDismiss}
                className="w-full text-center text-[11px] text-sasta-muted hover:text-sasta-heading transition-colors"
              >
                No thanks, I&apos;ll pay full price
              </button>
            </form>
          ) : couponCode ? (
            <div className="space-y-4 pt-1">
              <div className="rounded-xl border border-dashed border-[#B8862B] bg-white p-4 text-center space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Your 10% Off Code Is Ready!
                </p>
                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-xl font-extrabold tracking-widest text-sasta-navy">
                    {couponCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-md border border-sasta-border bg-sasta-yellow-cream px-2.5 py-1 text-[11px] font-semibold text-sasta-heading hover:bg-sasta-yellow-light"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-sasta-muted">
                  Apply this code at checkout for 10% off your first order.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-full bg-sasta-navy hover:bg-sasta-navy-light py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                {confirmationMessage}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-full bg-sasta-navy hover:bg-sasta-navy-light py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

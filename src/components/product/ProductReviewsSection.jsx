import React, { useEffect, useState } from 'react';
import { MessageSquare, Star } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { InlineSpinner } from '../common/LoadingStates';

function StarRow({ rating, size = 'w-4 h-4' }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${star <= Math.round(rating) ? 'fill-sasta-gold text-sasta-gold-dark' : 'text-neutral-300'}`}
        />
      ))}
    </div>
  );
}

export default function ProductReviewsSection({ handle }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ totalReviews: 0, averageRating: 0, breakdown: [] });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    reviewerName: user?.name || '',
    reviewerEmail: user?.email || '',
    rating: 5,
    title: '',
    body: ''
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        reviewerName: prev.reviewerName || user.name || '',
        reviewerEmail: prev.reviewerEmail || user.email || ''
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!handle) return;
    let active = true;
    setLoading(true);
    api.getProductReviews(handle)
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews || []);
        setSummary(res.summary || { totalReviews: 0, averageRating: 0, breakdown: [] });
      })
      .catch(() => {
        if (!active) return;
        setReviews([]);
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [handle]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.submitProductReview(handle, {
        reviewerName: form.reviewerName,
        reviewerEmail: form.reviewerEmail,
        rating: form.rating,
        title: form.title,
        body: form.body
      });
      if (res.review) {
        const nextReviews = [res.review, ...reviews];
        const totalReviews = nextReviews.length;
        const averageRating = Number(
          (nextReviews.reduce((sum, r) => sum + Number(r.rating), 0) / totalReviews).toFixed(1)
        );
        const breakdown = [5, 4, 3, 2, 1].map((star) => ({
          star,
          count: nextReviews.filter((r) => Number(r.rating) === star).length
        }));
        setReviews(nextReviews);
        setSummary({ totalReviews, averageRating, breakdown });
      }
      setForm((prev) => ({ ...prev, rating: 5, title: '', body: '' }));
      setShowForm(false);
      setFeedback({ type: 'success', message: res.message || 'Thank you for your review!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not submit review.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="customer-reviews" className="pt-12 mt-12 border-t border-sasta-border space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
            Verified Feedback
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-sasta-heading">
            Customer Reviews
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="self-start sm:self-auto rounded-full bg-sasta-navy hover:bg-sasta-navy-light text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 transition-colors"
        >
          {showForm ? 'Cancel Review' : 'Write a Review'}
        </button>
      </div>

      {feedback.message && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Rating Summary */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 rounded-xl border border-sasta-border bg-sasta-yellow-cream/40 p-5 sm:p-6">
        <div className="md:col-span-4 flex flex-col justify-center items-center text-center border-b md:border-b-0 md:border-r border-sasta-border pb-4 md:pb-0 md:pr-6">
          <div className="text-4xl font-extrabold text-sasta-navy">
            {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : '5.0'}
          </div>
          <div className="mt-1">
            <StarRow rating={summary.totalReviews > 0 ? summary.averageRating : 5} size="w-5 h-5" />
          </div>
          <p className="mt-1.5 text-xs text-sasta-muted">
            {summary.totalReviews > 0
              ? `Based on ${summary.totalReviews} customer ${summary.totalReviews === 1 ? 'review' : 'reviews'}`
              : 'Be the first to review this style'}
          </p>
        </div>

        <div className="md:col-span-8 space-y-2 flex flex-col justify-center">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.breakdown?.find((b) => b.star === star)?.count || 0;
            const pct = summary.totalReviews > 0 ? Math.round((count / summary.totalReviews) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-10 font-semibold text-sasta-heading">{star} ★</span>
                <div className="flex-1 h-2 rounded-full bg-white border border-sasta-border overflow-hidden">
                  <div className="h-full bg-sasta-gold" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-8 text-right text-sasta-muted">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Write a Review Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-sasta-border bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <h3 className="font-serif text-lg font-bold text-sasta-heading">Share Your Experience</h3>

          <div>
            <span className="block text-xs font-semibold text-sasta-heading mb-1.5">Your Rating *</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, rating: star }))}
                  className="p-1 transition-transform hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-6 h-6 ${star <= form.rating ? 'fill-sasta-gold text-sasta-gold-dark' : 'text-neutral-300'}`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Your Name *</label>
              <input
                type="text"
                required
                value={form.reviewerName}
                onChange={(e) => setForm((p) => ({ ...p, reviewerName: e.target.value }))}
                placeholder="e.g. Ayesha Khan"
                className="w-full rounded-lg border border-sasta-border px-3 py-2 outline-none focus:border-sasta-gold"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Email (optional, kept private)</label>
              <input
                type="email"
                value={form.reviewerEmail}
                onChange={(e) => setForm((p) => ({ ...p, reviewerEmail: e.target.value }))}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-sasta-border px-3 py-2 outline-none focus:border-sasta-gold"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-semibold mb-1">Review Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Gorgeous fabric and stitching!"
              className="w-full rounded-lg border border-sasta-border px-3 py-2 outline-none focus:border-sasta-gold"
            />
          </div>

          <div className="text-xs">
            <label className="block font-semibold mb-1">Your Review *</label>
            <textarea
              rows={4}
              required
              value={form.body}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              placeholder="Tell others about the fit, fabric quality, and delivery..."
              className="w-full rounded-lg border border-sasta-border px-3 py-2 outline-none focus:border-sasta-gold"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-sasta-border px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-sasta-gold hover:bg-sasta-gold-hover px-6 py-2 text-xs font-bold uppercase tracking-wider text-sasta-heading disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-2">{submitting && <InlineSpinner className="h-3.5 w-3.5" />}{submitting ? 'Submitting…' : 'Submit Review'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Reviews List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Loading reviews" aria-busy="true">
          {[0, 1].map((item) => <div key={item} className="rounded-xl border border-sasta-border bg-white p-5 space-y-3"><div className="h-3 w-24 animate-pulse rounded bg-neutral-200" /><div className="h-3 w-2/3 animate-pulse rounded bg-neutral-100" /><div className="h-3 w-full animate-pulse rounded bg-neutral-100" /><div className="h-3 w-1/3 animate-pulse rounded bg-neutral-100" /></div>)}
        </div>
      ) : reviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <article key={rev.id} className="rounded-xl border border-sasta-border bg-white p-5 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <StarRow rating={rev.rating} />
                <span className="text-[11px] text-sasta-muted">
                  {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                </span>
              </div>
              {rev.title && <h4 className="font-bold text-sm text-sasta-heading">{rev.title}</h4>}
              <p className="text-xs text-sasta-body leading-relaxed">{rev.body}</p>
              <p className="text-[11px] font-semibold text-sasta-navy pt-1">
                — {rev.reviewerName} <span className="text-emerald-700 font-normal">• Verified Customer</span>
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-sasta-border bg-sasta-yellow-cream/20 p-8 text-center space-y-2">
          <MessageSquare className="w-6 h-6 mx-auto text-sasta-gold-dark opacity-80" />
          <p className="font-serif text-base font-bold text-sasta-heading">No reviews yet</p>
          <p className="text-xs text-sasta-muted">Have you worn this outfit? Share your review with fellow shoppers!</p>
        </div>
      )}
    </section>
  );
}

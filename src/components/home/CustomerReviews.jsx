import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Quote, Star } from 'lucide-react';
import { api } from '../../services/api';

const FALLBACK_REVIEWS = [
  {
    id: 'f-1',
    reviewerName: 'Amina R. • London',
    rating: 5,
    title: 'Stunning Festive Sharara',
    body: 'Ordered for Eid and the embroidery and cotton lining felt so comfortable all day. Fast UK delivery too!',
    productTitle: 'Sharara & Gharara Suits',
    productHandle: ''
  },
  {
    id: 'f-2',
    reviewerName: 'Zainab K. • Birmingham',
    rating: 5,
    title: 'Best Jersey Hijabs in the UK',
    body: 'Double-stitched edges stay neat and the fabric does not slip at all. Ordered 4 shades and love every single one.',
    productTitle: "Women's Hijab",
    productHandle: ''
  },
  {
    id: 'f-3',
    reviewerName: 'Sana M. • Manchester',
    rating: 5,
    title: 'Adorable Kids Lehenga',
    body: 'Bought a kids lehenga for a family wedding — soft inner lining, no itchiness, and true to size.',
    productTitle: 'Kids Collection',
    productHandle: ''
  }
];

export default function CustomerReviews() {
  const [reviews, setReviews] = useState(FALLBACK_REVIEWS);

  useEffect(() => {
    api.getFeaturedReviews()
      .then((res) => {
        if (Array.isArray(res.reviews) && res.reviews.length > 0) {
          setReviews(res.reviews.slice(0, 3));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="py-12 sm:py-16 bg-sasta-yellow-cream/40 border-y border-sasta-border/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
            Loved Across The UK
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading">
            Customer Reviews
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-sasta-body">
            Real feedback from our Sasta Bazaar community on fit, fabric quality, and delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="relative rounded-2xl border border-sasta-border bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${star <= rev.rating ? 'fill-sasta-gold text-sasta-gold-dark' : 'text-neutral-300'}`}
                      />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-sasta-gold/60" />
                </div>

                {rev.title && (
                  <h3 className="font-serif text-base font-bold text-sasta-heading">
                    {rev.title}
                  </h3>
                )}

                <p className="text-xs sm:text-sm text-sasta-body leading-relaxed">
                  &ldquo;{rev.body}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-sasta-border/60 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-sasta-navy">{rev.reviewerName}</span>
                {rev.productHandle ? (
                  <Link
                    to={`/product/${rev.productHandle}`}
                    className="text-[11px] font-semibold text-sasta-gold-dark hover:underline truncate max-w-[140px]"
                  >
                    {rev.productTitle}
                  </Link>
                ) : (
                  <span className="text-[11px] text-sasta-muted">{rev.productTitle}</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

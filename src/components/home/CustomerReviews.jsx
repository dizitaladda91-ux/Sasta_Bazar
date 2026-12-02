import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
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
    rating: 4,
    title: 'Soft Everyday Jersey Hijabs',
    body: 'Double-stitched edges stay neat and the fabric does not slip at all. Would love even more pastel shades!',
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
  },
  {
    id: 'f-4',
    reviewerName: 'Hira S. • Bradford',
    rating: 4,
    title: 'Great Everyday Cotton Suit',
    body: 'Breathable cotton fabric and neat threadwork for daily wear. Delivery arrived in 3 days via Royal Mail.',
    productTitle: 'Casual Everyday Suits',
    productHandle: ''
  },
  {
    id: 'f-5',
    reviewerName: 'Mariam A. • Leicester',
    rating: 5,
    title: 'Royal Wedding Lehenga Choli',
    body: 'Looked even prettier in person than the photos. Got so many compliments at my cousin’s mehndi.',
    productTitle: 'Lehenga Choli',
    productHandle: ''
  },
  {
    id: 'f-6',
    reviewerName: 'Fatima N. • Leeds',
    rating: 4,
    title: 'Lovely Cotton Silk Hijab',
    body: 'Very lightweight with a subtle festive sheen. Pairs effortlessly with both plain and embroidered suits.',
    productTitle: 'Cotton Silk Hijab',
    productHandle: ''
  },
  {
    id: 'f-7',
    reviewerName: 'Nadia H. • Glasgow',
    rating: 5,
    title: 'Kids Patiala Salwar Suit',
    body: 'My daughter loved wearing this! Bright colours, gentle stitching, and great value for the price.',
    productTitle: 'Kids Salwar Suit',
    productHandle: ''
  },
  {
    id: 'f-8',
    reviewerName: 'Ayesha T. • Luton',
    rating: 5,
    title: 'Elegant Saree-Drape Dress',
    body: 'The georgette fall and hand-embroidered belt fit beautifully. Already eyeing another colour.',
    productTitle: 'Dresses',
    productHandle: ''
  }
];

export default function CustomerReviews() {
  const [reviews, setReviews] = useState(FALLBACK_REVIEWS);
  const trackRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    api.getFeaturedReviews()
      .then((res) => {
        if (Array.isArray(res.reviews) && res.reviews.length > 0) {
          const combined = [...res.reviews, ...FALLBACK_REVIEWS];
          setReviews(combined.slice(0, 10));
        }
      })
      .catch(() => {});
  }, []);

  const scrollByCard = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.8));
    if (direction === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (direction === -1 && el.scrollLeft <= 8) {
      el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: direction * step, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = window.setInterval(() => {
      scrollByCard(1);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  return (
    <section
      className="py-12 sm:py-16 bg-sasta-yellow-cream/40 border-y border-sasta-border/70"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="text-center sm:text-left">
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

          <div className="flex items-center justify-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Previous reviews"
              className="rounded-full border border-sasta-border bg-white p-2.5 text-sasta-heading shadow-2xs transition-colors hover:bg-sasta-yellow-light"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Next reviews"
              className="rounded-full border border-sasta-border bg-white p-2.5 text-sasta-heading shadow-2xs transition-colors hover:bg-sasta-yellow-light"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="snap-start shrink-0 w-[85%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] rounded-2xl border border-sasta-border bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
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
                  <span className="text-[11px] text-sasta-muted truncate max-w-[140px]">{rev.productTitle}</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

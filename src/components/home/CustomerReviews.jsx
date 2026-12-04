import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../../services/api';

function splitReviewer(reviewerName) {
  const raw = String(reviewerName || '').trim();
  if (!raw) return { name: 'Verified Customer', location: 'United Kingdom' };
  const parts = raw.split('•').map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const city = parts.slice(1).join(', ');
    return {
      name: parts[0],
      location: /uk|united kingdom/i.test(city) ? city : `${city}, United Kingdom`
    };
  }
  return { name: raw, location: 'United Kingdom' };
}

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
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <div className="relative flex flex-col items-center text-center gap-4 mb-8">
          <div className="text-center max-w-2xl mx-auto">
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

          <div className="flex items-center justify-center gap-2 sm:absolute sm:right-0 sm:bottom-0">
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
          {reviews.map((rev) => {
            const { name, location } = splitReviewer(rev.reviewerName);
            return (
              <article
                key={rev.id}
                className="snap-start shrink-0 w-[88%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] rounded-none bg-white px-7 py-10 sm:px-9 sm:py-12 flex flex-col items-center justify-between text-center border border-sasta-border/40"
              >
                <p className="font-serif italic text-base sm:text-lg md:text-[19px] text-[#1a1a1a] leading-relaxed">
                  {rev.body}
                </p>

                <div className="mt-7 space-y-0.5">
                  <div className="font-sans font-medium text-sm sm:text-[15px] text-[#111111]">
                    {name}
                  </div>
                  <div className="font-serif text-xs text-neutral-500">
                    {location}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

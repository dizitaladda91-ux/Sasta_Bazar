import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const HIJAB_CARDS = [
  {
    id: 'jersey-hijab',
    title: 'Jersey Hijab',
    image: '/hijabs/jersey-hijab.jpg',
    link: '/womens-hijab'
  },
  {
    id: 'cotton-silk-hijab',
    title: 'Cotton Silk Hijab',
    image: '/hijabs/cotton-silk-hijab.jpg',
    link: '/womens-hijab'
  },
  {
    id: 'chiffon-hijab',
    title: 'Chiffon Hijab',
    image: '/hijabs/chiffon-hijab.jpg',
    link: '/womens-hijab'
  },
  {
    id: 'double-stitched-hijab',
    title: 'Double-Stitched Hijab',
    image: '/hijabs/double-stitched-hijab.jpg',
    link: '/womens-hijab'
  }
];

export default function BestSellersCarousel() {
  return (
    <section className="py-12 sm:py-16 bg-white overflow-hidden">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <div className="mb-8 sm:mb-10 text-center max-w-2xl mx-auto">
          <span className="text-[11px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
            Everyday Modest Essentials
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading">
            Scarves &amp; Hijabs Collection
          </h2>
          <p className="text-xs sm:text-sm text-sasta-body mt-1.5">
            Explore breathable double-stitched jersey, cotton silk, and chiffon hijabs crafted for effortless everyday wear.
          </p>
        </div>

        {/* 4 cards on desktop, single-card carousel on mobile */}
        <div
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:pb-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {HIJAB_CARDS.map((item) => (
            <Link
              key={item.id}
              to={item.link}
              aria-label={`${item.title} - Shop Now`}
              className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-auto snap-center group rounded-none overflow-hidden border border-sasta-border shadow-xs hover:shadow-card hover:border-sasta-gold transition-all duration-300 block bg-white"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/45 via-black/10 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded bg-sasta-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-sasta-heading shadow-md">
                    <span>Shop Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

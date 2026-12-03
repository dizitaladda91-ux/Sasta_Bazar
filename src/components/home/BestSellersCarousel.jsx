import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '../common/ProductCard';
import { useProducts } from '../../hooks/useProducts';

export default function BestSellersCarousel() {
  const scrollContainerRef = useRef(null);

  const { products } = useProducts({ collection: 'scarves', limit: 4 });
  const displayProducts = (products || []).slice(0, 4);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const { scrollLeft, clientWidth } = scrollContainerRef.current;
      const scrollAmount = clientWidth;
      scrollContainerRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-white overflow-hidden">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10">
          <div>
            <span className="text-[11px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
              Everyday Modest Essentials
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading">
              Scarves &amp; Hijabs Collection
            </h2>
            <p className="text-xs sm:text-sm text-sasta-body mt-1.5">
              Explore breathable double-stitched jersey, cotton silk, and linen hijabs crafted for effortless everyday wear.
            </p>
          </div>

          {/* View All & Mobile Carousel Arrows */}
          <div className="flex items-center gap-3 mt-4 sm:mt-0">
            <Link
              to="/womens-hijab"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sasta-navy hover:text-sasta-gold-dark transition-colors mr-2"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={() => scroll('left')}
              className="lg:hidden w-10 h-10 rounded-full border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-yellow-cream hover:border-sasta-gold transition-colors shadow-xs"
              aria-label="Previous items"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="lg:hidden w-10 h-10 rounded-full border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-yellow-cream hover:border-sasta-gold transition-colors shadow-xs"
              aria-label="Next items"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 cards on desktop, single-card carousel on mobile */}
        <div
          ref={scrollContainerRef}
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:pb-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {displayProducts.map((product) => (
            <div
              key={product.id}
              className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-auto snap-center"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

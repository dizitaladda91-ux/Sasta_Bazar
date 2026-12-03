import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '../common/ProductCard';
import { useProducts } from '../../hooks/useProducts';

export default function EverydayWearSection() {
  const scrollContainerRef = useRef(null);
  const { products, loading } = useProducts({ collection: 'casual-wear', limit: 5 });
  const displayProducts = (products || []).slice(0, 5);

  const scroll = (direction) => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, clientWidth } = scrollContainerRef.current;
    const scrollAmount = clientWidth;
    scrollContainerRef.current.scrollTo({
      left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
      behavior: 'smooth'
    });
  };

  if (!loading && displayProducts.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16 bg-white overflow-hidden">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
              Effortless Daily Elegance
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading">
              Everyday Wear
            </h2>
            <p className="text-xs sm:text-sm text-sasta-body mt-1.5">
              Breathable cotton suits, relaxed kurtis, and everyday ethnic wear crafted for all-day comfort.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/collection/casual-wear"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sasta-navy hover:text-sasta-gold-dark transition-colors mr-2"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => scroll('left')}
              className="lg:hidden w-10 h-10 rounded-full border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-yellow-cream hover:border-sasta-gold transition-colors shadow-xs"
              aria-label="Previous everyday wear items"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="lg:hidden w-10 h-10 rounded-full border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-yellow-cream hover:border-sasta-gold transition-colors shadow-xs"
              aria-label="Next everyday wear items"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:pb-0"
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

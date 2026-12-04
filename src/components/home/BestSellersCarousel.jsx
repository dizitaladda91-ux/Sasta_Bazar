import React from 'react';
import ProductCard from '../common/ProductCard';
import { useProducts } from '../../hooks/useProducts';

export default function BestSellersCarousel() {
  const { products } = useProducts({ collection: 'scarves', limit: 4 });
  const displayProducts = (products || []).slice(0, 4);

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
            Explore breathable double-stitched jersey, cotton silk, and linen hijabs crafted for effortless everyday wear.
          </p>
        </div>

        {/* 4 cards on desktop, single-card carousel on mobile */}
        <div
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:pb-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {displayProducts.map((product) => (
            <div
              key={product.id}
              className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-auto snap-center"
            >
              <ProductCard product={product} imageOnly />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

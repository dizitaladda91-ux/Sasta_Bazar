import React from 'react';
import ProductCard from '../common/ProductCard';
import { useProducts } from '../../hooks/useProducts';

export default function EverydayWearSection() {
  const { products, loading } = useProducts({ collection: 'casual-wear', limit: 4 });
  const displayProducts = (products || []).slice(0, 4);

  if (!loading && displayProducts.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16 bg-white overflow-hidden">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <div className="mb-8 sm:mb-10 text-center max-w-2xl mx-auto">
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

        <div
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:pb-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {loading ? Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-auto snap-center overflow-hidden border border-sasta-border/60">
              <div className="aspect-[2/3] animate-pulse bg-neutral-200" />
              <div className="space-y-3 p-3"><div className="h-3 w-4/5 animate-pulse rounded bg-neutral-200" /><div className="h-3 w-2/5 animate-pulse rounded bg-neutral-100" /></div>
            </div>
          )) : displayProducts.map((product, index) => (
            <div
              key={product.id}
              className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-auto snap-center"
            >
              <ProductCard product={product} imageOnly preload={index < 2} priority={index === 0} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

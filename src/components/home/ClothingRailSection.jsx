import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';

function WoodenHanger({ isActive }) {
  return (
    <div
      className={`relative z-20 flex flex-col items-center transition-transform duration-500 ease-out ${
        isActive ? 'scale-105' : 'scale-90 opacity-90'
      }`}
      aria-hidden="true"
    >
      {/* Chrome Hook resting on the horizontal rail */}
      <svg
        viewBox="0 0 40 30"
        className="w-7 h-5 -mb-1 text-neutral-500 drop-shadow-xs"
        fill="none"
      >
        <path
          d="M20 26V15C20 10.5 26 9.5 26 5.5C26 3 23.5 1.5 20.5 1.5C17.2 1.5 15 3.8 15 6.8"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      {/* Wooden Hanger Bar */}
      <svg
        viewBox="0 0 180 42"
        className={`h-8 transition-all duration-500 ease-out drop-shadow-sm ${
          isActive ? 'w-36 sm:w-44' : 'w-20 sm:w-24'
        }`}
        fill="none"
      >
        <defs>
          <linearGradient id="woodGrain" x1="0" y1="0" x2="180" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8d5b34" />
            <stop offset="50%" stopColor="#b57c4a" />
            <stop offset="100%" stopColor="#7a4c29" />
          </linearGradient>
        </defs>
        <path
          d="M90 6L16 30C10 32 10 39 18 39H162C170 39 170 32 164 30L90 6Z"
          fill="url(#woodGrain)"
          stroke="#6b4020"
          strokeWidth="1.5"
        />
        <line x1="34" y1="35" x2="146" y2="35" stroke="#5a3418" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function getHangTag(product) {
  const stock = Number(product?.stock ?? 0);
  const discount = Number(product?.discountPercent ?? 0);
  if (stock > 0 && stock <= 5) {
    return { text: `ONLY ${stock} LEFT`, dark: true };
  }
  if (discount > 0) {
    return { text: `-${discount}%`, dark: true };
  }
  if (product?.isNewArrival) {
    return { text: 'NEW', dark: false };
  }
  return null;
}

export default function ClothingRailSection() {
  const { products, loading } = useProducts({ limit: 12 });

  const railProducts = useMemo(() => {
    const list = Array.isArray(products) ? products : [];
    const filtered = list.filter(
      (item) =>
        item &&
        item.handle !== 'payment-test-item-001' &&
        Number(item.price) > 0 &&
        (item.primaryImage || item.images?.[0])
    );
    return filtered.slice(0, 8);
  }, [products]);

  const [activeIndex, setActiveIndex] = useState(2);
  const trackRef = useRef(null);

  useEffect(() => {
    if (railProducts.length > 0 && activeIndex >= railProducts.length) {
      setActiveIndex(Math.min(2, railProducts.length - 1));
    }
  }, [railProducts.length, activeIndex]);

  if (!loading && railProducts.length === 0) {
    return null;
  }

  const activeProduct = railProducts[activeIndex] || railProducts[0];

  const scrollRail = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const nextIdx = Math.max(0, Math.min(railProducts.length - 1, activeIndex + direction));
    setActiveIndex(nextIdx);
    el.scrollBy({ left: direction * 240, behavior: 'smooth' });
  };

  return (
    <section className="py-14 sm:py-20 bg-[#f6f4f0] border-y border-sasta-border/60 overflow-hidden select-none">
      <div className="w-full">
        {/* Eyebrow Header matching the reel structure */}
        <div className="text-center px-4 mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-sasta-heading/80">
            <span>New Collection</span>
            <span className="h-3 w-px bg-sasta-heading/35" aria-hidden="true" />
            <span>Everyday Luxury</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading mt-2">
            On The Boutique Rail
          </h2>
        </div>

        {/* Horizontal Metallic Clothing Rail + Hanging Garments */}
        <div className="relative w-full">
          {/* Full-width Metallic Clothing Rail Bar */}
          <div
            className="pointer-events-none absolute left-0 right-0 top-[9px] h-[5px] z-10 bg-gradient-to-b from-neutral-300 via-neutral-500 to-neutral-300 shadow-[0_2px_6px_rgba(0,0,0,0.18)]"
            aria-hidden="true"
          />

          {/* Left / Right Controls */}
          <button
            type="button"
            onClick={() => scrollRail(-1)}
            aria-label="Previous dress on rail"
            className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 items-center justify-center rounded-full bg-white/90 border border-sasta-border text-sasta-heading shadow-md hover:bg-sasta-gold transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail(1)}
            aria-label="Next dress on rail"
            className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 items-center justify-center rounded-full bg-white/90 border border-sasta-border text-sasta-heading shadow-md hover:bg-sasta-gold transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Hanging Rack Track */}
          <div
            ref={trackRef}
            className="flex items-start justify-start lg:justify-center gap-2 sm:gap-3.5 overflow-x-auto px-6 sm:px-12 pb-6 pt-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {railProducts.map((product, index) => {
              const isActive = index === activeIndex;
              const imgSrc = product.primaryImage || product.images?.[0];
              const tag = getHangTag(product);

              return (
                <div
                  key={product.id}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                  className={`relative shrink-0 flex flex-col items-center cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'w-56 sm:w-64 md:w-72 z-20'
                      : 'w-24 sm:w-28 md:w-32 opacity-85 hover:opacity-100 z-10'
                  }`}
                >
                  {/* Wooden Hanger attached to the rail */}
                  <WoodenHanger isActive={isActive} />

                  {/* Garment Frame hanging from the hanger */}
                  <Link
                    to={`/product/${product.handle}`}
                    tabIndex={0}
                    onFocus={() => setActiveIndex(index)}
                    aria-label={`${product.title} - £${Number(product.price).toFixed(2)}`}
                    className={`relative block w-full overflow-hidden bg-white shadow-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] -mt-1.5 border ${
                      isActive
                        ? 'aspect-[3/4] border-sasta-gold shadow-xl scale-100'
                        : 'aspect-[3/4] border-neutral-200/80 scale-y-[0.94] origin-top brightness-95'
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={product.title}
                      loading="lazy"
                      className={`w-full h-full object-cover object-top transition-transform duration-700 ${
                        isActive ? 'scale-100' : 'scale-105'
                      }`}
                    />

                    {/* Physical Hang-Tag Badge */}
                    {tag && (
                      <span
                        className={`absolute top-2.5 left-2.5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shadow-xs transition-opacity duration-300 ${
                          tag.dark
                            ? 'bg-[#141923] text-white'
                            : 'bg-white text-[#141923] border border-neutral-300'
                        } ${isActive ? 'opacity-100' : 'opacity-90'}`}
                      >
                        {tag.text}
                      </span>
                    )}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dynamic Active Product Title, Price & CTA (updates live on hover/focus) */}
        {activeProduct && (
          <div className="mt-4 sm:mt-6 px-4 text-center max-w-xl mx-auto">
            <h3 className="font-serif text-lg sm:text-2xl font-bold text-sasta-heading transition-all duration-300 line-clamp-1">
              {activeProduct.title}
            </h3>

            <div className="mt-1.5 flex items-center justify-center gap-2.5 text-sm sm:text-base font-bold text-sasta-navy">
              <span>£{Number(activeProduct.price).toFixed(2)}</span>
              {activeProduct.compareAtPrice && Number(activeProduct.compareAtPrice) > Number(activeProduct.price) && (
                <span className="text-xs sm:text-sm font-medium text-neutral-400 line-through">
                  £{Number(activeProduct.compareAtPrice).toFixed(2)}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs sm:text-sm text-sasta-body">
              Crafted in breathable fabrics. Tailored for effortless elegance.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/product/${activeProduct.handle}`}
                className="inline-flex items-center gap-2 rounded-full border border-sasta-heading/30 bg-white px-7 py-2.5 text-xs font-semibold uppercase tracking-wider text-sasta-heading shadow-2xs hover:bg-sasta-heading hover:text-white transition-colors"
              >
                <span>Shop This Dress</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 rounded-full border border-transparent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-sasta-heading/80 hover:text-sasta-gold-dark transition-colors"
              >
                <span>Shop the Collection</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';

const BOUTIQUE_ITEMS = [
  {
    image: '/Gemini_Generated_Image%20(6).png',
    matchAll: ['sb54']
  },
  {
    image: '/rail/lehenga-black.jpg',
    matchAll: ['black net lehenga']
  },
  {
    image: '/rail/hijab-red.jpg',
    matchAll: ['red jersey hijab']
  },
  {
    image: '/Gemini_Generated_Image%20(5).png',
    matchAll: ['sb50']
  },
  {
    image: '/Gemini_Generated_Image%20(4).png',
    matchAll: ['sb55']
  },
  {
    image: '/rail/lehenga-green.jpg',
    matchAll: ['bottle green', 'lehenga']
  },
  {
    image: '/Gemini_Generated_Image%20(3).png',
    matchAll: ['sb52']
  },
  {
    image: '/rail/hijab-blush.jpg',
    matchAll: ['blush pink', 'cotton silk hijab']
  },
  {
    image: '/Gemini_Generated_Image%20(2).png',
    matchAll: ['gold', 'palazzo']
  },
  {
    image: '/Gemini_Generated_Image%20(7).png',
    matchAll: ['black', 'palazzo']
  },
  {
    image: '/Gemini_Generated_Image%20(1).png',
    matchAll: ['black', 'sharara']
  },
  {
    image: '/Gemini_Generated_Image.png',
    matchAll: ['pink', 'sharara']
  }
];

function WoodenHanger({ isActive }) {
  return (
    <div
      className={`relative z-10 flex flex-col items-center transition-transform duration-500 ease-out ${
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
  const { products, loading } = useProducts({ limit: 250 });
  const { addToCart } = useCart();

  const railProducts = useMemo(() => {
    const list = Array.isArray(products) ? products : [];
    const available = list.filter(
      (item) =>
        item &&
        item.handle !== 'payment-test-item-001' &&
        item.available !== false &&
        Number(item.stock ?? 1) > 0 &&
        Number(item.price) > 0
    );

    const usedIds = new Set();
    const matched = [];
    for (const entry of BOUTIQUE_ITEMS) {
      const found = available.find((item) => {
        if (usedIds.has(item.id)) return false;
        const haystack = `${item.handle || ''} ${item.title || ''}`.toLowerCase();
        return entry.matchAll.every((kw) => haystack.includes(kw));
      });
      if (found) {
        usedIds.add(found.id);
        matched.push({ ...found, railImage: entry.image });
      }
    }
    return matched;
  }, [products]);

  const [activeIndex, setActiveIndex] = useState(4);
  const [addedProductId, setAddedProductId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  useEffect(() => {
    if (railProducts.length > 0 && activeIndex >= railProducts.length) {
      setActiveIndex(Math.min(4, railProducts.length - 1));
    }
  }, [railProducts.length, activeIndex]);

  useEffect(() => {
    const track = trackRef.current;
    if (railProducts.length === 0 || !track) return;
    const activeItem = track.querySelector('[data-rail-item="active"]');
    if (!activeItem) return;
    const itemRect = activeItem.getBoundingClientRect();
    const trackRect = track.getBoundingClientRect();
    const scrollLeft = track.scrollLeft + itemRect.left - trackRect.left - (track.clientWidth - activeItem.clientWidth) / 2;
    track.scrollTo({ left: scrollLeft, behavior: 'smooth' });
  }, [railProducts.length, activeIndex]);

  if (!loading && railProducts.length === 0) {
    return null;
  }

  const activeProduct = railProducts[activeIndex] || railProducts[0];

  const handleMouseDown = (e) => {
    const el = trackRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!dragState.current.active || !trackRef.current) return;
    const x = e.pageX - trackRef.current.offsetLeft;
    const walk = x - dragState.current.startX;
    if (Math.abs(walk) > 6) {
      dragState.current.moved = true;
    }
    trackRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDragging = () => {
    dragState.current.active = false;
    setIsDragging(false);
  };

  const handleAddToCart = (product, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!product || product.available === false) return;
    addToCart(product, product.sizes?.[0] || null, product.colors?.[0] || null);
    setAddedProductId(product.id);
    window.setTimeout(() => {
      setAddedProductId((current) => (current === product.id ? null : current));
    }, 1500);
  };

  return (
    <section className="bg-[#f6f4f0] border-y border-sasta-border/60 overflow-hidden select-none">
      <div className="w-full">
        {/* Eyebrow Header matching the reel structure */}
        <div className="text-center px-4 pt-10 sm:pt-12 pb-12 sm:pb-16">
          <div className="inline-flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.3em] text-sasta-heading/80">
            <span>New Collection</span>
            <span className="h-3 w-px bg-sasta-heading/35" aria-hidden="true" />
            <span>Everyday Luxury</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-sasta-heading mt-3">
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

          {/* Hanging Rack Track (drag with cursor or swipe with finger) */}
          <div
            ref={trackRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
            className={`flex items-start justify-start lg:justify-center gap-0 overflow-x-auto px-8 sm:px-14 pb-10 pt-0 touch-pan-x [perspective:1100px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {loading ? Array.from({ length: 4 }, (_, index) => (
              <div key={`rail-skeleton-${index}`} className="relative mx-4 w-48 sm:w-56 shrink-0">
                <div className="mx-auto h-4 w-20 animate-pulse rounded-t-full bg-neutral-300" />
                <div className="mx-auto h-5 w-36 animate-pulse rounded bg-neutral-300" />
                <div className="mt-3 h-64 sm:h-72 w-full animate-pulse rounded bg-neutral-200" />
              </div>
            )) : railProducts.map((product, index) => {
              const isActive = index === activeIndex;
              const imgSrc = product.railImage || product.primaryImage || product.images?.[0];
              const tag = getHangTag(product);
              const isAdded = addedProductId === product.id;
              const tiltAngle = isActive ? '0deg' : '62deg';

              return (
                <div
                  key={product.id}
                  data-rail-item={isActive ? 'active' : undefined}
                  onMouseEnter={() => {
                    if (!dragState.current.active) setActiveIndex(index);
                  }}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                  style={{
                    transform: `rotateY(${tiltAngle}) scale(${isActive ? 1 : 0.94})`,
                    transformStyle: 'preserve-3d'
                  }}
                  className={`relative shrink-0 flex flex-col items-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'w-56 sm:w-64 md:w-72 z-30 mx-4 sm:mx-6'
                      : 'w-14 sm:w-16 md:w-20 opacity-90 hover:opacity-100 z-10 -mx-1 sm:-mx-0.5'
                  }`}
                >
                  {/* Wooden Hanger attached to the rail */}
                  <WoodenHanger isActive={isActive} />

                  {/* Frameless Hanging Dress (tucked onto wooden hanger) */}
                  <div
                    className={`relative z-20 block w-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? '-mt-16 sm:-mt-20 h-72 sm:h-80 md:h-[22rem] drop-shadow-[0_18px_24px_rgba(0,0,0,0.18)]'
                        : '-mt-14 sm:-mt-16 h-64 sm:h-72 md:h-[19rem] drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)] brightness-95'
                    }`}
                  >
                    <Link
                      to={`/product/${product.handle}`}
                      draggable={false}
                      tabIndex={0}
                      onFocus={() => setActiveIndex(index)}
                      onClick={(e) => {
                        if (dragState.current.moved) {
                          e.preventDefault();
                          dragState.current.moved = false;
                        }
                      }}
                      aria-label={`${product.title} - £${Number(product.price).toFixed(2)}`}
                      className="absolute inset-0 block"
                    >
                      <div className="w-full h-full overflow-visible rounded-none flex items-start justify-center">
                        <img
                          src={imgSrc}
                          alt={product.title}
                          loading="lazy"
                          draggable={false}
                          className={`h-full w-auto max-w-none object-contain object-top mix-blend-multiply transition-transform duration-700 ${
                            isActive ? 'scale-105' : 'scale-100'
                          }`}
                        />
                      </div>

                      {/* Physical Hang-Tag Badge (visible on active dress to keep packed rack clean) */}
                      {tag && isActive && (
                        <span
                          className={`absolute top-12 right-2 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shadow-xs transition-opacity duration-300 whitespace-nowrap ${
                            tag.dark
                              ? 'bg-[#141923] text-white'
                              : 'bg-white text-[#141923] border border-neutral-300'
                          }`}
                        >
                          {tag.text}
                        </span>
                      )}
                    </Link>

                    {/* Quick Add to Cart on active hanging dress */}
                    {isActive && (
                      <div className="absolute inset-x-3 bottom-0 z-20 translate-y-1/2">
                        <button
                          type="button"
                          onClick={(e) => handleAddToCart(product, e)}
                          disabled={product.available === false}
                          className="w-full inline-flex items-center justify-center gap-1.5 bg-[#f1d77e]/95 hover:bg-sasta-gold text-sasta-heading text-[11px] font-bold uppercase tracking-wider py-3 shadow-md transition-colors disabled:opacity-60"
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added to Cart</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>{product.available === false ? 'Out of Stock' : 'Add to Cart'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Product details stay available to assistive technology; the rail itself follows the editorial reference. */}
        {activeProduct && (
          <div className="sr-only">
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
              <button
                type="button"
                onClick={(e) => handleAddToCart(activeProduct, e)}
                disabled={activeProduct.available === false}
                className="inline-flex items-center gap-2 rounded-full bg-sasta-gold hover:bg-sasta-gold-hover px-7 py-2.5 text-xs font-bold uppercase tracking-wider text-sasta-heading shadow-sm transition-colors disabled:opacity-60"
              >
                {addedProductId === activeProduct.id ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{activeProduct.available === false ? 'Out of Stock' : 'Add to Cart'}</span>
                  </>
                )}
              </button>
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

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShoppingBag, X } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';

const boutiqueImages = [
  '/Gemini_Generated_Image%20(6).png',
  '/Gemini_Generated_Image%20(5).png',
  '/Gemini_Generated_Image%20(4).png',
  '/Gemini_Generated_Image%20(3).png',
  '/Gemini_Generated_Image%20(2).png',
  '/Gemini_Generated_Image%20(7).png',
  '/Gemini_Generated_Image%20(1).png',
  '/Gemini_Generated_Image.png'
];

function WoodenHanger({ large = false }) {
  return (
    <svg
      viewBox="0 0 180 48"
      aria-hidden="true"
      className={`relative z-10 -mb-1 drop-shadow-sm ${large ? 'h-11 w-40 sm:w-48' : 'h-7 w-24 sm:w-28'}`}
      fill="none"
    >
      <path d="M90 8V3c0-3 5-3 5 0v5" stroke="#777" strokeWidth="2" strokeLinecap="round" />
      <path d="M90 8L16 34c-6 2-5 9 2 9h144c7 0 8-7 2-9L90 8Z" fill="#b98558" stroke="#754a2d" strokeWidth="2" />
      <path d="M34 38h112" stroke="#754a2d" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function getHangTag(product) {
  const stock = Number(product?.stock ?? 0);
  const discount = Number(product?.discountPercent ?? 0);
  if (stock > 0 && stock <= 5) return `ONLY ${stock} LEFT`;
  if (discount > 0) return `-${discount}%`;
  if (product?.isNewArrival) return 'NEW';
  return null;
}

export default function ClothingRailSection() {
  const { products, loading } = useProducts({ limit: 16 });
  const { addToCart } = useCart();
  const [activeIndex, setActiveIndex] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [addedProductId, setAddedProductId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const railProducts = useMemo(() => {
    const list = Array.isArray(products) ? products : [];
    return list
      .filter((item) => item && item.handle !== 'payment-test-item-001' && Number(item.price) > 0 && (item.primaryImage || item.images?.[0]))
      .slice(0, 12);
  }, [products]);

  useEffect(() => {
    if (railProducts.length > 0 && activeIndex >= railProducts.length) setActiveIndex(0);
  }, [railProducts.length, activeIndex]);

  useEffect(() => {
    if (!quickViewProduct) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setQuickViewProduct(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [quickViewProduct]);

  if (!loading && railProducts.length === 0) return null;

  const activeProduct = railProducts[activeIndex] || railProducts[0];
  const activeImage = activeProduct
    ? boutiqueImages[activeIndex] || activeProduct.primaryImage || activeProduct.images?.[0]
    : null;
  const otherProducts = railProducts.filter((_, index) => index !== activeIndex);

  const handleAddToCart = (product, event) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (!product || product.available === false) return;
    addToCart(product, product.sizes?.[0] || null, product.colors?.[0] || null);
    setAddedProductId(product.id);
    window.setTimeout(() => setAddedProductId((current) => (current === product.id ? null : current)), 1500);
  };

  const openProduct = (product, index) => {
    setActiveIndex(index);
    setQuickViewProduct(product);
  };

  const handleMouseDown = (event) => {
    if (!trackRef.current) return;
    dragState.current = {
      active: true,
      startX: event.pageX - trackRef.current.offsetLeft,
      scrollLeft: trackRef.current.scrollLeft,
      moved: false
    };
    setIsDragging(true);
  };

  const handleMouseMove = (event) => {
    if (!dragState.current.active || !trackRef.current) return;
    const x = event.pageX - trackRef.current.offsetLeft;
    const distance = x - dragState.current.startX;
    if (Math.abs(distance) > 6) dragState.current.moved = true;
    trackRef.current.scrollLeft = dragState.current.scrollLeft - distance;
  };

  const stopDragging = () => {
    dragState.current.active = false;
    setIsDragging(false);
  };

  const handleLookClick = (product, index) => {
    if (dragState.current.moved) {
      dragState.current.moved = false;
      return;
    }
    openProduct(product, index);
  };

  return (
    <section className="overflow-hidden border-y border-sasta-border/60 bg-[#f6f4f0] py-14 sm:py-20">
      <div className="w-full">
        <div className="mb-10 px-4 text-center sm:mb-12">
          <div className="inline-flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-sasta-heading/80 sm:text-xs">
            <span>New Collection</span>
            <span className="h-3 w-px bg-sasta-heading/35" aria-hidden="true" />
            <span>Everyday Luxury</span>
          </div>
          <h2 className="mt-2 font-serif text-2xl font-bold text-sasta-heading sm:text-3xl md:text-4xl">
            On The Boutique Rail
          </h2>
        </div>

        <div className="relative mx-auto max-w-[1600px] px-4 sm:px-8">
          <div className="pointer-events-none absolute left-0 right-0 top-[20px] z-0 h-[5px] bg-gradient-to-b from-neutral-300 via-neutral-500 to-neutral-300 shadow-[0_2px_6px_rgba(0,0,0,0.18)]" />

          <div className="relative grid min-h-[410px] grid-cols-1 items-start gap-2 sm:min-h-[500px] lg:grid-cols-[minmax(250px,0.85fr)_minmax(0,2fr)] lg:gap-5">
            {activeProduct && (
              <div className="relative z-10 flex min-h-[390px] flex-col items-center lg:min-h-[500px]">
                <WoodenHanger large />
                <button
                  type="button"
                  onClick={() => setQuickViewProduct(activeProduct)}
                  aria-label={`View ${activeProduct.title}`}
                  className="group relative -mt-1 flex h-[345px] w-full max-w-[360px] items-center justify-center sm:h-[440px] lg:h-[450px]"
                >
                  <img
                    src={activeImage}
                    alt={activeProduct.title}
                    draggable={false}
                    className="h-full w-full object-contain object-top drop-shadow-[0_18px_22px_rgba(0,0,0,0.18)] transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-sasta-gold px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-sasta-heading shadow-md sm:text-xs">
                    Click to view
                  </span>
                </button>
                <p className="mt-2 max-w-full truncate px-3 font-serif text-base font-bold text-sasta-heading sm:text-lg">
                  {activeProduct.title}
                </p>
              </div>
            )}

            <div className="relative min-w-0 pt-0 lg:pt-2">
              <div
                ref={trackRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={stopDragging}
                onMouseLeave={stopDragging}
                className={`flex items-start gap-1 overflow-x-auto px-2 pb-5 pt-0 touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3 sm:px-4 lg:gap-2 lg:px-0 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
              >
                {otherProducts.map((product) => {
                  const index = railProducts.indexOf(product);
                  const image = boutiqueImages[index] || product.primaryImage || product.images?.[0];
                  const tag = getHangTag(product);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleLookClick(product, index)}
                      aria-label={`View ${product.title}`}
                      className="group relative flex w-[100px] shrink-0 flex-col items-center pt-0 transition-transform duration-300 hover:-translate-y-1 sm:w-[120px] lg:w-[112px] xl:w-[126px]"
                    >
                      <WoodenHanger />
                      {tag && (
                        <span className="absolute left-0 top-[48px] z-20 bg-[#141923] px-2 py-1 text-[9px] font-bold text-white shadow-sm">
                          {tag}
                        </span>
                      )}
                      <span className="-mt-1 flex h-[250px] w-full items-start justify-center sm:h-[320px] lg:h-[340px]">
                        <img
                          src={image}
                          alt={product.title}
                          loading="lazy"
                          draggable={false}
                          className="h-full w-full object-contain object-top drop-shadow-[0_10px_12px_rgba(0,0,0,0.12)] transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-center text-[10px] uppercase tracking-[0.2em] text-sasta-body/70 lg:text-left">
                Tap an outfit to bring it forward
              </p>
            </div>
          </div>
        </div>
      </div>

      {quickViewProduct && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Quick view: ${quickViewProduct.title}`}
            className="relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-[#fbfaf8] shadow-2xl sm:grid-cols-2"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close product preview"
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-sasta-heading shadow-md transition-colors hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex min-h-[300px] items-center justify-center bg-[#f3f0eb] p-5 sm:min-h-[480px]">
              <img
                src={boutiqueImages[railProducts.indexOf(quickViewProduct)] || quickViewProduct.primaryImage || quickViewProduct.images?.[0]}
                alt={quickViewProduct.title}
                className="h-full max-h-[68vh] w-full object-contain drop-shadow-xl"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-9">
              <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-sasta-gold-dark">Boutique Collection</span>
              <h3 className="mt-2 font-serif text-2xl font-bold text-sasta-heading sm:text-3xl">{quickViewProduct.title}</h3>
              <div className="mt-3 flex items-center gap-3 font-bold text-sasta-navy">
                <span>£{Number(quickViewProduct.price).toFixed(2)}</span>
                {quickViewProduct.compareAtPrice && Number(quickViewProduct.compareAtPrice) > Number(quickViewProduct.price) && (
                  <span className="text-sm font-medium text-neutral-400 line-through">£{Number(quickViewProduct.compareAtPrice).toFixed(2)}</span>
                )}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-sasta-body">Crafted for effortless elegance. Explore this look and find your perfect fit.</p>
              <button
                type="button"
                onClick={(event) => handleAddToCart(quickViewProduct, event)}
                disabled={quickViewProduct.available === false}
                className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 bg-sasta-gold px-6 text-xs font-bold uppercase tracking-wider text-sasta-heading transition-colors hover:bg-sasta-gold-hover disabled:opacity-60"
              >
                {addedProductId === quickViewProduct.id ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                {addedProductId === quickViewProduct.id ? 'Added to Cart' : quickViewProduct.available === false ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <Link
                to={`/product/${quickViewProduct.handle}`}
                onClick={() => setQuickViewProduct(null)}
                className="mt-3 inline-flex min-h-12 items-center justify-center gap-2 border border-sasta-heading/25 bg-white px-6 text-xs font-semibold uppercase tracking-wider text-sasta-heading transition-colors hover:bg-sasta-heading hover:text-white"
              >
                View Product <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

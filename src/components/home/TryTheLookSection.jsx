import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShoppingBag, Sparkles, X, ArrowUpRight } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';
import ProgressButton from '../common/ProgressButton';

function buildClothingPiecesForProduct(product) {
  const title = product?.title || 'Designer Ensemble';
  const category = String(product?.category || product?.subcategory || '').toLowerCase();
  const titleLower = title.toLowerCase();

  if (category.includes('lehenga') || titleLower.includes('lehenga')) {
    return [
      { label: `${title} — Embroidered Choli`, meta: 'Tailored Blouse • Intricate Work', tag: 'Topwear' },
      { label: 'Flared Designer Lehenga Skirt', meta: 'Full Can-Can Fall • Statement Hem', tag: 'Bottomwear' },
      { label: 'Sheer Embellished Dupatta', meta: 'Scalloped Border Drape', tag: 'Dupatta' }
    ];
  }
  if (category.includes('sharara') || titleLower.includes('sharara')) {
    return [
      { label: `${title} — Peplum / Kurti`, meta: 'Embroidered Yoke • Festive Cut', tag: 'Topwear' },
      { label: 'Flared Tiered Sharara', meta: 'Flowing Silhouette • Comfort Waist', tag: 'Bottomwear' },
      { label: 'Matching Designer Dupatta', meta: 'Finished Zari Edging', tag: 'Dupatta' }
    ];
  }
  if (titleLower.includes('palazzo') || titleLower.includes('co-ord') || titleLower.includes('co-oord')) {
    return [
      { label: `${title} — Embroidered Top`, meta: 'Tailored Peplum / Kurta Fit', tag: 'Topwear' },
      { label: 'Flared Designer Palazzo', meta: 'Wide-Leg Drape • Comfort Waist', tag: 'Bottomwear' }
    ];
  }
  return [
    { label: `${title} — Embroidered Kurta`, meta: 'Ready-to-Wear • Fine Finish', tag: 'Topwear' },
    { label: 'Coordinated Trouser / Salwar', meta: 'Comfort Fit • Breathable Fabric', tag: 'Bottomwear' },
    { label: 'Matching Designer Dupatta', meta: 'Full-Length Elegant Drape', tag: 'Dupatta' }
  ];
}

function getPieceCropStyle(tag) {
  if (tag === 'Topwear') {
    return {
      objectPosition: '50% 26%',
      transformOrigin: '50% 28%',
      transform: 'scale(2.5)'
    };
  }
  if (tag === 'Bottomwear') {
    return {
      objectPosition: '50% 82%',
      transformOrigin: '50% 84%',
      transform: 'scale(2.85)'
    };
  }
  if (tag === 'Dupatta') {
    return {
      objectPosition: '18% 55%',
      transformOrigin: '18% 56%',
      transform: 'scale(2.75)'
    };
  }
  return undefined;
}

const CUTOUT_HANDLES = new Set([
  'golden-beige-embriodered-peplum-flared-palazzo-set-1797412601140',
  'mauve-embroidered-peplum-flared-palazzo-set-1797412479308',
  'olive-green-embroidered-peplum-flared-palazzo-set-1797412377885',
  'yellow-embroidered-peplum-flared-sharara-set-1797412192670',
  'mauve-embroidered-peplum-flared-sharara-set-1797412115409',
  'ivory-gold-embroidered-peplum-flared-sharara-set-1797412017212'
]);

export default function TryTheLookSection() {
  const { products: catalogProducts, loading } = useProducts({ limit: 250 });
  const { addToCart, openCart } = useCart();

  // Show ONLY real dresses from the live website catalog that have clean transparent cutouts
  const looks = useMemo(() => {
    const cutoutLooks = catalogProducts
      .filter((p) => p && p.available !== false && CUTOUT_HANDLES.has(p.handle))
      .map((p) => ({
        id: `catalog-${p.id}`,
        title: p.title,
        subtitle: p.category || p.subcategory || 'Curated Ethnic Ensemble',
        image: `/looks/cutouts/${p.handle}.png`,
        gallery: [`/looks/cutouts/${p.handle}.png`],
        price: Number(p.price || 0),
        handle: p.handle,
        product: p,
        pieces: buildClothingPiecesForProduct(p)
      }));

    if (cutoutLooks.length > 0) return cutoutLooks;

    return catalogProducts
      .filter((p) => {
        if (!p || p.available === false || !p.primaryImage) return false;
        if (Number(p.price || 0) < 10) return false;
        const cat = String(p.category || p.subcategory || '').toLowerCase();
        const title = String(p.title || '').toLowerCase();
        if (cat.includes('hijab') || cat.includes('scarf') || cat.includes('shifon') || cat.includes('double stitched') || title.includes('hijab')) {
          return false;
        }
        return true;
      })
      .slice(0, 6)
      .map((p) => ({
        id: `catalog-${p.id}`,
        title: p.title,
        subtitle: p.category || p.subcategory || 'Curated Ethnic Ensemble',
        image: p.primaryImage,
        gallery: Array.isArray(p.images) ? p.images : [p.primaryImage],
        price: Number(p.price || 0),
        handle: p.handle,
        product: p,
        pieces: buildClothingPiecesForProduct(p)
      }));
  }, [catalogProducts]);

  const [centerIndex, setCenterIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const safeCenter = looks.length ? Math.max(0, Math.min(looks.length - 1, centerIndex)) : 0;
  const activeLook = looks[safeCenter] || null;

  const handleSelectLook = (idx) => {
    setCenterIndex(idx);
    setDrawerOpen(true);
  };

  const handlePrev = () => {
    if (!looks.length) return;
    setCenterIndex((prev) => (prev - 1 + looks.length) % looks.length);
  };

  const handleNext = () => {
    if (!looks.length) return;
    setCenterIndex((prev) => (prev + 1) % looks.length);
  };

  const handleAddFullLook = () => {
    if (!activeLook?.product) return;
    const defaultSize = activeLook.product.sizes?.[0] || 'M';
    const defaultColor = activeLook.product.color || activeLook.product.colors?.[0] || null;
    addToCart(activeLook.product, defaultSize, defaultColor, 1);
    window.setTimeout(() => openCart(), 420);
  };

  if (!loading && !looks.length) return null;
  if (loading && !looks.length) {
    return (
      <section
        aria-label="Try the Look"
        className="relative overflow-hidden bg-gradient-to-b from-[#faf8f4] via-[#f4efe6] to-[#ebe4d7] py-16 px-4 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-[1600px] space-y-6">
          <div className="space-y-2">
            <div className="h-3 w-44 animate-pulse rounded bg-[#e2d6c2]" />
            <div className="h-10 w-64 animate-pulse rounded bg-[#e2d6c2]" />
          </div>
          <div className="mx-auto flex h-[380px] items-center justify-center gap-6">
            <div className="h-[300px] w-[200px] animate-pulse rounded-2xl bg-[#e7dcc9]/70" />
            <div className="h-[360px] w-[240px] animate-pulse rounded-2xl bg-[#dfd2bc]" />
            <div className="h-[300px] w-[200px] animate-pulse rounded-2xl bg-[#e7dcc9]/70" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Try the Look"
      className="relative overflow-hidden bg-gradient-to-b from-[#faf8f4] via-[#f4efe6] to-[#ebe4d7] pt-12 sm:pt-16"
    >
      {/* Top-Left Editorial Header Block */}
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <div className="max-w-xl space-y-2">
          <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-sasta-muted">
            <span className="h-[1px] w-7 bg-sasta-gold-dark/70" />
            <span>Styled For Every Occasion</span>
          </div>
          <h2 className="font-sans text-3xl font-extrabold tracking-tight sm:text-5xl">
            <span className="text-[#1A1A1A]">Try the </span>
            <span className="text-[#B8862B]">Look.</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-[#5c5347]">
            {looks.length} live store looks, styled in complete outfits. Tap a look to explore the pieces.
          </p>
        </div>
      </div>

      {/* Interactive Stage + Right-Hand Clothes-Only Drawer */}
      <div className="relative mx-auto mt-6 max-w-[1600px] px-4 pb-10 sm:mt-8 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-8 transition-all duration-500">
          {/* Left / Full-Width Coverflow Model Stage */}
          <div
            className={`relative flex-1 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              drawerOpen ? 'lg:w-[68%]' : 'w-full'
            }`}
          >
            {/* Navigation Controls */}
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous look"
              className="absolute left-1 sm:left-3 top-1/2 z-30 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full border border-[#d6c7ab] bg-white/90 text-[#1F1F1F] shadow-md backdrop-blur-sm transition-transform hover:scale-105 hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next look"
              className="absolute right-1 sm:right-3 top-1/2 z-30 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full border border-[#d6c7ab] bg-white/90 text-[#1F1F1F] shadow-md backdrop-blur-sm transition-transform hover:scale-105 hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* 3D No-Background Coverflow Stage */}
            <div
              style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
              className="relative mx-auto flex h-[380px] sm:h-[460px] lg:h-[500px] items-end justify-center overflow-hidden"
            >
              {/* Subtle studio floor shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 bottom-6 h-7 rounded-full bg-black/10 blur-xl"
              />

              {looks.map((look, idx) => {
                let offset = idx - safeCenter;
                if (offset > looks.length / 2) offset -= looks.length;
                if (offset < -looks.length / 2) offset += looks.length;

                const absOffset = Math.abs(offset);
                if (absOffset > 2) return null;

                const isCenter = offset === 0;
                const translateX = offset * (drawerOpen ? 160 : 210);
                const translateY = absOffset * 4;
                const translateZ = isCenter ? 40 : -absOffset * 90;
                const rotateY = isCenter ? 0 : -offset * 6;
                const scale = isCenter ? 0.94 : absOffset === 1 ? 0.78 : 0.65;
                const zIndex = 20 - absOffset * 5;
                const opacity = isCenter ? 1 : absOffset === 1 ? 0.94 : 0.78;
                const blurClass = isCenter ? 'blur-0' : absOffset === 1 ? 'blur-0' : 'blur-[0.5px]';

                return (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => handleSelectLook(idx)}
                    aria-pressed={drawerOpen && isCenter}
                    aria-label={`Inspect ${look.title}`}
                    style={{
                      transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                      zIndex,
                      opacity
                    }}
                    className={`group absolute bottom-10 flex flex-col items-center bg-transparent focus:outline-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${blurClass}`}
                  >
                    <div className="relative h-[300px] w-[185px] sm:h-[380px] sm:w-[230px] lg:h-[420px] lg:w-[255px] bg-transparent">
                      <img
                        src={look.image}
                        alt={look.title}
                        loading="lazy"
                        className={`h-full w-full object-contain object-bottom transition-transform duration-500 group-hover:scale-[1.03] ${
                          isCenter
                            ? 'drop-shadow-[0_18px_24px_rgba(35,23,4,0.2)]'
                            : 'drop-shadow-[0_12px_16px_rgba(35,23,4,0.14)]'
                        }`}
                      />
                      {/* Contact floor shadow under model feet */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-black/20 blur-md transition-all ${
                          isCenter ? 'h-3 w-32' : 'h-2.5 w-20'
                        }`}
                      />
                      {isCenter && (
                        <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#f5dfa0]/60 bg-[#1f1a14]/85 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFF8DC] backdrop-blur-sm">
                          {drawerOpen ? 'Viewing Pieces' : 'Tap to View Outfit'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Look Indicator Dots */}
            <div className="mt-2 flex items-center justify-center gap-1.5">
              {looks.map((look, idx) => (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => handleSelectLook(idx)}
                  aria-label={`Select ${look.title}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === safeCenter ? 'w-6 bg-[#B8862B]' : 'w-2 bg-[#cbbba0] hover:bg-[#9b8460]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Right-Hand "Shop the Look" Drawer (Clothes ONLY — no footwear or jewelry) */}
          {drawerOpen && activeLook && (
            <aside
              aria-label="Outfit Piece Breakdown"
              className="w-full lg:w-[360px] xl:w-[390px] shrink-0 rounded-2xl border border-[#d9cab0] bg-white/95 p-5 shadow-[0_24px_60px_rgba(40,30,15,0.14)] backdrop-blur-md animate-fade-in"
            >
              <div className="flex items-start justify-between gap-3 border-b border-sasta-border pb-3.5">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#B8862B]">
                    <Sparkles className="h-3 w-3" />
                    <span>{activeLook.pieces.length}-Piece Outfit Breakdown</span>
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-sasta-heading">
                    {activeLook.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close outfit breakdown"
                  className="rounded-full p-1.5 text-sasta-muted transition-colors hover:bg-sasta-yellow-cream hover:text-sasta-heading"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Clothes-Only Garment Rows (Distinct piece-focused crop per garment) */}
              <ul className="divide-y divide-sasta-border/70 py-1">
                {activeLook.pieces.map((piece, pieceIdx) => {
                  const pieceSrc = activeLook.gallery?.[pieceIdx] || activeLook.image;
                  const useFocalCrop = !activeLook.gallery?.[pieceIdx] || pieceSrc === activeLook.image;
                  return (
                    <li key={`${activeLook.id}-${pieceIdx}`} className="flex items-center gap-3 py-3">
                      <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-sasta-border bg-[#faf6ee]">
                        <img
                          src={pieceSrc}
                          alt={piece.label}
                          style={useFocalCrop ? getPieceCropStyle(piece.tag) : undefined}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded bg-[#f6ecd9] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#8d6b36]">
                          {piece.tag}
                        </span>
                        <p className="mt-1 truncate text-xs font-semibold text-sasta-heading">
                          {piece.label}
                        </p>
                        <p className="truncate text-[11px] text-sasta-muted">
                          {piece.meta}
                        </p>
                      </div>
                      {activeLook.handle && (
                        <Link
                          to={`/product/${activeLook.handle}`}
                          aria-label={`View ${piece.label}`}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-sasta-border text-sasta-heading transition-colors hover:border-[#B8862B] hover:bg-[#faf3e2]"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Sticky Footer Total & Add Full Look CTA */}
              <div className="mt-2 border-t border-sasta-border pt-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-sasta-muted">
                    Complete {activeLook.pieces.length}-Piece Set
                  </span>
                  <span className="text-base font-bold text-sasta-heading">
                    £{Number(activeLook.price || 0).toFixed(2)}
                  </span>
                </div>

                <ProgressButton
                  type="button"
                  magnetic
                  autoProgressDuration={380}
                  loadingLabel="Adding Look..."
                  successLabel="Added to Bag"
                  onClick={handleAddFullLook}
                  className="w-full rounded-full bg-[#1f1a14] hover:bg-[#332a20] py-3 px-5 text-xs font-bold uppercase tracking-wider text-[#FFF8DC] shadow-md transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Add Full Look to Bag</span>
                </ProgressButton>

                {activeLook.handle && (
                  <Link
                    to={`/product/${activeLook.handle}`}
                    className="block text-center text-[11px] font-semibold uppercase tracking-wider text-[#8d6b36] hover:underline"
                  >
                    View Full Product Details &rarr;
                  </Link>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Bottom Ambient Marquee Ticker */}
      <div className="border-t border-[#d8c8ad]/40 bg-[#4a1828] py-2.5 text-[#fcebb6] overflow-hidden">
        <div className="flex w-max animate-look-marquee items-center gap-8 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.24em]">
          <span>&#9670; Try the Look — Live Store Ensembles</span>
          <span>&#9670; Ready to Wear — Suits, Shararas &amp; Lehengas</span>
          <span>&#9670; Tap Any Model — Explore Topwear, Bottomwear &amp; Dupatta</span>
          <span>&#9670; Sasta Bazaar — Everyday Luxury</span>
          <span>&#9670; Try the Look — Live Store Ensembles</span>
          <span>&#9670; Ready to Wear — Suits, Shararas &amp; Lehengas</span>
          <span>&#9670; Tap Any Model — Explore Topwear, Bottomwear &amp; Dupatta</span>
          <span>&#9670; Sasta Bazaar — Everyday Luxury</span>
        </div>
      </div>
    </section>
  );
}

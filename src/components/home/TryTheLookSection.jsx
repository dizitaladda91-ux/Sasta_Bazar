import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShoppingBag, Sparkles, X, ArrowUpRight } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';
import ProgressButton from '../common/ProgressButton';

const FEATURED_LOOKS = [
  {
    id: 'look-pearl-grey',
    title: 'Silver Mist Paisley 3-Piece Suit',
    subtitle: 'Handcrafted Kashmiri Paisley Kurta, Striped Palazzo & Border Dupatta',
    image: '/looks/look-grey.jpg',
    fallbackPrice: 44.99,
    matchTerms: ['grey', 'paisley', 'rayon', 'suit'],
    pieces: [
      {
        label: 'Neck-Embroidered Paisley Kurta',
        meta: 'Soft Cotton-Silk Blend • Straight Cut',
        tag: 'Topwear',
        image: '/looks/pieces/grey-kurta.jpg'
      },
      {
        label: 'Woven Striped Straight Palazzo',
        meta: 'Comfort Elasticated Waist • Breathable',
        tag: 'Bottomwear',
        image: '/looks/pieces/grey-palazzo.jpg'
      },
      {
        label: 'Blush-Border Printed Dupatta',
        meta: 'Full-Length 2.25m Drape with Tassels',
        tag: 'Dupatta',
        image: '/looks/pieces/grey-dupatta.jpg'
      }
    ]
  },
  {
    id: 'look-rose-pink',
    title: 'Rosewood Paisley Festive Suit Set',
    subtitle: 'Vibrant Rose Pink Paisley Tunic, Geometric Trouser & Scallop Dupatta',
    image: '/looks/look-pink.jpg',
    fallbackPrice: 46.99,
    matchTerms: ['pink', 'hot pink', 'suit', 'paisley'],
    pieces: [
      {
        label: 'V-Neck Paisley Embroidered Kurta',
        meta: 'Artisanal Zari Neckline • 3/4 Sleeves',
        tag: 'Topwear',
        image: '/looks/pieces/pink-kurta.jpg'
      },
      {
        label: 'Striped Geometric Wide-Leg Trouser',
        meta: 'Tailored Fall • All-Day Comfort',
        tag: 'Bottomwear',
        image: '/looks/pieces/pink-palazzo.jpg'
      },
      {
        label: 'Teal-Trimmed Flowing Paisley Dupatta',
        meta: 'Lightweight Printed Silk-Cotton',
        tag: 'Dupatta',
        image: '/looks/pieces/pink-dupatta.jpg'
      }
    ]
  },
  {
    id: 'look-royal-plum',
    title: 'Royal Plum Heritage 3-Piece Suit',
    subtitle: 'Deep Plum Kashmiri Print Kurta, Matching Trouser & Statement Shawl Dupatta',
    image: '/looks/look-plum.jpg',
    fallbackPrice: 48.99,
    matchTerms: ['wine', 'plum', 'purple', 'suit'],
    pieces: [
      {
        label: 'All-Over Kashmiri Print Kurta',
        meta: 'Fine Zari Border V-Neck • Classic Fit',
        tag: 'Topwear'
      },
      {
        label: 'Coordinated Printed Cigarette Pant',
        meta: 'Tailored Ankle Length • Soft Lining',
        tag: 'Bottomwear'
      },
      {
        label: 'Ornate Paisley Border Dupatta',
        meta: 'Rich Drape • Festive & Evening Ready',
        tag: 'Dupatta'
      }
    ]
  },
  {
    id: 'look-emerald-sharara',
    title: 'Emerald Zari Festive Sharara Set',
    subtitle: 'Rich Emerald Embroidered Kurti, Flared Sharara & Gold Zari Dupatta',
    image: '/looks/look-emerald.jpg',
    fallbackPrice: 54.99,
    matchTerms: ['green', 'sharara', 'emerald'],
    pieces: [
      {
        label: 'Gold-Embroidered Emerald Kurti',
        meta: 'Festive Yoke Work • Tailored Fit',
        tag: 'Topwear'
      },
      {
        label: 'Flared Georgette Sharara',
        meta: 'Wide Flow Silhouette • Comfort Waist',
        tag: 'Bottomwear'
      },
      {
        label: 'Scalloped Zari Border Dupatta',
        meta: 'Lightweight Sheer Drape',
        tag: 'Dupatta'
      }
    ]
  },
  {
    id: 'look-royal-navy',
    title: 'Royal Navy Embroidered Straight Suit',
    subtitle: 'Midnight Navy Pakistani Kurta, Tailored Salwar & Organza Dupatta',
    image: '/looks/look-navy.jpg',
    fallbackPrice: 49.99,
    matchTerms: ['navy', 'blue', 'suit'],
    pieces: [
      {
        label: 'Zardozi Neckline Navy Kurta',
        meta: 'Straight Silhouette • Fine Threadwork',
        tag: 'Topwear'
      },
      {
        label: 'Matching Straight Cigarette Salwar',
        meta: 'Soft Cotton Lining • All-Day Ease',
        tag: 'Bottomwear'
      },
      {
        label: 'Embroidered Organza Dupatta',
        meta: 'Delicate Border Detailing',
        tag: 'Dupatta'
      }
    ]
  },
  {
    id: 'look-mustard-chanderi',
    title: 'Mustard Gotta Patti Chanderi Suit',
    subtitle: 'Sunlit Mustard Chanderi Kurta, Straight Pant & Flowing Tissue Dupatta',
    image: '/looks/look-mustard.jpg',
    fallbackPrice: 47.99,
    matchTerms: ['mustard', 'yellow', 'suit'],
    pieces: [
      {
        label: 'Gotta Patti Chanderi Silk Kurta',
        meta: 'Hand-Finished Neckline • Festive Sheen',
        tag: 'Topwear'
      },
      {
        label: 'Tapered Chanderi Trouser',
        meta: 'Breathable Lining • Tailored Hem',
        tag: 'Bottomwear'
      },
      {
        label: 'Zari-Woven Mustard Dupatta',
        meta: 'Soft Flowing 2.25m Drape',
        tag: 'Dupatta'
      }
    ]
  },
  {
    id: 'look-ivory-lehenga',
    title: 'Ivory & Gold Floral Bridal Lehenga',
    subtitle: 'Pearl Ivory Embroidered Choli, Flared Lehenga Skirt & Sheer Scallop Dupatta',
    image: '/looks/look-ivory.jpg',
    fallbackPrice: 89.99,
    matchTerms: ['ivory', 'white', 'lehenga'],
    pieces: [
      {
        label: 'Floral Zari Embroidered Choli',
        meta: 'Structured Fit • Intricate Detailing',
        tag: 'Topwear'
      },
      {
        label: 'Voluminous Panelled Lehenga Skirt',
        meta: 'Can-Can Layered Fall • Gold Hem',
        tag: 'Bottomwear'
      },
      {
        label: 'Gold-Scalloped Net Dupatta',
        meta: 'Sheer Bridal Drape',
        tag: 'Dupatta'
      }
    ]
  },
  {
    id: 'look-crimson-anarkali',
    title: 'Crimson Velvet-Touch Anarkali Set',
    subtitle: 'Deep Crimson Flared Anarkali, Churidar Trouser & Zari Border Dupatta',
    image: '/looks/look-crimson.jpg',
    fallbackPrice: 64.99,
    matchTerms: ['maroon', 'red', 'anarkali', 'dress'],
    pieces: [
      {
        label: 'Floor-Length Embroidered Anarkali',
        meta: 'Kalidar Flare • Gold Zari Yoke',
        tag: 'Topwear'
      },
      {
        label: 'Coordinated Stretch Churidar',
        meta: 'Comfortable Ankle Fit',
        tag: 'Bottomwear'
      },
      {
        label: 'Crimson Zari-Border Dupatta',
        meta: 'Rich Festive Drape',
        tag: 'Dupatta'
      }
    ]
  }
];

function buildClothingPiecesForProduct(product) {
  const category = String(product?.category || product?.subcategory || '').toLowerCase();
  if (category.includes('lehenga')) {
    return [
      { label: `${product.title} — Embroidered Blouse`, meta: 'Tailored Choli • Intricate Work', tag: 'Topwear' },
      { label: 'Flared Designer Lehenga Skirt', meta: 'Full Can-Can Fall • Statement Hem', tag: 'Bottomwear' },
      { label: 'Sheer Embellished Net Dupatta', meta: 'Scalloped Border Drape', tag: 'Dupatta' }
    ];
  }
  if (category.includes('sharara')) {
    return [
      { label: `${product.title} — Short Kurti`, meta: 'Embroidered Yoke • Festive Cut', tag: 'Topwear' },
      { label: 'Flared Tiered Sharara', meta: 'Flowing Silhouette • Comfort Waist', tag: 'Bottomwear' },
      { label: 'Matching Organza / Net Dupatta', meta: 'Finished Zari Edging', tag: 'Dupatta' }
    ];
  }
  return [
    { label: `${product.title} — Embroidered Kurta`, meta: 'Ready-to-Wear • Fine Finish', tag: 'Topwear' },
    { label: 'Coordinated Trouser / Salwar', meta: 'Comfort Fit • Breathable Fabric', tag: 'Bottomwear' },
    { label: 'Matching Designer Dupatta', meta: 'Full-Length Elegant Drape', tag: 'Dupatta' }
  ];
}

function getPieceCropClass(tag) {
  if (tag === 'Topwear') return 'scale-[2.35] object-[50%_28%]';
  if (tag === 'Bottomwear') return 'scale-[2.7] object-[50%_82%]';
  if (tag === 'Dupatta') return 'scale-[2.6] object-[22%_56%]';
  return 'object-center';
}

export default function TryTheLookSection() {
  const { products: catalogProducts } = useProducts({ limit: 80 });
  const { addToCart, openCart } = useCart();

  const looks = useMemo(() => {
    const matchedFeatured = FEATURED_LOOKS.map((look) => {
      const matched = catalogProducts.find((p) => {
        if (p?.available === false || Number(p?.price || 0) < 15) return false;
        const cat = String(p?.category || '').toLowerCase();
        if (cat.includes('hijab') || cat.includes('scarf')) return false;
        const hay = `${p.title || ''} ${p.category || ''} ${p.color || ''}`.toLowerCase();
        return look.matchTerms.some((term) => hay.includes(term));
      });
      return {
        ...look,
        product: matched || null,
        price: Number(matched?.price || look.fallbackPrice),
        handle: matched?.handle || null
      };
    });

    const extraCatalogLooks = catalogProducts
      .filter((p) => p?.available !== false && p?.primaryImage && !String(p.category || '').toLowerCase().includes('hijab'))
      .slice(0, 4)
      .map((p) => ({
        id: `catalog-${p.id}`,
        title: p.title,
        subtitle: p.category || p.subcategory || 'Curated Ethnic Ensemble',
        image: p.primaryImage,
        price: Number(p.price || 39.99),
        handle: p.handle,
        product: p,
        pieces: buildClothingPiecesForProduct(p)
      }));

    return [...matchedFeatured, ...extraCatalogLooks];
  }, [catalogProducts]);

  const [centerIndex, setCenterIndex] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const safeCenter = Math.max(0, Math.min(looks.length - 1, centerIndex));
  const activeLook = looks[safeCenter] || looks[0];

  const handleSelectLook = (idx) => {
    setCenterIndex(idx);
    setDrawerOpen(true);
  };

  const handlePrev = () => {
    setCenterIndex((prev) => (prev - 1 + looks.length) % looks.length);
  };

  const handleNext = () => {
    setCenterIndex((prev) => (prev + 1) % looks.length);
  };

  const handleAddFullLook = () => {
    if (!activeLook) return;
    if (activeLook.product) {
      const defaultSize = activeLook.product.sizes?.[0] || 'M';
      const defaultColor = activeLook.product.color || activeLook.product.colors?.[0] || null;
      addToCart(activeLook.product, defaultSize, defaultColor, 1);
      window.setTimeout(() => openCart(), 420);
      return;
    }

    // Fallback synthetic cart item for curated editorial look if catalog isn't loaded yet
    addToCart(
      {
        id: activeLook.id,
        handle: 'shop',
        title: activeLook.title,
        price: activeLook.price,
        primaryImage: activeLook.image,
        available: true
      },
      'M',
      null,
      1
    );
    window.setTimeout(() => openCart(), 420);
  };

  if (!looks.length) return null;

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
            {looks.length} curated ethnic looks, styled in 3-piece ensembles. Tap a look to explore the garments.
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

            {/* Coverflow Stage */}
            <div className="relative mx-auto flex h-[380px] sm:h-[470px] lg:h-[520px] items-end justify-center overflow-hidden">
              {/* Subtle studio floor shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 bottom-3 h-7 rounded-full bg-black/10 blur-xl"
              />

              {looks.map((look, idx) => {
                // Circular offset so models wrap cleanly on both sides
                let offset = idx - safeCenter;
                if (offset > looks.length / 2) offset -= looks.length;
                if (offset < -looks.length / 2) offset += looks.length;

                const absOffset = Math.abs(offset);
                if (absOffset > 2) return null;

                const isCenter = offset === 0;
                const translateX = offset * (drawerOpen ? 145 : 185);
                const scale = isCenter ? 1 : absOffset === 1 ? 0.84 : 0.7;
                const zIndex = 20 - absOffset * 5;
                const opacity = isCenter ? 1 : absOffset === 1 ? 0.82 : 0.48;
                const blurClass = isCenter ? 'blur-0' : absOffset === 1 ? 'blur-[0.6px]' : 'blur-[1.5px]';

                return (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => handleSelectLook(idx)}
                    aria-pressed={drawerOpen && isCenter}
                    aria-label={`Inspect ${look.title}`}
                    style={{
                      transform: `translateX(${translateX}px) scale(${scale})`,
                      zIndex,
                      opacity
                    }}
                    className={`group absolute bottom-4 flex flex-col items-center focus:outline-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${blurClass}`}
                  >
                    <div
                      className={`relative h-[320px] w-[215px] sm:h-[410px] sm:w-[275px] lg:h-[460px] lg:w-[305px] overflow-hidden rounded-2xl transition-shadow duration-300 ${
                        isCenter
                          ? 'ring-2 ring-[#B8862B]/60 shadow-[0_24px_48px_rgba(35,23,4,0.2)]'
                          : 'shadow-[0_14px_30px_rgba(35,23,4,0.12)] group-hover:opacity-95'
                      }`}
                    >
                      <img
                        src={look.image}
                        alt={look.title}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      {isCenter && (
                        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#f5dfa0]/60 bg-[#1f1a14]/80 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFF8DC] backdrop-blur-sm">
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
                    <span>3-Piece Outfit Breakdown</span>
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

              {/* Clothes-Only Garment Rows */}
              <ul className="divide-y divide-sasta-border/70 py-1">
                {activeLook.pieces.map((piece, pieceIdx) => (
                  <li key={`${activeLook.id}-${pieceIdx}`} className="flex items-center gap-3 py-3">
                    <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-sasta-border bg-[#faf6ee]">
                      <img
                        src={piece.image || activeLook.image}
                        alt={piece.label}
                        className={`h-full w-full object-cover ${piece.image ? 'object-center' : getPieceCropClass(piece.tag)}`}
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
                ))}
              </ul>

              {/* Sticky Footer Total & Add Full Look CTA */}
              <div className="mt-2 border-t border-sasta-border pt-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-sasta-muted">Complete 3-Piece Set</span>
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
      <div className="border-t border-[#d8c8ad]/40 bg-[#1f1a14] py-2.5 text-[#f6e4b4] overflow-hidden">
        <div className="flex w-max animate-look-marquee items-center gap-8 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.24em]">
          <span>&#9670; Try the Look — Styled 3-Piece Ensembles</span>
          <span>&#9670; Ready to Wear — Suits, Shararas &amp; Lehengas</span>
          <span>&#9670; Tap Any Model — Explore Kurta, Bottom &amp; Dupatta</span>
          <span>&#9670; Sasta Bazaar — Everyday Luxury</span>
          <span>&#9670; Try the Look — Styled 3-Piece Ensembles</span>
          <span>&#9670; Ready to Wear — Suits, Shararas &amp; Lehengas</span>
          <span>&#9670; Tap Any Model — Explore Kurta, Bottom &amp; Dupatta</span>
          <span>&#9670; Sasta Bazaar — Everyday Luxury</span>
        </div>
      </div>
    </section>
  );
}

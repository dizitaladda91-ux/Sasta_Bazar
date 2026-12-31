import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, LayoutGrid, SlidersHorizontal, Square, X } from 'lucide-react';
import ProductCard from '../components/common/ProductCard';
import ColorWheelFilter from '../components/common/ColorWheelFilter';
import { matchesProductFilters } from '../utils/productFilters.js';
import Pagination from '../components/common/Pagination';
import { useProducts } from '../hooks/useProducts';
import { useStorefrontContent } from '../hooks/useStorefrontContent';
import { useProductColors } from '../hooks/useProductColors';
import { ContentSkeleton, ProductGridSkeleton } from '../components/common/LoadingStates';
import { trackPageContentView } from '../utils/analytics';

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'];

function getProductSizes(product) {
  const fromField = Array.isArray(product?.sizes) ? product.sizes : [];
  const fromVariants = Array.isArray(product?.variants)
    ? product.variants.map((v) => v?.size).filter(Boolean)
    : [];
  return [...new Set([...fromField, ...fromVariants].map((s) => String(s).trim()).filter(Boolean))];
}

function isKidsProduct(product) {
  if (!product) return false;
  if (product.category === 'Kids Collection' || product.collectionSlug === 'kids-collection') return true;
  const text = `${product.title || ''} ${product.subcategory || ''} ${product.handle || ''}`;
  return /\b(kids?|girls?|k\d{3})\b/i.test(text);
}

const KIDS_STYLE_FILTERS = {
  suit: {
    label: 'Kids Suits',
    description: 'Comfortable and festive suit sets for kids.',
    keywords: ['suit']
  },
  salwar: {
    label: 'Kids Salwar',
    description: 'Comfortable salwar outfits tailored for kids.',
    keywords: ['salwar', 'patiala']
  },
  'salwar-suit': {
    label: 'Kids Salwar Suit',
    description: 'Comfortable salwar suit sets tailored for kids.',
    keywords: ['salwar', 'suit', 'patiala']
  },
  sharara: {
    label: 'Kids Sharara',
    description: 'Festive kids sharara sets crafted with soft cotton linings and delicate embroidery.',
    keywords: ['sharara']
  },
  gharara: {
    label: 'Kids Gharara',
    description: 'Festive gharara sets tailored for kids.',
    keywords: ['gharara']
  },
  dresses: {
    label: 'Kids Dresses',
    description: 'Graceful ethnic dresses, frocks, and gowns for little ones.',
    keywords: ['dress', 'gown', 'frock', 'anarkali']
  },
  lehenga: {
    label: 'Kids Lehnga',
    description: 'Lightweight embroidered lehenga choli sets made for festive twirls.',
    keywords: ['lehenga', 'lehnga', 'chaniya']
  }
};

export default function CollectionPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const styleParam = (searchParams.get('style') || '').toLowerCase();
  const [selectedColor, setSelectedColor] = useState('All');
  const [selectedSize, setSelectedSize] = useState('All');
  const [squareCards, setSquareCards] = useState(false);
  const lastTrackedViewRef = useRef('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 24;

  const { content: collectionPages, loading: collectionsLoading } = useStorefrontContent('collection_pages');
  const baseCollectionInfo = collectionPages?.[slug];
  const styleMeta = slug === 'kids-collection' ? KIDS_STYLE_FILTERS[styleParam] : null;
  const { products: rawProducts, loading: productsLoading } = useProducts({ collection: slug, limit: 250 });

  const fallbackCollectionInfo = useMemo(() => {
    if (baseCollectionInfo || rawProducts.length === 0 || !slug) return null;
    const formatted = String(slug)
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      title: formatted,
      description: `Explore ${formatted} at Sasta Bazaar.`
    };
  }, [baseCollectionInfo, rawProducts.length, slug]);

  const collectionInfo = useMemo(() => (
    styleMeta
      ? {
          title: styleMeta.label,
          description: styleMeta.description
        }
      : (baseCollectionInfo || fallbackCollectionInfo)
  ), [styleMeta, baseCollectionInfo, fallbackCollectionInfo]);

  const styleFilteredProducts = useMemo(() => {
    const base = slug === 'kids-collection'
      ? rawProducts
      : rawProducts.filter((product) => !isKidsProduct(product));
    if (!styleMeta) return base;
    return base.filter((product) => {
      const haystack = `${product.title || ''} ${product.subcategory || ''} ${product.description || ''}`.toLowerCase();
      return styleMeta.keywords.some((kw) => haystack.includes(kw));
    });
  }, [rawProducts, styleMeta, slug]);

  const availableSizes = useMemo(() => {
    const sizeMap = new Map();
    for (const product of styleFilteredProducts) {
      for (const s of getProductSizes(product)) {
        const key = s.toUpperCase();
        if (!sizeMap.has(key)) sizeMap.set(key, key === 'FREE SIZE' ? 'Free Size' : key);
      }
    }
    return [...sizeMap.values()].sort((a, b) => {
      const ia = SIZE_ORDER.indexOf(a.toUpperCase());
      const ib = SIZE_ORDER.indexOf(b.toUpperCase());
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [styleFilteredProducts]);

  const { colors: availableColors } = useProductColors({
    collection: slug,
    ...(styleMeta ? { style: styleParam } : {})
  });

  const products = useMemo(() => {
    return styleFilteredProducts.filter((product) => matchesProductFilters(product, {
      color: selectedColor === 'All' ? null : selectedColor,
      size: selectedSize === 'All' ? null : selectedSize
    }));
  }, [styleFilteredProducts, selectedColor, selectedSize]);

  useEffect(() => {
    setSelectedColor('All');
    setSelectedSize('All');
    setCurrentPage(1);
  }, [slug, styleParam]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedColor, selectedSize]);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return products.slice(start, start + PAGE_SIZE);
  }, [products, currentPage]);

  useEffect(() => {
    if (!collectionInfo) return;
    document.title = `${collectionInfo.title} | SASTA BAZAAR`;
    window.scrollTo(0, 0);
  }, [collectionInfo, slug]);

  useEffect(() => {
    if (!collectionInfo || !products.length) return;
    const viewKey = `collection:${slug}:${collectionInfo.title}`;
    if (lastTrackedViewRef.current === viewKey) return;
    lastTrackedViewRef.current = viewKey;
    trackPageContentView({
      contentName: collectionInfo.title,
      contentCategory: slug || collectionInfo.title,
      contentType: 'product_group',
      products
    });
  }, [collectionInfo, slug, products]);

  if (!collectionInfo) return collectionsLoading
    ? <div className="max-w-7xl mx-auto px-4 py-12 space-y-8"><ContentSkeleton /><ProductGridSkeleton count={8} /></div>
    : <div className="min-h-[50vh] grid place-items-center text-sm text-sasta-muted">Collection not found.</div>;

  const hasActiveFilters = selectedColor !== 'All' || selectedSize !== 'All';
  const showFilterSection = availableColors.length > 0 || availableSizes.length > 0;

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Collection Header */}
        <div className="border-b border-sasta-border pb-5 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-sasta-heading">
              {collectionInfo.title}
            </h1>
            {collectionInfo.description && (
              <p className="text-xs sm:text-sm text-sasta-body mt-1.5 max-w-2xl">
                {collectionInfo.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <p className="text-xs font-medium text-sasta-muted">
              Showing {products.length} {products.length === 1 ? 'style' : 'styles'}
            </p>
            <div className="inline-flex items-center border border-sasta-border bg-white p-0.5" role="group" aria-label="Card aspect toggle">
              <button
                type="button"
                onClick={() => setSquareCards(false)}
                title="Portrait cards"
                aria-pressed={!squareCards}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  !squareCards ? 'bg-sasta-navy text-white' : 'text-sasta-heading hover:bg-sasta-yellow-cream'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setSquareCards(true)}
                title="Square cards"
                aria-pressed={squareCards}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  squareCards ? 'bg-sasta-navy text-white' : 'text-sasta-heading hover:bg-sasta-yellow-cream'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Square</span>
              </button>
            </div>
          </div>
        </div>

        <div className={showFilterSection ? 'flex flex-col lg:flex-row gap-6 lg:gap-8 items-start' : ''}>
          {/* Left Sidebar Filters: 1. Colour, 2. Size */}
          {showFilterSection && (
            <aside className="w-full lg:w-64 xl:w-72 shrink-0 lg:sticky lg:top-24 border border-sasta-border bg-sasta-yellow-cream/35 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-sasta-border/70">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sasta-heading">
                  <SlidersHorizontal className="w-4 h-4 text-sasta-gold-dark" />
                  <span>Filters</span>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedColor('All');
                      setSelectedSize('All');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sasta-navy hover:text-sasta-gold-dark transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="space-y-5">
                {availableColors.length > 0 && (
                  <ColorWheelFilter
                    colors={availableColors}
                    value={selectedColor === 'All' ? null : selectedColor}
                    onChange={(color) => setSelectedColor(color || 'All')}
                  />
                )}

                {/* 2. Size Filter */}
                {availableSizes.length > 0 && (
                  <div>
                    <span className="block text-xs font-semibold text-sasta-heading mb-2">
                      Size
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSize('All')}
                        className={`h-9 px-3 text-xs font-semibold border transition-colors ${
                          selectedSize === 'All'
                            ? 'bg-sasta-navy text-white border-sasta-navy'
                            : 'bg-white text-sasta-heading border-sasta-border hover:border-sasta-gold'
                        }`}
                      >
                        All
                      </button>
                      {availableSizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`min-w-[40px] h-9 px-3 text-xs font-semibold border transition-colors ${
                            selectedSize === size
                              ? 'bg-sasta-navy text-white border-sasta-navy'
                              : 'bg-white text-sasta-heading border-sasta-border hover:border-sasta-gold'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}

          {/* Product Grid */}
          <div className="flex-1 min-w-0 w-full">
            {productsLoading ? (
              <ProductGridSkeleton count={8} />
            ) : products.length > 0 ? (
              <>
                <div className={`grid grid-cols-2 md:grid-cols-3 ${showFilterSection ? 'xl:grid-cols-3' : 'lg:grid-cols-4'} gap-4 sm:gap-6`}>
                  {paginatedProducts.map((product, index) => (
                    <ProductCard key={product.id} product={product} preload={index < 4} priority={index < 2} square={squareCards} />
                  ))}
                </div>
                <Pagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
              </>
            ) : (
              <div className="py-20 text-center bg-sasta-yellow-cream/40 border border-dashed border-sasta-border space-y-4">
                <p className="font-serif text-lg font-bold text-sasta-heading">
                  {selectedColor !== 'All' ? `No ${selectedColor} styles match these filters` : 'New styles coming soon to this collection!'}
                </p>
                <p className="text-xs text-sasta-body max-w-sm mx-auto">
                  {selectedColor !== 'All'
                    ? 'Try another size or show all colours to see the rest of this collection.'
                    : 'Our artisans are currently crafting fresh designs. Explore our other popular collections in the meantime.'}
                </p>
                {selectedColor !== 'All' ? (
                  <button
                    type="button"
                    onClick={() => setSelectedColor('All')}
                    className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 shadow-xs"
                  >
                    Show all colours
                  </button>
                ) : (
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 shadow-xs"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Explore All Products</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

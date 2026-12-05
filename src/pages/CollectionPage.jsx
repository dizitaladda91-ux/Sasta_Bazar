import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/common/ProductCard';
import Pagination from '../components/common/Pagination';
import { useProducts } from '../hooks/useProducts';
import { useStorefrontContent } from '../hooks/useStorefrontContent';

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'];

const COLOR_OPTIONS = [
  { label: 'Multigrain', swatch: 'conic-gradient(#d8c3a5, #e8d5b7, #b5946b, #d8c3a5)', keywords: ['multigrain', 'multi', 'multicolour', 'multicolor', 'beige', 'cream', 'fawn'] },
  { label: 'Dark green', swatch: '#14532d', keywords: ['dark green', 'bottle green', 'forest green', 'emerald', 'olive', 'mehndi'] },
  { label: 'Pink', swatch: '#ec7fa9', keywords: ['pink', 'rose', 'magenta', 'blush', 'rani', 'peach'] },
  { label: 'Blue', swatch: '#2b548a', keywords: ['blue', 'navy', 'sky blue', 'teal', 'turquoise', 'royal blue'] },
  { label: 'Plum', swatch: '#581c45', keywords: ['plum', 'wine', 'burgundy', 'berry'] },
  { label: 'Yellow', swatch: '#ca9e2c', keywords: ['yellow', 'mustard', 'gold', 'haldi', 'lemon'] },
  { label: 'White', swatch: '#f5f4ef', keywords: ['white', 'ivory', 'off-white', 'off white'] },
  { label: 'Black', swatch: '#141923', keywords: ['black'] },
  { label: 'Maroon', swatch: '#7f1d1d', keywords: ['maroon'] },
  { label: 'Green', swatch: '#2e7d32', keywords: ['green', 'mint', 'pistachio', 'sage'] },
  { label: 'Orange', swatch: '#d97736', keywords: ['orange', 'coral', 'rust'] },
  { label: 'Red', swatch: '#c62828', keywords: ['red', 'crimson', 'cherry'] },
  { label: 'Brown', swatch: '#4e342e', keywords: ['brown', 'chocolate', 'mocha', 'tan', 'coffee', 'taupe'] },
  { label: 'Purple', swatch: '#6b4c8c', keywords: ['purple', 'violet', 'lavender', 'mauve', 'lilac'] }
];

function matchesColorFilter(product, selectedColor) {
  if (selectedColor === 'All') return true;
  const option = COLOR_OPTIONS.find((item) => item.label.toLowerCase() === selectedColor.toLowerCase());
  const keywords = option ? option.keywords : [selectedColor.toLowerCase()];
  const colors = getProductColors(product).map((c) => c.toLowerCase());
  const title = String(product?.title || '').toLowerCase();
  return keywords.some((kw) => colors.some((c) => c.includes(kw)) || title.includes(kw));
}

function getProductColors(product) {
  const fromField = Array.isArray(product?.colors) ? product.colors : [];
  const fromVariants = Array.isArray(product?.variants)
    ? product.variants.map((v) => v?.color).filter(Boolean)
    : [];
  return [...new Set([...fromField, ...fromVariants].map((c) => String(c).trim()).filter(Boolean))];
}

function getProductSizes(product) {
  const fromField = Array.isArray(product?.sizes) ? product.sizes : [];
  const fromVariants = Array.isArray(product?.variants)
    ? product.variants.map((v) => v?.size).filter(Boolean)
    : [];
  return [...new Set([...fromField, ...fromVariants].map((s) => String(s).trim()).filter(Boolean))];
}

const KIDS_STYLE_FILTERS = {
  sharara: {
    label: 'Kids Sharara',
    description: 'Festive kids sharara sets crafted with soft cotton linings and delicate embroidery.',
    keywords: ['sharara', 'gharara']
  },
  'salwar-suit': {
    label: 'Kids Salwar Suit',
    description: 'Comfortable Patiala and classic salwar suits tailored for kids.',
    keywords: ['salwar', 'patiala', 'suit']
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
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 24;

  const { content: collectionPages } = useStorefrontContent('collection_pages');
  const baseCollectionInfo = collectionPages?.[slug];
  const styleMeta = slug === 'kids-collection' ? KIDS_STYLE_FILTERS[styleParam] : null;
  const collectionInfo = styleMeta
    ? {
        title: styleMeta.label,
        description: styleMeta.description
      }
    : baseCollectionInfo;

  const { products: rawProducts } = useProducts({ collection: slug, limit: 250 });

  const styleFilteredProducts = useMemo(() => {
    if (!styleMeta) return rawProducts;
    return rawProducts.filter((product) => {
      const haystack = `${product.title || ''} ${product.subcategory || ''} ${product.description || ''}`.toLowerCase();
      return styleMeta.keywords.some((kw) => haystack.includes(kw));
    });
  }, [rawProducts, styleMeta]);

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

  const products = useMemo(() => {
    return styleFilteredProducts.filter((product) => {
      if (!matchesColorFilter(product, selectedColor)) return false;
      if (selectedSize !== 'All') {
        const sizes = getProductSizes(product).map((s) => s.toLowerCase());
        if (!sizes.includes(selectedSize.toLowerCase())) return false;
      }
      return true;
    });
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

  if (!collectionInfo) return <div className="min-h-[50vh] grid place-items-center text-sm text-sasta-muted">Loading collection…</div>;

  const hasActiveFilters = selectedColor !== 'All' || selectedSize !== 'All';
  const showFilterSection = COLOR_OPTIONS.length > 0 || availableSizes.length > 0;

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
          <p className="text-xs font-medium text-sasta-muted shrink-0">
            Showing {products.length} {products.length === 1 ? 'style' : 'styles'}
          </p>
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
                {/* 1. Colour Filter */}
                <div>
                  <span className="block text-xs font-semibold text-sasta-heading mb-2.5">
                    Colour
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {COLOR_OPTIONS.map((color) => {
                      const isSelected = selectedColor === color.label;
                      return (
                        <button
                          key={color.label}
                          type="button"
                          onClick={() => setSelectedColor(isSelected ? 'All' : color.label)}
                          className={`flex items-center gap-2 px-2 py-1.5 text-left text-xs border transition-colors ${
                            isSelected
                              ? 'bg-sasta-navy text-white border-sasta-navy font-semibold'
                              : 'bg-white text-sasta-heading border-sasta-border hover:border-sasta-gold font-medium'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                            style={{ background: color.swatch }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{color.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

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
            {products.length > 0 ? (
              <>
                <div className={`grid grid-cols-2 md:grid-cols-3 ${showFilterSection ? 'xl:grid-cols-3' : 'lg:grid-cols-4'} gap-4 sm:gap-6`}>
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <Pagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
              </>
            ) : (
              <div className="py-20 text-center bg-sasta-yellow-cream/40 border border-dashed border-sasta-border space-y-4">
                <p className="font-serif text-lg font-bold text-sasta-heading">
                  New styles coming soon to this collection!
                </p>
                <p className="text-xs text-sasta-body max-w-sm mx-auto">
                  Our artisans are currently crafting fresh designs. Explore our other popular collections in the meantime.
                </p>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 shadow-xs"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Explore All Products</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

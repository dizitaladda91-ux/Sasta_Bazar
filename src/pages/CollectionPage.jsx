import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/common/ProductCard';
import Pagination from '../components/common/Pagination';
import { useProducts } from '../hooks/useProducts';
import { useStorefrontContent } from '../hooks/useStorefrontContent';

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'];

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

  const availableColors = useMemo(() => {
    const colorMap = new Map();
    for (const product of styleFilteredProducts) {
      for (const c of getProductColors(product)) {
        const key = c.toLowerCase();
        if (!colorMap.has(key)) colorMap.set(key, c);
      }
    }
    return [...colorMap.values()].sort((a, b) => a.localeCompare(b));
  }, [styleFilteredProducts]);

  const availableSizes = useMemo(() => {
    const sizeSet = new Set();
    for (const product of styleFilteredProducts) {
      for (const s of getProductSizes(product)) {
        sizeSet.add(s);
      }
    }
    return [...sizeSet].sort((a, b) => {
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
      if (selectedColor !== 'All') {
        const colors = getProductColors(product).map((c) => c.toLowerCase());
        if (!colors.includes(selectedColor.toLowerCase())) return false;
      }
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
          <p className="text-xs font-medium text-sasta-muted shrink-0">
            Showing {products.length} {products.length === 1 ? 'style' : 'styles'}
          </p>
        </div>

        {/* Filter Section: 1. Colour, 2. Size */}
        {showFilterSection && (
          <div className="mb-8 rounded-xl border border-sasta-border bg-sasta-yellow-cream/35 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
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
                  <span>Clear filters</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Colour Filter */}
              {availableColors.length > 0 && (
                <div>
                  <label
                    htmlFor="collection-color-filter"
                    className="block text-xs font-semibold text-sasta-heading mb-2"
                  >
                    Colour
                  </label>
                  <select
                    id="collection-color-filter"
                    value={selectedColor}
                    onChange={(e) => setSelectedColor(e.target.value)}
                    className="w-full sm:max-w-xs h-10 rounded-lg border border-sasta-border bg-white px-3 text-xs font-medium text-sasta-heading focus:outline-none focus:border-sasta-gold"
                  >
                    <option value="All">All Colours</option>
                    {availableColors.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </div>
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
                      className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors ${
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
                        className={`min-w-[40px] h-9 px-3 rounded-lg text-xs font-semibold border transition-colors ${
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
          </div>
        )}

        {/* Product Grid */}
        {products.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          </>
        ) : (
          <div className="py-20 text-center bg-sasta-yellow-cream/40 rounded-lg border border-dashed border-sasta-border space-y-4">
            <p className="font-serif text-lg font-bold text-sasta-heading">
              New styles coming soon to this collection!
            </p>
            <p className="text-xs text-sasta-body max-w-sm mx-auto">
              Our artisans are currently crafting fresh designs. Explore our other popular collections in the meantime.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Explore All Products</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

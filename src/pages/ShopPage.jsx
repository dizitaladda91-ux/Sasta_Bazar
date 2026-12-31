import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, X, ChevronDown, SlidersHorizontal, ArrowUpDown, LayoutGrid, Square } from 'lucide-react';
import ProductCard from '../components/common/ProductCard';
import ColorWheelFilter from '../components/common/ColorWheelFilter';
import { matchesProductFilters } from '../utils/productFilters.js';
import Pagination from '../components/common/Pagination';
import { useProducts } from '../hooks/useProducts';
import { useProductColors } from '../hooks/useProductColors';
import { ProductGridSkeleton } from '../components/common/LoadingStates';
import { trackPageContentView } from '../utils/analytics';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedColor, setSelectedColor] = useState(searchParams.get('color') || null);
  const [selectedSize, setSelectedSize] = useState('All');
  const [priceRange, setPriceRange] = useState(null);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'featured');
  const [squareCards, setSquareCards] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const lastTrackedViewRef = useRef('');
  const PAGE_SIZE = 24;
  const { products: catalogProducts, loading } = useProducts({ limit: 250 });
  const maxCatalogPrice = Math.max(
    100,
    Math.ceil(Math.max(0, ...catalogProducts.map((product) => Number(product.price) || 0)) / 10) * 10
  );

  const filterParam = searchParams.get('filter'); // 'new' or 'sale'

  useEffect(() => {
    document.title = 'Shop All Products | SASTA BAZAAR - Everyday Luxury';
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (loading) return;
    const viewKey = `shop:${selectedCategory}`;
    if (lastTrackedViewRef.current === viewKey) return;
    lastTrackedViewRef.current = viewKey;
    trackPageContentView({
      contentName: selectedCategory === 'All' ? 'All Products' : selectedCategory,
      contentCategory: selectedCategory,
      contentType: 'product_group',
      products: catalogProducts
    });
  }, [loading, selectedCategory, catalogProducts]);

  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat) setSelectedCategory(cat);
    setSelectedColor(searchParams.get('color') || null);
  }, [searchParams]);

  const changeColor = (color) => {
    setSelectedColor(color);
    const nextParams = new URLSearchParams(searchParams);
    if (color) nextParams.set('color', color);
    else nextParams.delete('color');
    setSearchParams(nextParams, { replace: true });
  };

  const categories = [
    'All',
    'Casual Everyday Wear Suits',
    'Salwar Kameez / Suit Sets',
    'Dresses',
    'Lehenga Choli',
    'Sharara & Gharara Suits',
    'Kids Collection',
    'Unstitched Suits',
    'Scarves',
    'Chiffon'
  ];

  const sizes = ['All', 'S', 'M', 'L', 'XL', 'XXL'];

  const { colors: availableColors } = useProductColors({
    ...(selectedCategory !== 'All' ? { category: selectedCategory } : {})
  });

  // Filter and Sort Logic
  const filteredProducts = useMemo(() => {
    return catalogProducts.filter(product => {
      // Category filter
      if (selectedCategory !== 'All') {
        const matchesCategory =
          product.category === selectedCategory ||
          product.subcategory === selectedCategory;
        if (!matchesCategory) return false;
        if (selectedCategory !== 'Kids Collection') {
          const isKids =
            product.category === 'Kids Collection' ||
            product.collectionSlug === 'kids-collection' ||
            /\b(kids?|girls?|k\d{3})\b/i.test(`${product.title || ''} ${product.subcategory || ''} ${product.handle || ''}`);
          if (isKids) return false;
        }
      }

      // Query Filter Param (e.g. sale, new)
      if (filterParam === 'sale' && product.discountPercent === 0) {
        return false;
      }
      if (filterParam === 'new' && !product.isNewArrival) {
        return false;
      }

      // Size filter
      if (!matchesProductFilters(product, {
        color: selectedColor,
        size: selectedSize === 'All' ? null : selectedSize
      })) return false;

      // Price filter
      if (priceRange !== null && product.price > priceRange) {
        return false;
      }

      // Availability filter
      if (onlyAvailable && !product.available) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'discount') return b.discountPercent - a.discountPercent;
      if (sortBy === 'newest') return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      return (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0);
    });
  }, [catalogProducts, selectedCategory, selectedColor, selectedSize, priceRange, onlyAvailable, sortBy, filterParam]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedColor, selectedSize, priceRange, onlyAvailable, sortBy, filterParam]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, currentPage]);

  const clearAllFilters = () => {
    setSelectedCategory('All');
    setSelectedColor(null);
    setSelectedSize('All');
    setPriceRange(null);
    setOnlyAvailable(false);
    setSortBy('featured');
    setSearchParams({});
  };

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    Boolean(selectedColor) ||
    selectedSize !== 'All' ||
    priceRange !== null ||
    onlyAvailable ||
    filterParam;

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Breadcrumb & Title */}
        <div className="border-b border-sasta-border pb-6 mb-8 text-center sm:text-left">
          <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
            Catalogue
          </span>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sasta-heading">
                {filterParam === 'sale'
                  ? 'Special Offers & Sale'
                  : filterParam === 'new'
                  ? 'New Arrivals'
                  : selectedCategory !== 'All'
                  ? selectedCategory
                  : 'Shop All Collections'}
              </h1>
              <p className="text-xs sm:text-sm text-sasta-muted mt-1">
                Showing {filteredProducts.length} handcrafted ethnic styles in GBP (£)
              </p>
            </div>

            {/* Filter Drawer Toggle & Sort */}
            <div className="flex items-center justify-center sm:justify-end gap-3 pt-2 sm:pt-0">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex items-center gap-1.5 bg-sasta-yellow-cream border border-sasta-border px-4 py-2 rounded-md text-xs font-bold text-sasta-heading hover:bg-sasta-yellow-soft transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4 text-sasta-gold-dark" />
                <span>Filters {hasActiveFilters && '(Active)'}</span>
              </button>

              <div className="flex items-center gap-2 border border-sasta-border rounded-md px-3 py-1.5 bg-white text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-sasta-muted" />
                <label htmlFor="sort-select" className="sr-only">Sort products</label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent text-sasta-heading font-medium focus:outline-none cursor-pointer"
                >
                  <option value="featured">Featured / Best Sellers</option>
                  <option value="newest">Newest Arrivals</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="discount">Highest Discount</option>
                </select>
              </div>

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
        </div>

        {/* Content Layout */}
        <div>
          {/* Product Grid Area */}
          <main>
            {/* Active filter pills */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-6 p-3 bg-sasta-yellow-cream/60 rounded-md border border-sasta-border text-xs">
                <span className="font-semibold text-sasta-heading">Active Filters:</span>
                {selectedCategory !== 'All' && (
                  <span className="inline-flex items-center gap-1 bg-white border border-sasta-border px-2 py-1 rounded-full text-sasta-heading">
                    {selectedCategory}
                    <button onClick={() => setSelectedCategory('All')}>
                      <X className="w-3 h-3 text-sasta-muted hover:text-red-600" />
                    </button>
                  </span>
                )}
                {selectedColor && (
                  <span className="inline-flex items-center gap-1 bg-white border border-sasta-border px-2 py-1 rounded-full text-sasta-heading">
                    Colour: {selectedColor}
                    <button type="button" onClick={() => changeColor(null)} aria-label="Clear colour filter">
                      <X className="w-3 h-3 text-sasta-muted hover:text-red-600" />
                    </button>
                  </span>
                )}
                {selectedSize !== 'All' && (
                  <span className="inline-flex items-center gap-1 bg-white border border-sasta-border px-2 py-1 rounded-full text-sasta-heading">
                    Size: {selectedSize}
                    <button onClick={() => setSelectedSize('All')}>
                      <X className="w-3 h-3 text-sasta-muted hover:text-red-600" />
                    </button>
                  </span>
                )}
                {priceRange !== null && (
                  <span className="inline-flex items-center gap-1 bg-white border border-sasta-border px-2 py-1 rounded-full text-sasta-heading">
                    Under £{priceRange}
                    <button onClick={() => setPriceRange(null)}>
                      <X className="w-3 h-3 text-sasta-muted hover:text-red-600" />
                    </button>
                  </span>
                )}
                {onlyAvailable && (
                  <span className="inline-flex items-center gap-1 bg-white border border-sasta-border px-2 py-1 rounded-full text-sasta-heading">
                    In Stock Only
                    <button onClick={() => setOnlyAvailable(false)}>
                      <X className="w-3 h-3 text-sasta-muted hover:text-red-600" />
                    </button>
                  </span>
                )}
                <button
                  onClick={selectedColor ? () => changeColor(null) : clearAllFilters}
                  className="ml-auto text-xs font-semibold text-red-600 hover:underline"
                >
                  Clear All
                </button>
              </div>
            )}

            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : filteredProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {paginatedProducts.map((product, index) => (
                    <ProductCard key={product.id} product={product} preload={index < 4} priority={index < 2} square={squareCards} />
                  ))}
                </div>
                <Pagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
              </>
            ) : (
              <div className="py-20 text-center bg-sasta-yellow-cream/30 rounded-lg border border-dashed border-sasta-border space-y-4">
                <p className="font-serif text-lg text-sasta-heading font-bold">
                  {selectedColor ? `No ${selectedColor} styles match these filters` : 'No matching garments found'}
                </p>
                <p className="text-xs text-sasta-body max-w-sm mx-auto">
                  Try adjusting your price range, clearing size filters, or exploring another collection.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded shadow-xs"
                >
                  {selectedColor ? 'Show all colours' : 'Reset All Filters'}
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Slide-over Filter Drawer (same style as CartDrawer) */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white h-full shadow-drawer flex flex-col z-10">
            <div className="p-5 border-b border-sasta-border flex items-center justify-between bg-sasta-yellow-cream/60">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sasta-gold-dark" />
                <h3 className="font-serif font-bold text-lg text-sasta-heading">
                  Refine Selection
                </h3>
              </div>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs text-red-600 hover:underline font-semibold"
                  >
                    Reset All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1.5 text-sasta-muted hover:text-sasta-heading hover:bg-black/5 rounded-full transition-colors"
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filters Content */}
            <div className="p-5 space-y-6 flex-1 overflow-y-auto">
              {availableColors.length > 0 && (
                <ColorWheelFilter
                  colors={availableColors}
                  value={availableColors.find((color) => color.name.toLowerCase() === String(selectedColor || '').toLowerCase())?.name || null}
                  onChange={changeColor}
                />
              )}

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-sasta-heading mb-3">
                  Categories
                </h4>
                <div className="space-y-1.5 text-xs">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        if (cat === 'All') setSearchParams({});
                        else setSearchParams({ category: cat });
                      }}
                      className={`w-full text-left py-2 px-3 rounded-md transition-colors flex items-center justify-between ${
                        selectedCategory === cat
                          ? 'bg-sasta-yellow-soft font-bold text-sasta-heading'
                          : 'text-sasta-body hover:bg-sasta-yellow-cream'
                      }`}
                    >
                      <span>{cat}</span>
                      {selectedCategory === cat && <span className="w-1.5 h-1.5 rounded-full bg-sasta-navy" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-sasta-border">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sasta-heading mb-3">
                  Size
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`py-2 text-xs font-semibold rounded border transition-colors ${
                        selectedSize === s
                          ? 'bg-sasta-navy text-white border-sasta-navy'
                          : 'bg-white text-sasta-heading border-sasta-border hover:border-sasta-gold'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-sasta-border space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sasta-heading">
                  <span>Max Price</span>
                  <span className="text-sasta-gold-dark font-extrabold text-sm">{priceRange === null ? 'Any price' : String.fromCharCode(163) + priceRange.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max={maxCatalogPrice}
                  step="1"
                  value={priceRange ?? maxCatalogPrice}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-sasta-gold cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-sasta-muted">
                  <span>£2.00</span>
                  <span>£{maxCatalogPrice}.00</span>
                </div>
              </div>

              <div className="pt-4 border-t border-sasta-border">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-sasta-heading select-none">
                  <input
                    type="checkbox"
                    checked={onlyAvailable}
                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                    className="rounded text-sasta-gold focus:ring-sasta-gold"
                  />
                  <span>In Stock Only</span>
                </label>
              </div>
            </div>

            <div className="p-5 border-t border-sasta-border bg-sasta-yellow-cream/40 mt-auto">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading font-bold text-xs uppercase tracking-wider py-3.5 rounded shadow-sm transition-colors"
              >
                Show {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

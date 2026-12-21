import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import ProductCard from '../components/common/ProductCard';
import Pagination from '../components/common/Pagination';
import ColorWheelFilter from '../components/common/ColorWheelFilter';
import { useProducts } from '../hooks/useProducts';
import { ProductGridSkeleton } from '../components/common/LoadingStates';
import { getAvailableColors } from '../data/colorHex.js';
import { productHasColor } from '../utils/productFilters.js';

export const HIJAB_CATEGORIES = [
  {
    id: 'all',
    label: 'All Hijabs',
    title: "Women's Hijab",
    path: '/womens-hijab',
    description: 'Explore our complete collection of everyday luxury hijabs crafted for breathable comfort.',
    keywords: []
  },
  {
    id: 'cotton-silk',
    label: 'Cotton Silk',
    title: 'Cotton Silk Hijabs',
    path: '/womens-hijab/cotton-silk',
    description: 'Smooth cotton silk hijabs with a subtle sheen for festive and formal occasions.',
    keywords: ['cotton silk', 'cotton-silk', 'silk']
  },
  {
    id: 'double-stitched',
    label: 'Double Stitched',
    title: 'Double Stitched Hijabs',
    path: '/womens-hijab/double-stitched',
    description: 'Durable, neat double-stitched hijabs designed for a clean everyday drape.',
    keywords: ['double stitched', 'double-stitched']
  },
  {
    id: 'jersey',
    label: 'Jersey',
    title: 'Jersey Hijabs',
    path: '/womens-hijab/jersey',
    description: 'Ultra-soft, stretchable jersey hijabs that stay comfortably in place all day.',
    keywords: ['jersey']
  },
  {
    id: 'chiffon',
    label: 'Chiffon',
    title: 'Chiffon Hijabs',
    path: '/womens-hijab/chiffon',
    description: 'Lightweight, flowing chiffon hijabs for an elegant drape.',
    keywords: ['chiffon', 'shifon']
  }
];

export default function WomensHijabPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pathSegment = location.pathname.replace(/\/+$/, '').split('/')[2] || '';
  const queryCategory = searchParams.get('category') || '';
  const resolvedCategory = pathSegment || queryCategory || 'all';
  const [selectedColor, setSelectedColor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 24;

  const { products: allHijabProducts, loading } = useProducts({ collection: 'scarves', limit: 250 });

  const activeCategory = useMemo(
    () => HIJAB_CATEGORIES.find((cat) => cat.id === resolvedCategory) || HIJAB_CATEGORIES[0],
    [resolvedCategory]
  );

  useEffect(() => {
    document.title = `${activeCategory.title} | SASTA BAZAAR - Everyday Luxury`;
    window.scrollTo(0, 0);
  }, [activeCategory.title]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedColor(null);
  }, [activeCategory.id]);

  const filteredProducts = useMemo(() => {
    if (activeCategory.id === 'all') return allHijabProducts;
    return allHijabProducts.filter((product) => {
      const subcategory = String(product.subcategory || '').trim().toLowerCase().replace(/[-_]+/g, ' ');
      if (subcategory) {
        return activeCategory.keywords.some((keyword) =>
          subcategory === keyword.replace(/[-_]+/g, ' ')
        );
      }
      // Legacy products without a subcategory use the title as the fallback.
      const title = String(product.title || '').toLowerCase();
      return activeCategory.keywords.some((keyword) => title.includes(keyword));
    });
  }, [allHijabProducts, activeCategory]);

  const availableColors = useMemo(() => getAvailableColors(filteredProducts), [filteredProducts]);
  const colorFilteredProducts = useMemo(
    () => filteredProducts.filter((product) => productHasColor(product, selectedColor)),
    [filteredProducts, selectedColor]
  );

  const totalPages = Math.max(1, Math.ceil(colorFilteredProducts.length / PAGE_SIZE));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return colorFilteredProducts.slice(start, start + PAGE_SIZE);
  }, [colorFilteredProducts, currentPage]);

  const handleSelectCategory = (cat) => {
    navigate(cat.path);
  };

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {!loading && availableColors.length > 0 && (
          <div className="mb-8 flex justify-center sm:justify-start">
            <ColorWheelFilter
              colors={availableColors}
              value={selectedColor}
              onChange={(color) => {
                setSelectedColor(color);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
        {/* Product Grid */}
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : colorFilteredProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {paginatedProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} preload={index < 4} priority={index < 2} />
              ))}
            </div>
            <Pagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          </>
        ) : selectedColor ? (
          <div className="py-20 text-center bg-sasta-yellow-cream/40 rounded-lg border border-dashed border-sasta-border space-y-4">
            <p className="font-serif text-lg font-bold text-sasta-heading">
              No {selectedColor} hijabs in this category.
            </p>
            <button
              type="button"
              onClick={() => setSelectedColor(null)}
              className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded shadow-xs"
            >
              Show all colours
            </button>
          </div>
        ) : (
          <div className="py-20 text-center bg-sasta-yellow-cream/40 rounded-lg border border-dashed border-sasta-border space-y-4">
            <p className="font-serif text-lg font-bold text-sasta-heading">
              New {activeCategory.label} hijabs coming soon!
            </p>
            <p className="text-xs text-sasta-body max-w-sm mx-auto">
              We are adding fresh shades to this hijab category. Explore all our hijabs or shop other collections in the meantime.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSelectCategory(HIJAB_CATEGORIES[0])}
                className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded shadow-xs"
              >
                View All Hijabs
              </button>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 border border-sasta-border bg-white hover:bg-sasta-yellow-cream text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded shadow-xs"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Explore All Products</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

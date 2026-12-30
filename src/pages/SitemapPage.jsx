import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/common/SEO';
import { useProducts } from '../hooks/useProducts';
import { HIJAB_MENU_CATEGORIES, NAV_CATEGORIES } from '../data/categories';

const STORE_PAGES = [
  { label: 'Home', path: '/' },
  { label: 'Shop All Ethnic Wear', path: '/shop' },
  { label: "Women's Hijabs (All)", path: '/womens-hijab' },
  { label: 'Style Journal (Blog)', path: '/blog', external: true },
  { label: 'Our Articles', path: '/articles' },
  { label: 'About Sasta Bazaar', path: '/about' },
  { label: 'Contact Us', path: '/contact' },
  { label: 'Size Guide & Measurements', path: '/size-guide' },
  { label: 'Frequently Asked Questions', path: '/faqs' },
  { label: 'Customization & Stitching', path: '/customization' },
  { label: 'Care Instructions', path: '/care-instructions' },
  { label: 'Shipping & Delivery Policy', path: '/shipping-policy' },
  { label: 'Returns & Exchanges', path: '/refund-policy' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Cookie Policy', path: '/cookie-policy' },
  { label: 'Terms & Conditions', path: '/terms-of-service' },
  { label: 'XML Sitemap', path: '/sitemap.xml', external: true }
];

export default function SitemapPage() {
  const { products, loading } = useProducts({ limit: 250 });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const activeProducts = useMemo(() => {
    return (Array.isArray(products) ? products : []).filter(
      (p) => p && p.handle && p.handle !== 'payment-test-item-001' && p.handle !== 'test-product' && p.collectionSlug !== 'test-products'
    );
  }, [products]);

  return (
    <div className="bg-white min-h-screen py-10 sm:py-14">
      <SEO
        title="HTML Sitemap | SASTA BAZAAR UK"
        description="Browse all Sasta Bazaar UK collections, ethnic wear categories, hijabs, style guides, and active products in one place."
        canonical="/sitemap"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="border-b border-sasta-border pb-5">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-sasta-gold-dark block mb-1">
            Site Directory
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sasta-navy">
            HTML Sitemap
          </h1>
          <p className="text-xs sm:text-sm text-sasta-body mt-1.5 max-w-2xl">
            Explore all Sasta Bazaar UK storefront pages, ethnic wear collections, hijab styles, and active products.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <section className="space-y-3 bg-sasta-yellow-cream/30 p-5 rounded-xl border border-sasta-border">
            <h2 className="font-serif text-lg font-bold text-sasta-navy border-b border-sasta-border/70 pb-2">
              Store Pages &amp; Guides
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm">
              {STORE_PAGES.map((item) => (
                <li key={item.path}>
                  {item.external ? (
                    <a href={item.path} className="text-sasta-heading hover:text-sasta-gold-dark hover:underline">
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.path} className="text-sasta-heading hover:text-sasta-gold-dark hover:underline">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 bg-sasta-yellow-cream/30 p-5 rounded-xl border border-sasta-border">
            <h2 className="font-serif text-lg font-bold text-sasta-navy border-b border-sasta-border/70 pb-2">
              Ethnic Wear Collections
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm">
              {NAV_CATEGORIES.map((cat) => (
                <li key={cat.path}>
                  <Link to={cat.path} className="text-sasta-heading hover:text-sasta-gold-dark hover:underline">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 bg-sasta-yellow-cream/30 p-5 rounded-xl border border-sasta-border">
            <h2 className="font-serif text-lg font-bold text-sasta-navy border-b border-sasta-border/70 pb-2">
              Women&apos;s Hijabs by Fabric
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm">
              {HIJAB_MENU_CATEGORIES.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="text-sasta-heading hover:text-sasta-gold-dark hover:underline">
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-sasta-border pb-2">
            <h2 className="font-serif text-xl font-bold text-sasta-navy">
              All Active Products ({activeProducts.length})
            </h2>
            <a href="/sitemap.xml" className="text-xs font-semibold text-sasta-gold-dark hover:underline">
              View XML Sitemap &rarr;
            </a>
          </div>
          {loading ? (
            <p className="text-xs text-sasta-muted">Loading products directory...</p>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-xs">
              {activeProducts.map((product) => (
                <li key={product.id} className="truncate">
                  <Link to={`/product/${product.handle}`} className="text-sasta-heading hover:text-sasta-gold-dark hover:underline">
                    {product.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

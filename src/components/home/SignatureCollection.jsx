import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import SectionTitle from '../common/SectionTitle';
import { useStorefrontContent } from '../../hooks/useStorefrontContent';

export default function SignatureCollection() {
  const { content: collections } = useStorefrontContent('signature_collections');
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <SectionTitle
          eyebrow="Craftsmanship &amp; Style"
          title="Our Signature Collection"
          subtitle="Explore our most iconic styles, cherished for their flawless draping, intricate embroidery, and breathable textiles."
          linkText="Explore All Categories"
          linkTo="/shop"
          center={true}
        />

        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:pb-0" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {(collections || []).slice(0, 5).map((item) => (
            <Link
              key={item.id}
              to={item.link}
              aria-label={`${item.title} - Shop Now`}
              className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-auto snap-center group rounded-none overflow-hidden border border-sasta-border shadow-xs hover:shadow-card hover:border-sasta-gold transition-all duration-300 block bg-white"
            >
              {/* Image Container */}
              <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Hover Shop Now Button */}
                <div className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/45 via-black/10 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded bg-sasta-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-sasta-heading shadow-md">
                    <span>Shop Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

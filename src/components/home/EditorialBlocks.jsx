import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Feather } from 'lucide-react';
import RevealOnScroll from '../common/RevealOnScroll';

export default function EditorialBlocks() {
  return (
    <section className="py-12 sm:py-20 bg-sasta-yellow-cream/40 border-y border-sasta-border">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        {/* Block 1: Wedding Season Edit (Image Right, Text Left) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center overflow-hidden">
          <RevealOnScroll direction="left" className="lg:col-span-6 space-y-4 sm:space-y-6 order-2 lg:order-1 text-center">
            <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold tracking-[0.25em] text-sasta-gold-dark uppercase">
              <Sparkles className="w-4 h-4 text-sasta-gold-dark" />
              <span>Bridal &amp; Festive Glamour</span>
            </div>

            <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-sasta-heading tracking-tight leading-tight">
              Wedding Season Edit
            </h2>

            <p className="text-xs sm:text-sm md:text-base text-sasta-body leading-relaxed max-w-xl mx-auto">
              Make every celebration unforgettable with our UK Wedding Season Edit. Thoughtfully crafted with rich embroidery, shimmering sequin detailing, and flowing silhouettes, our lehenga cholis, sharara sets, and festive ensembles bring timeless elegance to every occasion.
            </p>

            <p className="text-xs sm:text-sm text-sasta-body leading-relaxed max-w-xl mx-auto">
              From vibrant mehndi and sangeet nights to grand receptions and walima gatherings, discover statement ethnic wear tailored for effortless grace and all-evening comfort.
            </p>

            <div className="pt-2">
              <Link
                to="/collection/lehenga-choli"
                className="inline-flex items-center gap-2 bg-sasta-navy hover:bg-sasta-navy-light text-white text-xs font-bold uppercase tracking-widest px-8 py-3.5 rounded shadow-md transition-all group"
              >
                <span>Explore Wedding Edit</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="right" delay={150} className="lg:col-span-6 order-1 lg:order-2">
            <div className="relative aspect-[4/3] rounded-none overflow-hidden shadow-xl border-4 border-white bg-neutral-100">
              <img
                src="/Lehenga.png"
                alt="Wedding Season Edit Lehenga Choli and Festive Outfits UK"
                loading="lazy"
                className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute top-4 right-4 bg-sasta-gold text-sasta-heading text-xs font-bold px-3 py-1 uppercase tracking-wider rounded shadow-xs">
                Festive &amp; Bridal Ready
              </div>
            </div>
          </RevealOnScroll>
        </div>

      </div>
    </section>
  );
}

export function ContemporaryGraceSection() {
  return (
    <section className="py-12 sm:py-20 bg-sasta-yellow-cream/40 border-y border-sasta-border">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        {/* Block 2: Kids Ethnic Wear Collection (Image Left, Text Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center overflow-hidden">
          <RevealOnScroll direction="left" className="lg:col-span-6">
            <div className="relative aspect-[4/5] rounded-none overflow-hidden shadow-xl border-4 border-white bg-neutral-100">
              <img
                src="/kids-editorial.jpg"
                alt="Kids Ethnic Wear Lehenga Choli and Festive Outfits UK"
                loading="lazy"
                className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute top-4 left-4 bg-sasta-navy text-white text-xs font-bold px-3 py-1 uppercase tracking-wider rounded shadow-xs">
                Soft &amp; Skin-Friendly
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="right" delay={150} className="lg:col-span-6 space-y-4 sm:space-y-6 text-center">
            <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold tracking-[0.25em] text-sasta-gold-dark uppercase">
              <Sparkles className="w-4 h-4 text-sasta-gold-dark" />
              <span>Festive &amp; Everyday Kidswear</span>
            </div>

            <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-sasta-heading tracking-tight leading-tight">
              Kids Ethnic Wear Collection
            </h2>

            <p className="text-xs sm:text-sm md:text-base text-sasta-body leading-relaxed max-w-xl mx-auto">
              Dress your little ones in timeless grace with our UK Kids Ethnic Wear collection. Thoughtfully crafted from soft, breathable fabrics with gentle inner linings, every lehenga choli, sharara set, and salwar suit keeps children comfortable from morning festivities to evening celebrations.
            </p>

            <p className="text-xs sm:text-sm text-sasta-body leading-relaxed max-w-xl mx-auto">
              Featuring vibrant seasonal shades, delicate embroidery, and easy-to-wear silhouettes, our kids outfits are tailored for Eid, Diwali, weddings, and family gatherings across the UK.
            </p>

            <div className="pt-2">
              <Link
                to="/collection/kids-collection"
                className="inline-flex items-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-widest px-8 py-3.5 rounded shadow-md transition-all group"
              >
                <span>Explore Kids Collection</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}

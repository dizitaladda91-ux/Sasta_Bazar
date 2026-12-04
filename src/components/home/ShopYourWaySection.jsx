import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Store } from 'lucide-react';

export default function ShopYourWaySection() {
  return (
    <section className="py-10 sm:py-14 bg-white">
      <div className="w-full px-3 sm:px-5 lg:px-6">
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading">
            Shop Your Way
          </h2>
        </div>

        <div className="rounded-none overflow-hidden border border-sasta-border/60 bg-gradient-to-r from-[#f3eaf1] via-[#fbf4ee] to-[#efeaf4]">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-sasta-heading/15">
            {/* First Box: Shop Online */}
            <div className="flex flex-col items-center justify-center text-center px-6 py-10 sm:px-10 sm:py-14 space-y-3.5">
              <div className="text-[#6d2c2c]">
                <ShoppingBag className="w-9 h-9" strokeWidth={1.35} />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#6d2c2c]">
                Shop Online
              </h3>
              <p className="text-xs sm:text-sm text-[#6d2c2c]/90 max-w-md leading-relaxed">
                Explore our latest collections and shop your favourite styles from anywhere
              </p>
              <div className="pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center justify-center bg-white hover:bg-[#FFF8DC] text-[#1F1F1F] text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] px-7 py-3 shadow-2xs border border-black/5 transition-colors"
                >
                  Shop Now
                </Link>
              </div>
            </div>

            {/* Second Box: Visit our store */}
            <div className="flex flex-col items-center justify-center text-center px-6 py-10 sm:px-10 sm:py-14 space-y-3.5">
              <div className="text-[#6d2c2c]">
                <Store className="w-9 h-9" strokeWidth={1.35} />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#6d2c2c]">
                Visit our store
              </h3>
              <p className="text-xs sm:text-sm text-[#6d2c2c]/90 max-w-md leading-relaxed">
                Discover our collection in person and enjoy a personalised shopping experience
              </p>
              <div className="pt-2">
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center bg-white hover:bg-[#FFF8DC] text-[#1F1F1F] text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] px-7 py-3 shadow-2xs border border-black/5 transition-colors"
                >
                  Book an Appointment
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

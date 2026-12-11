import React from 'react';
import { Link } from 'react-router-dom';

const boutiqueLooks = [
  { image: '/products/everyday-blue-suit.png', name: 'Blue Floral Suit', alt: 'Navy blue embroidered suit with floral dupatta' },
  { image: '/products/everyday-pink-suit.png', name: 'Pink Bandhani Suit', alt: 'Pink printed suit with matching dupatta' },
  { image: '/products/everyday-black-gold-suit.png', name: 'Black & Gold Suit', alt: 'Black suit with gold motifs and dupatta' },
  { image: '/products/everyday-printed-suit.png', name: 'Printed Suit', alt: 'Printed suit with black patterned dupatta' }
];

export default function ClothingRailSection() {
  return (
    <section className="py-14 sm:py-20 bg-[#f6f4f0] border-y border-sasta-border/60 overflow-hidden">
      <div className="w-full">
        <div className="text-center px-4 mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-sasta-heading/80">
            <span>New Collection</span>
            <span className="h-3 w-px bg-sasta-heading/35" aria-hidden="true" />
            <span>Everyday Luxury</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-sasta-heading mt-2">
            On The Boutique Rail
          </h2>
        </div>

        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 sm:gap-5 sm:px-6 lg:grid-cols-4 lg:px-8">
          {boutiqueLooks.map((look) => (
            <Link
              key={look.image}
              to="/shop"
              aria-label={`Shop ${look.name}`}
              className="group relative block overflow-hidden bg-white"
            >
              <img
                src={look.image}
                alt={look.alt}
                loading="lazy"
                className="aspect-[3/4] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-3 pb-3 pt-10 font-serif text-sm text-white sm:px-5 sm:pb-5 sm:text-lg">
                {look.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

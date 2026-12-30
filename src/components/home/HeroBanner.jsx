import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import heroImages from '../../data/heroImages.json';
import MagneticButton from '../common/MagneticButton';

export default function HeroBanner() {
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % heroImages.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="overflow-hidden bg-white">
      <div className="relative isolate flex w-full aspect-[8/3] min-h-[200px] sm:min-h-0 max-h-[600px] flex-col items-center justify-end px-4 pb-5 sm:pb-8">
        <img
          src={heroImages[activeImage]}
          alt={`Sasta Bazaar collection banner ${activeImage + 1}`}
          className="absolute inset-0 h-full w-full object-cover object-center"
          style={{ imageRendering: '-webkit-optimize-contrast' }}
          fetchPriority="high"
        />
        {activeImage === 0 && (
          <div className="relative z-20 flex w-full max-w-3xl flex-col items-center justify-end text-center">
            <div className="space-y-2 sm:space-y-3">
              <h2 className="font-serif text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
                Elegance in Every Drape
              </h2>
              <p className="text-xs font-medium text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)] sm:text-lg">
                Timeless embroidered ensembles crafted for everyday luxury
              </p>
              <div className="pt-1">
                <MagneticButton
                  as={Link}
                  to="/shop"
                  className="inline-flex min-h-10 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-6 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
                >
                  Explore Collection
                </MagneticButton>
              </div>
            </div>
          </div>
        )}
        {activeImage === 1 && (
          <div className="relative z-20 flex w-full max-w-3xl flex-col items-center justify-end text-center">
            <div className="space-y-2 sm:space-y-3">
              <h2 className="font-serif text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
                Wrapped in Grace
              </h2>
              <p className="text-xs font-medium text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)] sm:text-lg">
                Beautiful hijabs for every day
              </p>
              <div className="pt-1">
                <MagneticButton
                  as={Link}
                  to="/womens-hijab"
                  className="inline-flex min-h-10 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-6 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
                >
                  Explore Hijabs
                </MagneticButton>
              </div>
            </div>
          </div>
        )}
        {activeImage === 2 && (
          <div className="relative z-20 flex w-full max-w-3xl flex-col items-center justify-end text-center">
            <div className="space-y-2 sm:space-y-3">
              <h2 className="font-serif text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
                The Kidswear Edit
              </h2>
              <p className="text-xs font-medium text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)] sm:text-lg">
                Dress her up in happiness
              </p>
              <div className="pt-1">
                <MagneticButton
                  as={Link}
                  to="/collection/kids-collection"
                  className="inline-flex min-h-10 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-6 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
                >
                  Shop Kids
                </MagneticButton>
              </div>
            </div>
          </div>
        )}
        {activeImage === 3 && (
          <div className="relative z-20 flex w-full max-w-3xl flex-col items-center justify-end text-center">
            <div className="space-y-2 sm:space-y-3">
              <h2 className="font-serif text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
                Feel Beautiful. Feel Like You
              </h2>
              <p className="text-xs font-medium text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)] sm:text-lg">
                Graceful silhouettes made for every celebration
              </p>
              <div className="pt-1">
                <MagneticButton
                  as={Link}
                  to="/shop"
                  className="inline-flex min-h-10 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-6 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
                >
                  Shop Now
                </MagneticButton>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-center gap-2 py-3" aria-label="Choose a banner">
        {heroImages.map((image, index) => (
          <button
            key={image}
            type="button"
            aria-label={`Show banner ${index + 1}`}
            aria-pressed={activeImage === index}
            onClick={() => setActiveImage(index)}
            className={`h-2.5 w-2.5 rounded-full transition-all ${
              activeImage === index ? 'bg-[#1b2340] scale-110' : 'bg-[#1b2340]/25 hover:bg-[#c9981a]'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

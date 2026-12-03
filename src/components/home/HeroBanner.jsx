import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import heroImages from '../../data/heroImages.json';

export default function HeroBanner() {
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % heroImages.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="overflow-hidden bg-[#fff7dc]">
      <div className="relative isolate mx-auto flex h-[min(47.5vw,912px)] min-h-[440px] max-h-[912px] max-w-[1920px] flex-col items-center justify-center px-4">
        <img
          src={heroImages[activeImage]}
          alt={`Sasta Bazaar collection banner ${activeImage + 1}`}
          className="absolute inset-0 h-full w-full object-cover object-center"
          fetchPriority="high"
        />
        {activeImage === 0 && (
          <>
            <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/55 via-black/20 to-transparent sm:from-black/45" />
            <div className="relative z-20 flex w-full max-w-6xl flex-col items-start justify-center px-2 sm:px-6">
              <div className="max-w-md space-y-4 sm:space-y-5">
                <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
                  Elegance in Every Drape
                </h2>
                <div>
                  <Link
                    to="/shop"
                    className="inline-flex min-h-11 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-7 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
                  >
                    Explore Collection
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
        {activeImage === 1 && (
          <>
            <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/60 via-black/20 to-transparent sm:bg-gradient-to-r sm:from-black/55 sm:via-black/20 sm:to-transparent" />
            <div className="relative z-20 flex w-full max-w-6xl flex-col items-start justify-end pb-6 px-2 sm:justify-center sm:pb-0 sm:px-6">
              <div className="max-w-md space-y-3 sm:space-y-4">
                <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
                  Wrapped in Grace
                </h1>
                <p className="text-sm font-medium text-white/95 drop-shadow-xs sm:text-lg">
                  Beautiful hijabs for every day
                </p>
                <div className="pt-1">
                  <Link
                    to="/womens-hijab"
                    className="inline-flex min-h-11 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-7 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
                  >
                    Explore Hijabs
                  </Link>
                </div>
              </div>
            </div>
          </>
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
            className={`h-2.5 rounded-full transition-all ${
              activeImage === index ? 'w-7 bg-[#1b2340]' : 'w-2.5 bg-[#1b2340]/25 hover:bg-[#c9981a]'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

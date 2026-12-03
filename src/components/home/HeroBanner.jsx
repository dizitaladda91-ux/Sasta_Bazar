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
          <div className="relative z-20 flex w-full max-w-3xl flex-col items-center justify-center px-4 text-center">
            <div className="space-y-4 rounded-2xl bg-black/35 px-6 py-5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-[2px] sm:space-y-5 sm:px-10 sm:py-7">
              <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-6xl">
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
        )}
        {activeImage === 1 && (
          <div className="relative z-20 flex w-full max-w-3xl flex-col items-center justify-center px-4 text-center">
            <div className="space-y-3 rounded-2xl bg-black/35 px-6 py-5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-[2px] sm:space-y-4 sm:px-10 sm:py-7">
              <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-6xl">
                Wrapped in Grace
              </h1>
              <p className="text-sm font-medium text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] sm:text-lg">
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

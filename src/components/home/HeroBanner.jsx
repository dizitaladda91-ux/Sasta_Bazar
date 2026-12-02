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
      <div className="relative isolate mx-auto flex h-[min(47.5vw,912px)] min-h-[440px] max-h-[912px] max-w-[1920px] flex-col items-center justify-end pb-6 px-4">
        <img
          src={heroImages[activeImage]}
          alt={`Sasta Bazaar collection banner ${activeImage + 1}`}
          className="absolute inset-0 h-full w-full object-cover object-center"
          fetchPriority="high"
        />
        <div className="relative z-20 flex flex-col items-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Link
              to="/shop"
              className="inline-flex min-h-11 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-7 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] transition-colors hover:bg-[#FFF3C4] sm:min-h-12 sm:px-8 sm:text-sm"
            >
              Shop Now
            </Link>
            <Link
              to="/collection/lehenga-choli"
              className="inline-flex min-h-11 items-center justify-center border border-white bg-black/35 px-7 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#302719] sm:min-h-12 sm:px-8 sm:text-sm"
            >
              Explore Now
            </Link>
          </div>
          <div className="flex justify-center gap-2" aria-label="Choose a banner">
            {heroImages.map((image, index) => (
              <button
                key={image}
                type="button"
                aria-label={`Show banner ${index + 1}`}
                aria-pressed={activeImage === index}
                onClick={() => setActiveImage(index)}
                className={`h-2.5 rounded-full transition-all shadow-xs ${
                  activeImage === index ? 'w-7 bg-white' : 'w-2.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

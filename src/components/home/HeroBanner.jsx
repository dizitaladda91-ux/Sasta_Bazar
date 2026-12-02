import React, { useEffect, useState } from 'react';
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
      <div className="relative isolate mx-auto flex h-[min(47.5vw,912px)] min-h-[440px] max-h-[912px] max-w-[1920px] items-end justify-center pb-6">
        <img
          src={heroImages[activeImage]}
          alt={`Sasta Bazaar collection banner ${activeImage + 1}`}
          className="absolute inset-0 h-full w-full object-cover object-center"
          fetchPriority="high"
        />
        <div className="relative z-20 flex justify-center gap-2" aria-label="Choose a banner">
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
    </section>
  );
}

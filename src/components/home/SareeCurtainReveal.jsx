import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronsDown } from 'lucide-react';

const CURTAIN_IMAGE = '/curtain-yellow-saree.jpg';

/**
 * Full-screen Yellow Draped Saree Curtain Reveal:
 * Covers the storefront on arrival and parts smoothly like luxury boutique curtains
 * as soon as the user scrolls, swipes, or taps.
 */
export default function SareeCurtainReveal() {
  const [phase, setPhase] = useState('closed'); // 'closed' | 'opening' | 'done'
  const touchStartYRef = useRef(null);
  const openingTimerRef = useRef(null);

  const openCurtain = useCallback(() => {
    setPhase((current) => {
      if (current !== 'closed') return current;
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem('sb_saree_curtain_seen', '1');
        } catch {
          // Ignore storage errors
        }
      }
      openingTimerRef.current = window.setTimeout(() => {
        setPhase('done');
      }, 950);
      return 'opening';
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    // Skip if already unveiled in this tab session or user prefers reduced motion
    try {
      if (
        window.sessionStorage.getItem('sb_saree_curtain_seen') === '1' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        window.scrollY > 20
      ) {
        setPhase('done');
        return undefined;
      }
    } catch {
      // Proceed with curtain
    }

    const handleWheel = (event) => {
      if (event.deltaY > 4) {
        event.preventDefault();
        openCurtain();
      }
    };

    const handleTouchStart = (event) => {
      if (event.touches?.[0]) {
        touchStartYRef.current = event.touches[0].clientY;
      }
    };

    const handleTouchMove = (event) => {
      if (touchStartYRef.current === null || !event.touches?.[0]) return;
      const deltaY = touchStartYRef.current - event.touches[0].clientY;
      if (deltaY > 12) {
        openCurtain();
      }
    };

    const handleKeyDown = (event) => {
      if (['ArrowDown', 'PageDown', ' ', 'Enter', 'Escape'].includes(event.key)) {
        event.preventDefault();
        openCurtain();
      }
    };

    const handleScroll = () => {
      if (window.scrollY > 4) {
        openCurtain();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
      if (openingTimerRef.current) window.clearTimeout(openingTimerRef.current);
    };
  }, [openCurtain]);

  if (phase === 'done') return null;

  const isOpening = phase === 'opening';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SASTA BAZAAR Welcome Curtain"
      onClick={openCurtain}
      className={`fixed inset-0 z-50 overflow-hidden select-none cursor-pointer transition-opacity duration-500 ${
        isOpening ? 'pointer-events-none' : ''
      }`}
    >
      {/* Left Yellow Draped Saree Curtain Panel */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 overflow-hidden transition-transform duration-[920ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpening ? '-translate-x-full' : 'translate-x-0'
        }`}
      >
        <img
          src={CURTAIN_IMAGE}
          alt=""
          className="h-full w-[200%] max-w-none object-cover object-left"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#3a2605]/45 via-[#c58f17]/15 to-[#3a2605]/35" />
        {/* Gold Zari inner seam edge */}
        <div className="absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-[#f8e29b]/40 via-[#d4af37] to-[#f8e29b]/40 shadow-[0_0_20px_rgba(212,175,55,0.65)]" />
      </div>

      {/* Right Yellow Draped Saree Curtain Panel (Mirrored fold for symmetrical drape) */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 overflow-hidden transition-transform duration-[920ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpening ? 'translate-x-full' : 'translate-x-0'
        }`}
      >
        <img
          src={CURTAIN_IMAGE}
          alt=""
          className="h-full w-[200%] max-w-none -translate-x-1/2 object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#3a2605]/45 via-[#c58f17]/15 to-[#3a2605]/35" />
        {/* Gold Zari inner seam edge */}
        <div className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-[#f8e29b]/40 via-[#d4af37] to-[#f8e29b]/40 shadow-[0_0_20px_rgba(212,175,55,0.65)]" />
      </div>

      {/* Center Luxury Brand Crest & Scroll Prompt */}
      <div
        className={`relative z-10 flex h-full flex-col items-center justify-between px-6 py-12 text-center transition-all duration-500 ${
          isOpening ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className="rounded-full border border-[#f5dfa0]/50 bg-[#231704]/45 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.35em] text-[#fcebb6] backdrop-blur-sm">
          Everyday Luxury
        </div>

        <div className="max-w-lg rounded-2xl border border-[#f5dfa0]/35 bg-[#231704]/45 px-8 py-7 shadow-[0_24px_60px_rgba(0,0,0,0.4)] backdrop-blur-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#f6d983]">
            Welcome to
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold tracking-wide text-[#FFF8DC] sm:text-5xl">
            SASTA BAZAAR
          </h2>
          <p className="mt-2 text-xs font-medium tracking-wider text-[#f8e9be] sm:text-sm">
            Handpicked Indian &amp; Pakistani Ethnic Couture
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openCurtain();
          }}
          className="group inline-flex flex-col items-center gap-2 rounded-full border border-[#f5dfa0]/45 bg-[#231704]/55 px-6 py-3 text-xs font-bold uppercase tracking-[0.22em] text-[#FFF8DC] backdrop-blur-sm transition-colors hover:bg-[#231704]/75"
        >
          <span>Scroll to Unveil</span>
          <ChevronsDown className="h-4 w-4 text-[#f6d983] animate-bounce" />
        </button>
      </div>
    </div>
  );
}

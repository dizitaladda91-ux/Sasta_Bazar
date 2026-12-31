import { useEffect, useRef } from 'react';

const FALLBACK_IMG = '/product-placeholder.svg';

/**
 * Global Fly-to-Bag animation layer:
 * Listens for `sb:fly-to-bag` events dispatched when any product is added to cart,
 * and animates the product thumbnail in a curved arc into the Header Shopping Bag icon.
 */
export default function FlyToBagLayer() {
  const lastPointerRef = useRef({ x: 0, y: 0, time: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const recordPointer = (event) => {
      lastPointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        time: Date.now()
      };
    };

    const handleFly = (event) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.dispatchEvent(new CustomEvent('sb:fly-to-bag-landed'));
        return;
      }

      const bagTarget = document.querySelector('[data-cart-bag-target="true"]');
      if (!bagTarget) return;

      const bagRect = bagTarget.getBoundingClientRect();
      const targetX = bagRect.left + bagRect.width / 2;
      const targetY = bagRect.top + bagRect.height / 2;

      const detail = event.detail || {};
      let startX = detail.x;
      let startY = detail.y;

      if (startX == null || startY == null) {
        const recentPointer = Date.now() - lastPointerRef.current.time < 2200;
        if (recentPointer && lastPointerRef.current.x > 0) {
          startX = lastPointerRef.current.x;
          startY = lastPointerRef.current.y;
        } else if (document.activeElement && document.activeElement !== document.body) {
          const activeRect = document.activeElement.getBoundingClientRect();
          startX = activeRect.left + activeRect.width / 2;
          startY = activeRect.top + activeRect.height / 2;
        } else {
          startX = window.innerWidth / 2;
          startY = window.innerHeight / 2;
        }
      }

      const flyer = document.createElement('div');
      flyer.setAttribute('aria-hidden', 'true');
      flyer.style.position = 'fixed';
      flyer.style.left = `${startX - 28}px`;
      flyer.style.top = `${startY - 36}px`;
      flyer.style.width = '56px';
      flyer.style.height = '72px';
      flyer.style.zIndex = '120';
      flyer.style.pointerEvents = 'none';
      flyer.style.borderRadius = '12px';
      flyer.style.overflow = 'hidden';
      flyer.style.backgroundColor = '#faf6ee';
      flyer.style.border = '2px solid #B8862B';
      flyer.style.boxShadow = '0 14px 32px rgba(27, 35, 64, 0.28)';

      const img = document.createElement('img');
      img.src = detail.image || FALLBACK_IMG;
      img.alt = '';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      flyer.appendChild(img);

      document.body.appendChild(flyer);

      const dx = targetX - startX;
      const dy = targetY - startY;
      const arcLift = Math.min(140, Math.max(60, Math.abs(dx) * 0.22));
      const midX = dx * 0.52;
      const midY = Math.min(dy * 0.45, dy) - arcLift;

      if (typeof flyer.animate !== 'function') {
        flyer.remove();
        window.dispatchEvent(new CustomEvent('sb:fly-to-bag-landed'));
        return;
      }

      const animation = flyer.animate(
        [
          {
            transform: 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)',
            opacity: 0.98
          },
          {
            transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.78) rotate(-8deg)`,
            opacity: 0.95,
            offset: 0.55
          },
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.2) rotate(10deg)`,
            opacity: 0.2
          }
        ],
        {
          duration: 680,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards'
        }
      );

      animation.onfinish = () => {
        flyer.remove();
        window.dispatchEvent(new CustomEvent('sb:fly-to-bag-landed'));
      };
      animation.oncancel = () => {
        flyer.remove();
      };
    };

    window.addEventListener('pointerdown', recordPointer, { passive: true, capture: true });
    window.addEventListener('sb:fly-to-bag', handleFly);
    return () => {
      window.removeEventListener('pointerdown', recordPointer, { capture: true });
      window.removeEventListener('sb:fly-to-bag', handleFly);
    };
  }, []);

  return null;
}

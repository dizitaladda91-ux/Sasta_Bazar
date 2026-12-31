import { useEffect, useRef } from 'react';

const FALLBACK_IMG = '/product-placeholder.svg';

function buildSastaBazaarBagNode() {
  const wrap = document.createElement('div');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.position = 'fixed';
  wrap.style.left = '50%';
  wrap.style.bottom = '40px';
  wrap.style.width = '148px';
  wrap.style.height = '184px';
  wrap.style.marginLeft = '-74px';
  wrap.style.zIndex = '120';
  wrap.style.pointerEvents = 'none';
  wrap.style.transformOrigin = 'center bottom';

  // Back interior & handles (z-index 1 — clothes drop in front of this, behind front face)
  const back = document.createElement('div');
  back.style.position = 'absolute';
  back.style.inset = '0';
  back.style.zIndex = '1';
  back.innerHTML = `
    <svg viewBox="0 0 148 184" width="148" height="184" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Back Handle -->
      <path d="M50 48 C50 18, 98 18, 98 48" stroke="#9A7220" stroke-width="4.5" stroke-linecap="round" fill="none"/>
      <!-- Bag Interior Shadow -->
      <path d="M18 48 L130 48 L138 172 C138 177, 134 180, 129 180 L19 180 C14 180, 10 177, 10 172 Z" fill="#D5BE8A" stroke="#B8862B" stroke-width="1.5"/>
      <!-- Inner Dark Mouth -->
      <path d="M22 48 L126 48 L123 64 L25 64 Z" fill="#4A3818" opacity="0.72"/>
    </svg>
  `;

  // Front face of the SASTA BAZAAR shopping bag (z-index 3 — clothes pass BEHIND this!)
  const front = document.createElement('div');
  front.style.position = 'absolute';
  front.style.inset = '0';
  front.style.zIndex = '3';
  front.innerHTML = `
    <svg viewBox="0 0 148 184" width="148" height="184" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sbBagGrad" x1="0" y1="48" x2="148" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFDF5"/>
          <stop offset="60%" stop-color="#FFF6DA"/>
          <stop offset="100%" stop-color="#F2E1B3"/>
        </linearGradient>
      </defs>
      <!-- Front Body -->
      <path d="M14 54 L134 54 L140 172 C140 178, 135 182, 129 182 L19 182 C13 182, 8 178, 8 172 Z" fill="url(#sbBagGrad)" stroke="#B8862B" stroke-width="2"/>
      <!-- Top Gold Cuff -->
      <path d="M14 54 L134 54 L135 66 L13 66 Z" fill="#B8862B" opacity="0.16"/>
      <line x1="14" y1="66" x2="134" y2="66" stroke="#B8862B" stroke-width="1.2" opacity="0.65"/>
      <!-- Side Gusset Shading -->
      <path d="M126 54 L134 54 L140 172 C140 177, 136 181, 131 182 L127 182 Z" fill="#D4B26A" opacity="0.28"/>
      <!-- Front Rope Handle -->
      <path d="M46 56 C46 22, 102 22, 102 56" stroke="#B8862B" stroke-width="5" stroke-linecap="round" fill="none"/>
      <circle cx="46" cy="59" r="3.5" fill="#1B2340" stroke="#B8862B" stroke-width="1.2"/>
      <circle cx="102" cy="59" r="3.5" fill="#1B2340" stroke="#B8862B" stroke-width="1.2"/>
      <!-- Brand Crest & SASTA BAZAAR Wordmark -->
      <rect x="26" y="88" width="96" height="58" rx="6" fill="#FFFFFF" fill-opacity="0.72" stroke="#B8862B" stroke-opacity="0.55" stroke-width="1"/>
      <text x="74" y="111" text-anchor="middle" fill="#1B2340" font-family="Georgia, serif" font-size="11.5" font-weight="700" letter-spacing="1.2">SASTA</text>
      <text x="74" y="126" text-anchor="middle" fill="#1B2340" font-family="Georgia, serif" font-size="11.5" font-weight="700" letter-spacing="1.2">BAZAAR</text>
      <text x="74" y="138" text-anchor="middle" fill="#9A7220" font-family="sans-serif" font-size="6" font-weight="700" letter-spacing="1.8">EVERYDAY LUXURY</text>
    </svg>
  `;

  wrap.appendChild(back);
  wrap.appendChild(front);
  return wrap;
}

/**
 * Global SASTA BAZAAR Shopping Bag Add-to-Cart Animation:
 * 1. A branded SASTA BAZAAR shopping bag pops up cleanly.
 * 2. The added garment thumbnail arcs into the open mouth of the bag (behind the front face).
 * 3. The bag catches the item with a squish/bounce, then glides into the Header Cart icon.
 */
export default function FlyToBagLayer() {
  const lastPointerRef = useRef({ x: 0, y: 0, time: 0 });
  const activeCleanupRef = useRef(null);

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

      if (typeof activeCleanupRef.current === 'function') {
        activeCleanupRef.current();
      }

      const bagTarget = document.querySelector('[data-cart-bag-target="true"]');
      if (!bagTarget) return;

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

      // 1. Mount the branded SASTA BAZAAR bag at bottom-center
      const bagNode = buildSastaBazaarBagNode();
      document.body.appendChild(bagNode);

      const bagRect = bagNode.getBoundingClientRect();
      const bagMouthX = bagRect.left + bagRect.width / 2;
      const bagMouthY = bagRect.top + 48;

      // 2. Mount the flying garment card inside the bag's wrapper? No, fixed at z-index 120
      //    so we place it between bagNode's back (z:1) and front (z:3) by using bagNode's coordinate space!
      const garment = document.createElement('div');
      garment.setAttribute('aria-hidden', 'true');
      garment.style.position = 'absolute';
      garment.style.width = '58px';
      garment.style.height = '74px';
      garment.style.left = '50%';
      garment.style.top = '50%';
      garment.style.marginLeft = '-29px';
      garment.style.marginTop = '-37px';
      garment.style.zIndex = '2'; // Behind front face (z:3), in front of back mouth (z:1)
      garment.style.borderRadius = '10px';
      garment.style.overflow = 'hidden';
      garment.style.backgroundColor = '#ffffff';
      garment.style.border = '2px solid #B8862B';
      garment.style.boxShadow = '0 12px 26px rgba(27, 35, 64, 0.28)';

      const img = document.createElement('img');
      img.src = detail.image || FALLBACK_IMG;
      img.alt = '';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      garment.appendChild(img);
      bagNode.appendChild(garment);

      // Compute garment start offset relative to bag center
      const bagCenterX = bagRect.left + bagRect.width / 2;
      const bagCenterY = bagRect.top + bagRect.height / 2;
      const relStartX = startX - bagCenterX;
      const relStartY = startY - bagCenterY;
      const relMouthY = bagMouthY - bagCenterY - 34;
      const relInsideY = bagMouthY - bagCenterY + 26;

      let cleaned = false;
      const timers = [];

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        timers.forEach((id) => window.clearTimeout(id));
        bagNode.remove();
        if (activeCleanupRef.current === cleanup) {
          activeCleanupRef.current = null;
        }
      };
      activeCleanupRef.current = cleanup;

      if (typeof bagNode.animate !== 'function' || typeof garment.animate !== 'function') {
        cleanup();
        window.dispatchEvent(new CustomEvent('sb:fly-to-bag-landed'));
        return;
      }

      // Pop in the SASTA BAZAAR bag
      bagNode.animate(
        [
          { transform: 'translate3d(0, 40px, 0) scale(0.7)', opacity: 0 },
          { transform: 'translate3d(0, -6px, 0) scale(1.04)', opacity: 1, offset: 0.72 },
          { transform: 'translate3d(0, 0px, 0) scale(1)', opacity: 1 }
        ],
        {
          duration: 280,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards'
        }
      );

      // Arc the dress from the clicked button OVER the bag mouth and DROP inside
      garment.animate(
        [
          {
            transform: `translate3d(${relStartX}px, ${relStartY}px, 0) scale(1.05) rotate(0deg)`,
            opacity: 1
          },
          {
            transform: `translate3d(${relStartX * 0.28}px, ${Math.min(relStartY * 0.35, relMouthY) - 65}px, 0) scale(0.95) rotate(-7deg)`,
            opacity: 1,
            offset: 0.45
          },
          {
            transform: `translate3d(0px, ${relMouthY}px, 0) scale(0.86) rotate(4deg)`,
            opacity: 1,
            offset: 0.74
          },
          {
            transform: `translate3d(0px, ${relInsideY}px, 0) scale(0.72) rotate(0deg)`,
            opacity: 0.15
          }
        ],
        {
          duration: 660,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards'
        }
      );

      // When clothes land inside the bag (~650ms): squish/bounce bag, then glide to Header Cart
      const catchTimer = window.setTimeout(() => {
        if (cleaned) return;
        bagNode.animate(
          [
            { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
            { transform: 'translate3d(0, 4px, 0) scale(1.08, 0.91)', offset: 0.4 },
            { transform: 'translate3d(0, -4px, 0) scale(0.98, 1.03)', offset: 0.75 },
            { transform: 'translate3d(0, 0, 0) scale(1, 1)' }
          ],
          {
            duration: 280,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
          }
        );

        const targetRect = bagTarget.getBoundingClientRect();
        const targetX = targetRect.left + targetRect.width / 2;
        const targetY = targetRect.top + targetRect.height / 2;
        const dx = targetX - bagCenterX;
        const dy = targetY - bagCenterY;

        const glideTimer = window.setTimeout(() => {
          if (cleaned) return;
          const glide = bagNode.animate(
            [
              { transform: 'translate3d(0px, 0px, 0) scale(1)', opacity: 1 },
              { transform: `translate3d(${dx * 0.55}px, ${dy * 0.55 - 30}px, 0) scale(0.45)`, opacity: 0.9, offset: 0.55 },
              { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.14)`, opacity: 0.1 }
            ],
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'forwards'
            }
          );
          glide.onfinish = () => {
            cleanup();
            window.dispatchEvent(new CustomEvent('sb:fly-to-bag-landed'));
          };
          glide.oncancel = cleanup;
        }, 240);
        timers.push(glideTimer);
      }, 640);

      timers.push(catchTimer);
    };

    window.addEventListener('pointerdown', recordPointer, { passive: true, capture: true });
    window.addEventListener('sb:fly-to-bag', handleFly);
    return () => {
      window.removeEventListener('pointerdown', recordPointer, { capture: true });
      window.removeEventListener('sb:fly-to-bag', handleFly);
      if (typeof activeCleanupRef.current === 'function') {
        activeCleanupRef.current();
      }
    };
  }, []);

  return null;
}

import { useEffect, useRef } from 'react';

const FALLBACK_IMG = '/product-placeholder.svg';
const BAG_IMG = '/sasta-bazar-bag.png';

function buildSastaBazaarBagNode() {
  const wrap = document.createElement('div');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.position = 'fixed';
  wrap.style.left = '50%';
  wrap.style.bottom = '36px';
  wrap.style.width = '164px';
  wrap.style.height = '204px';
  wrap.style.marginLeft = '-82px';
  wrap.style.zIndex = '120';
  wrap.style.pointerEvents = 'none';
  wrap.style.transformOrigin = 'center bottom';
  wrap.style.filter = 'drop-shadow(0 18px 30px rgba(35, 20, 24, 0.28))';

  // Back top slice (handles + open mouth behind the dropping clothes, z-index 1)
  const backImg = document.createElement('img');
  backImg.src = BAG_IMG;
  backImg.alt = '';
  backImg.style.position = 'absolute';
  backImg.style.inset = '0';
  backImg.style.width = '100%';
  backImg.style.height = '100%';
  backImg.style.objectFit = 'contain';
  backImg.style.zIndex = '1';
  backImg.style.clipPath = 'inset(0 0 68% 0)';

  // Front bag body (from the front paper rim downward, z-index 3 — clothes drop BEHIND this!)
  const frontImg = document.createElement('img');
  frontImg.src = BAG_IMG;
  frontImg.alt = '';
  frontImg.style.position = 'absolute';
  frontImg.style.inset = '0';
  frontImg.style.width = '100%';
  frontImg.style.height = '100%';
  frontImg.style.objectFit = 'contain';
  frontImg.style.zIndex = '3';
  frontImg.style.clipPath = 'inset(30% 0 0 0)';

  wrap.appendChild(backImg);
  wrap.appendChild(frontImg);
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

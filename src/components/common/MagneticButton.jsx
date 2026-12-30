import React, { useRef, useState } from 'react';

/**
 * Reusable magnetic button/link wrapper that subtly pulls toward the cursor on hover
 * and springs back smoothly on leave. Automatically disables for touch & reduced motion.
 */
export default function MagneticButton({
  as: Component = 'button',
  children,
  className = '',
  strength = 0.26,
  maxOffset = 10,
  disabled = false,
  onMouseMove,
  onMouseLeave,
  style,
  ...props
}) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (event) => {
    onMouseMove?.(event);
    if (disabled) return;
    if (typeof window !== 'undefined') {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (window.matchMedia('(pointer: coarse)').matches) return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const x = Math.max(-maxOffset, Math.min(maxOffset, dx * strength));
    const y = Math.max(-maxOffset, Math.min(maxOffset, dy * strength));
    setOffset({ x, y, active: true });
  };

  const handleMouseLeave = (event) => {
    onMouseLeave?.(event);
    setOffset({ x: 0, y: 0, active: false });
  };

  const magneticStyle = {
    ...style,
    transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
    transition: offset.active
      ? 'transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)'
      : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
    willChange: offset.active ? 'transform' : 'auto'
  };

  return (
    <Component
      ref={ref}
      disabled={Component === 'button' ? disabled : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={magneticStyle}
      className={className}
      {...props}
    >
      {children}
    </Component>
  );
}

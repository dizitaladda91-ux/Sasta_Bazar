import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

/**
 * Hold-to-Confirm button:
 * Requires pressing and holding (pointer or Space/Enter key) for `holdDuration` ms
 * to trigger `onConfirm()`, preventing accidental destructive actions without native alerts.
 */
export default function HoldToConfirmButton({
  onConfirm,
  children,
  holdingLabel = 'Hold...',
  confirmedLabel = 'Done',
  holdDuration = 1000,
  fillClassName = 'bg-red-600/20',
  className = '',
  disabled = false,
  title,
  ...props
}) {
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const rafRef = useRef(null);
  const startTimeRef = useRef(0);
  const completedRef = useRef(false);

  const stopHold = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsHolding(false);
    if (!completedRef.current) {
      setProgress(0);
    }
  };

  useEffect(() => () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
  }, []);

  const startHold = () => {
    if (disabled || isConfirmed || isHolding) return;
    completedRef.current = false;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / holdDuration) * 100);
      setProgress(pct);

      if (pct >= 100) {
        completedRef.current = true;
        setIsHolding(false);
        setIsConfirmed(true);
        Promise.resolve(onConfirm?.()).finally(() => {
          window.setTimeout(() => {
            setIsConfirmed(false);
            setProgress(0);
          }, 800);
        });
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const handleKeyDown = (event) => {
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      event.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      stopHold();
    }
  };

  return (
    <button
      type="button"
      disabled={disabled}
      title={title || 'Press and hold to confirm'}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startHold();
      }}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={stopHold}
      aria-label={title || 'Hold to confirm'}
      className={`relative overflow-hidden select-none touch-none transition-transform duration-150 ${
        isHolding ? 'scale-[0.97]' : ''
      } ${className}`}
      {...props}
    >
      {/* Smooth Hold Progress Fill */}
      <span
        aria-hidden="true"
        style={{ width: `${progress}%` }}
        className={`pointer-events-none absolute inset-y-0 left-0 ${fillClassName} ${
          isHolding ? '' : 'transition-[width] duration-200 ease-out'
        }`}
      />

      <span className="relative z-10 inline-flex items-center justify-center gap-1">
        {isConfirmed ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>{confirmedLabel}</span>
          </>
        ) : isHolding ? (
          <span>{holdingLabel}</span>
        ) : (
          children
        )}
      </span>
    </button>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import MagneticButton from './MagneticButton';

/**
 * Button-to-Progress component:
 * Transitions smoothly from an idle button into a filling progress bar + spinner,
 * then into a confirmed success state before resetting.
 * Supports both controlled `status` ('idle' | 'loading' | 'success') and
 * automatic micro-progress on click (`autoProgressDuration > 0`).
 */
export default function ProgressButton({
  children,
  loadingLabel = 'Processing...',
  successLabel = 'Done',
  status: controlledStatus,
  autoProgressDuration = 0,
  successDuration = 1400,
  magnetic = false,
  disabled = false,
  onClick,
  className = '',
  successClassName = 'bg-emerald-600 text-white hover:bg-emerald-700',
  type = 'button',
  ...props
}) {
  const [internalStatus, setInternalStatus] = useState('idle');
  const [progress, setProgress] = useState(0);
  const timersRef = useRef([]);

  const activeStatus = controlledStatus ?? internalStatus;
  const isLoading = activeStatus === 'loading';
  const isSuccess = activeStatus === 'success';

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (controlledStatus === undefined) return undefined;
    if (controlledStatus === 'loading') {
      setProgress(18);
      const t1 = window.setTimeout(() => setProgress(62), 180);
      const t2 = window.setTimeout(() => setProgress(86), 700);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    if (controlledStatus === 'success') {
      setProgress(100);
      return undefined;
    }
    setProgress(0);
    return undefined;
  }, [controlledStatus]);

  const handleClick = (event) => {
    if (disabled || isLoading) return;
    onClick?.(event);

    if (controlledStatus === undefined && autoProgressDuration > 0) {
      clearTimers();
      setInternalStatus('loading');
      setProgress(22);

      const tMid = window.setTimeout(() => setProgress(88), Math.round(autoProgressDuration * 0.45));
      const tDone = window.setTimeout(() => {
        setProgress(100);
        setInternalStatus('success');
      }, autoProgressDuration);
      const tReset = window.setTimeout(() => {
        setInternalStatus('idle');
        setProgress(0);
      }, autoProgressDuration + successDuration);

      timersRef.current = [tMid, tDone, tReset];
    }
  };

  const ButtonTag = magnetic ? MagneticButton : 'button';

  return (
    <ButtonTag
      type={type}
      disabled={disabled || isLoading}
      onClick={handleClick}
      aria-busy={isLoading}
      className={`relative overflow-hidden ${isSuccess && successClassName ? successClassName : ''} ${className}`}
      {...props}
    >
      {/* Filling Progress Bar Layer */}
      <span
        aria-hidden="true"
        style={{ width: `${progress}%` }}
        className={`pointer-events-none absolute inset-y-0 left-0 transition-[width,opacity] duration-300 ease-out ${
          isLoading
            ? 'bg-black/15 opacity-100'
            : isSuccess
              ? 'bg-white/15 opacity-100'
              : 'opacity-0'
        }`}
      />

      {/* Button Content */}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>{loadingLabel}</span>
          </>
        ) : isSuccess ? (
          <>
            <Check className="h-4 w-4 shrink-0" />
            <span>{successLabel}</span>
          </>
        ) : (
          children
        )}
      </span>
    </ButtonTag>
  );
}

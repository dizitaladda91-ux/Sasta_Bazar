import React from 'react';
import { LoaderCircle } from 'lucide-react';

export function InlineSpinner({ className = 'h-4 w-4' }) {
  return <LoaderCircle aria-hidden="true" className={`${className} animate-spin`} />;
}

export function ProductGridSkeleton({ count = 8, className = '' }) {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 ${className}`} aria-label="Loading products" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden border border-sasta-border/60 bg-white">
          <div className="aspect-[2/3] animate-pulse bg-neutral-200" />
          <div className="space-y-3 p-3">
            <div className="h-3 w-4/5 animate-pulse rounded bg-neutral-200" />
            <div className="h-3 w-2/5 animate-pulse rounded bg-neutral-200" />
            <div className="h-9 w-full animate-pulse rounded bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ContentSkeleton({ className = '' }) {
  return (
    <div className={`animate-pulse space-y-3 ${className}`} aria-label="Loading content" aria-busy="true">
      <div className="h-5 w-1/3 rounded bg-neutral-200" />
      <div className="h-3 w-full rounded bg-neutral-100" />
      <div className="h-3 w-5/6 rounded bg-neutral-100" />
    </div>
  );
}

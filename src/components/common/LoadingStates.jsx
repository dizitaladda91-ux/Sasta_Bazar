import React from 'react';
import { LoaderCircle } from 'lucide-react';

export function InlineSpinner({ className = 'h-4 w-4' }) {
  return <LoaderCircle aria-hidden="true" className={`${className} animate-spin`} />;
}

export function SkeletonHandoff({ loading, skeleton, children, className = '' }) {
  if (loading) {
    return <div className={className}>{skeleton}</div>;
  }
  return <div className={`animate-fade-in ${className}`}>{children}</div>;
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

export function StorefrontShellSkeleton() {
  return (
    <div className="min-h-screen bg-white" aria-label="Loading Sasta Bazaar" aria-busy="true">
      {/* Announcement Bar Skeleton */}
      <div className="h-9 w-full bg-[#e9d7c4]/70 animate-pulse" />
      {/* Header Skeleton */}
      <div className="border-b border-sasta-border/50 bg-[#faf7f2] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4">
          <div className="h-10 w-24 rounded bg-neutral-200 animate-pulse" />
          <div className="hidden lg:flex items-center gap-6">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-3.5 w-20 rounded bg-neutral-200 animate-pulse" />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-neutral-200 animate-pulse" />
            <div className="h-8 w-8 rounded-full bg-neutral-200 animate-pulse" />
            <div className="h-8 w-8 rounded-full bg-neutral-200 animate-pulse" />
          </div>
        </div>
      </div>
      {/* Hero Banner Skeleton */}
      <div className="w-full aspect-[8/3] min-h-[200px] max-h-[600px] bg-neutral-100 animate-pulse" />
      {/* Section Grid Skeleton */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <div className="mx-auto h-7 w-64 rounded bg-neutral-200 animate-pulse" />
        <ProductGridSkeleton count={4} />
      </div>
    </div>
  );
}

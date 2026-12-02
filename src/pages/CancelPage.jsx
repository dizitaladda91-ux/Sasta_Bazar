import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, XCircle } from 'lucide-react';

export default function CancelPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || '';

  useEffect(() => {
    document.title = 'Payment Cancelled | SASTA BAZAAR - Everyday Luxury';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-white min-h-[75vh] py-12 sm:py-20 px-4">
      <div className="max-w-lg mx-auto text-center p-8 sm:p-10 bg-sasta-yellow-cream/40 rounded-2xl border border-sasta-border shadow-xs space-y-5 animate-fade-in">
        <XCircle className="w-16 h-16 text-amber-600 mx-auto" />
        <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block">
          Checkout Cancelled
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sasta-heading">
          Payment Was Not Completed
        </h1>
        <p className="text-xs sm:text-sm text-sasta-body leading-relaxed">
          No charges were made to your card. Your items are still saved in your shopping bag if you&apos;d like to try again or choose Cash on Delivery.
        </p>

        {orderId && (
          <p className="text-xs text-sasta-muted">
            Cancelled Reference: <span className="font-mono font-semibold text-sasta-heading">{orderId}</span>
          </p>
        )}

        <div className="pt-2 flex flex-col gap-2.5">
          <Link
            to="/cart"
            className="w-full inline-flex items-center justify-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider py-3.5 rounded-md shadow-xs transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Bag &amp; Retry</span>
          </Link>
          <Link
            to="/shop"
            className="w-full inline-flex items-center justify-center gap-2 border border-sasta-border bg-white hover:bg-sasta-yellow-cream text-sasta-heading text-xs font-bold uppercase tracking-wider py-3.5 rounded-md shadow-xs transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

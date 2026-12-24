import React, { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, ShoppingBag, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { trackPurchase } from '../utils/analytics';

export default function SuccessPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || '';
  const sessionId = searchParams.get('session_id') || '';
  const { clearCart } = useCart();
  const didClearRef = useRef(false);

  useEffect(() => {
    document.title = 'Order Confirmed | SASTA BAZAAR - Everyday Luxury';
    window.scrollTo(0, 0);
    if (!didClearRef.current) {
      didClearRef.current = true;
      clearCart();
    }
  }, [clearCart]);

  useEffect(() => {
    const resolvedOrderId = orderId || sessionId;
    if (!resolvedOrderId) return;

    let total = 0;
    let items = [];
    try {
      const raw = window.sessionStorage.getItem('sb_last_checkout_snapshot');
      if (raw) {
        const parsed = JSON.parse(raw);
        total = Number(parsed?.total || 0);
        items = Array.isArray(parsed?.items) ? parsed.items : [];
        window.sessionStorage.removeItem('sb_last_checkout_snapshot');
      }
    } catch {
      // Ignore storage errors in private browsing.
    }

    trackPurchase({
      orderId: resolvedOrderId,
      total,
      items
    });
  }, [orderId, sessionId]);

  return (
    <div className="bg-white min-h-[75vh] py-12 sm:py-20 px-4">
      <div className="max-w-lg mx-auto text-center p-8 sm:p-10 bg-sasta-yellow-cream/60 rounded-2xl border border-sasta-border shadow-xs space-y-5 animate-fade-in">
        <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto" />
        <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block">
          Payment Received &bull; Sasta Bazaar Clothing
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sasta-heading">
          Thank You for Your Order!
        </h1>
        <p className="text-xs sm:text-sm text-sasta-body leading-relaxed">
          Your payment has been submitted securely via Stripe. Once confirmed by our payment system, your order will be prepared for fast tracked delivery.
        </p>

        {orderId && (
          <div className="p-4 bg-white rounded-xl border border-sasta-border text-xs space-y-1.5 text-left">
            <div className="flex justify-between items-center">
              <span className="text-sasta-muted">Order Reference:</span>
              <strong className="text-sasta-navy font-mono text-sm">{orderId}</strong>
            </div>
            {sessionId && (
              <div className="flex justify-between items-center gap-4">
                <span className="text-sasta-muted shrink-0">Stripe Session:</span>
                <span className="font-mono text-[11px] text-sasta-body truncate">{sessionId}</span>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 flex flex-col gap-2.5">
          {orderId && (
            <Link
              to={`/track-order?id=${encodeURIComponent(orderId)}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-sasta-navy hover:bg-sasta-navy-light text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-md shadow-xs transition-colors"
            >
              <Truck className="w-4 h-4" />
              <span>Track Live Order Status</span>
            </Link>
          )}
          <Link
            to="/shop"
            className="w-full inline-flex items-center justify-center gap-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider py-3.5 rounded-md shadow-xs transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

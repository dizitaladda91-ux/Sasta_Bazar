import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';

export default function WishlistDrawer({ pathname = '' }) {
  const {
    wishlistItems,
    wishlistCount,
    removeFromWishlist,
    isWishlistOpen,
    openWishlist,
    closeWishlist
  } = useWishlist();
  const { addToCart } = useCart();

  useEffect(() => {
    if (isWishlistOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isWishlistOpen]);

  const hideFloatingButton = pathname.startsWith('/admin') || pathname === '/wishlist';

  const handleMoveToCart = (item) => {
    if (item.available === false) return;
    addToCart({
      id: item.id,
      handle: item.handle,
      title: item.title,
      price: item.price,
      compareAtPrice: item.compareAtPrice,
      primaryImage: item.image,
      images: item.image ? [item.image] : [],
      available: item.available !== false,
      category: item.category
    });
    closeWishlist();
  };

  return (
    <>
      {/* Floating Wishlist Button */}
      {!hideFloatingButton && !isWishlistOpen && (
        <button
          type="button"
          onClick={openWishlist}
          aria-label={`Open wishlist (${wishlistCount} items)`}
          className="fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full border border-sasta-border bg-white/95 backdrop-blur-xs px-4 py-2.5 text-xs font-bold text-sasta-navy shadow-xl transition-all hover:scale-105 hover:border-sasta-gold hover:bg-sasta-yellow-cream"
        >
          <Heart className={`h-4 w-4 ${wishlistCount > 0 ? 'fill-red-500 text-red-500' : 'text-sasta-gold-dark'}`} />
          <span className="hidden sm:inline">Wishlist</span>
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sasta-navy px-1.5 text-[10px] font-bold text-white">
            {wishlistCount}
          </span>
        </button>
      )}

      {/* Slide-out Floating Wishlist Drawer */}
      {isWishlistOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={closeWishlist}
          />

          <div className="relative w-full max-w-md bg-white h-full shadow-drawer flex flex-col z-10 animate-fade-in">
            <div className="p-4 border-b border-sasta-border flex items-center justify-between bg-sasta-yellow-cream">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 fill-red-500 text-red-500" />
                <h3 className="font-serif font-bold text-lg text-sasta-heading">
                  My Wishlist ({wishlistCount})
                </h3>
              </div>
              <button
                type="button"
                onClick={closeWishlist}
                className="p-1.5 text-sasta-muted hover:text-sasta-heading hover:bg-white rounded-full transition-colors"
                aria-label="Close wishlist"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {wishlistItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-sasta-yellow-cream rounded-full flex items-center justify-center text-sasta-gold-dark">
                    <Heart className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-serif text-lg font-medium text-sasta-heading">Your wishlist is empty</p>
                    <p className="text-xs text-sasta-muted max-w-[230px] mx-auto">
                      Tap the heart icon on any suit, lehenga, or hijab to save your favourites here.
                    </p>
                  </div>
                  <Link
                    to="/shop"
                    onClick={closeWishlist}
                    className="bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-md shadow-xs transition-colors"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                wishlistItems.map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b border-sasta-border/60">
                    <Link
                      to={`/product/${item.handle}`}
                      onClick={closeWishlist}
                      className="shrink-0 w-20 h-28 bg-neutral-100 rounded overflow-hidden"
                    >
                      <img
                        src={item.image || '/product-placeholder.svg'}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <Link
                            to={`/product/${item.handle}`}
                            onClick={closeWishlist}
                            className="text-sm font-medium text-sasta-heading hover:text-sasta-gold-dark line-clamp-2 transition-colors"
                          >
                            {item.title}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromWishlist(item.id)}
                            className="text-sasta-muted hover:text-red-600 p-1 transition-colors"
                            title="Remove from wishlist"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-xs">
                          <span className="font-bold text-sasta-heading">
                            £{Number(item.price || 0).toFixed(2)}
                          </span>
                          {item.compareAtPrice && Number(item.compareAtPrice) > Number(item.price) && (
                            <span className="line-through text-sasta-muted">
                              £{Number(item.compareAtPrice).toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => handleMoveToCart(item)}
                          disabled={item.available === false}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded bg-sasta-gold hover:bg-sasta-gold-hover px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-sasta-heading transition-colors disabled:bg-neutral-300 disabled:text-neutral-600"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{item.available === false ? 'Out of Stock' : 'Move to Bag'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {wishlistItems.length > 0 && (
              <div className="border-t border-sasta-border bg-sasta-yellow-cream/40 p-4">
                <Link
                  to="/wishlist"
                  onClick={closeWishlist}
                  className="w-full bg-sasta-navy hover:bg-sasta-navy-light text-white font-bold text-xs uppercase tracking-wider py-3 rounded shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>Open Full Wishlist Page</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

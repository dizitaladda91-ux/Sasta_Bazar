import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Check } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { getDiscountPercent } from '../../utils/productDiscount.js';
import { trackSelectItem } from '../../utils/analytics';

function ProductCard({ product, imageOnly = false, preload = false, priority = false, square = false }) {
  const [isHovered, setIsHovered] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  const isFavorited = isInWishlist(product.id);
  const discountPercent = getDiscountPercent(product.price, product.compareAtPrice);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.available) return;
    addToCart(product, product.sizes?.[0] || null, product.colors?.[0] || null);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <div
      className="product-card group relative flex flex-col bg-white rounded-none border border-sasta-border/60 hover:border-sasta-gold/70 hover:shadow-card transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container with 2:3 or 1:1 square aspect ratio + skeleton handoff */}
      <div className={`relative ${square ? 'aspect-square' : 'aspect-[2/3]'} w-full overflow-hidden rounded-none bg-neutral-100`}>
        {!imageLoaded && (
          <div className="absolute inset-0 animate-pulse bg-neutral-200/80" aria-hidden="true" />
        )}
        <Link to={`/product/${product.handle}`} onClick={() => trackSelectItem(product)} className="block w-full h-full">
          {/* Primary Image */}
          <img
            src={product.primaryImage}
            alt={product.title}
            loading={preload ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(true)}
            className={`product-card-img absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              !imageLoaded
                ? 'opacity-0'
                : isHovered && product.hoverImage && product.hoverImage !== product.primaryImage
                  ? 'opacity-0'
                  : 'opacity-100'
            }`}
          />

          {/* Secondary Hover Image Swap */}
          {product.hoverImage && product.hoverImage !== product.primaryImage && (
            <img
              src={product.hoverImage}
              alt={`${product.title} alternative view`}
              loading="lazy"
              decoding="async"
              className={`product-card-img absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                isHovered ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </Link>

        {/* Badges Overlay */}
        {!imageOnly && (
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10 pointer-events-none">
            {discountPercent > 0 && (
              <span className="bg-sasta-gold text-sasta-heading text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider rounded shadow-xs">
                {discountPercent}% OFF
              </span>
            )}

            {product.isNewArrival && product.available && (
              <span className="bg-sasta-yellow-cream text-sasta-heading border border-sasta-border text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wider rounded shadow-2xs">
                New
              </span>
            )}

            {product.isImagePlaceholder && (
              <span className="bg-amber-100 text-amber-800 text-[8px] font-semibold px-1 py-0.5 rounded">
                Sample View
              </span>
            )}
          </div>
        )}

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistToggle}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full transition-all duration-200 z-10 shadow-xs ${
            isFavorited
              ? 'bg-red-50 text-red-500 hover:bg-red-100'
              : 'bg-white/90 text-sasta-heading hover:bg-white hover:text-red-500'
          }`}
          aria-label={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart
            className={`w-4 h-4 transition-transform active:scale-125 ${
              isFavorited ? 'fill-current text-red-500' : ''
            }`}
          />
        </button>

        {imageOnly && (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!product.available}
            className="absolute inset-x-2 bottom-2 z-10 inline-flex items-center justify-center gap-1.5 rounded bg-sasta-gold px-3 py-2.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-sasta-heading shadow-md transition-colors hover:bg-sasta-gold-hover disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-white"
          >
            {!product.available ? <span>Out of Stock</span> : justAdded ? <><Check className="h-3.5 w-3.5" /><span>Added to Cart</span></> : <><ShoppingBag className="h-3.5 w-3.5" /><span>Add to Cart</span></>}
          </button>
        )}
      </div>

      {/* Product Details */}
      {!imageOnly && (
        <div className="p-3.5 flex flex-col flex-1 justify-between bg-white">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-sasta-muted block mb-1">
              {product.subcategory || product.category}
            </span>
            <Link
              to={`/product/${product.handle}`}
              className="font-medium text-xs sm:text-sm text-sasta-heading hover:text-sasta-gold-dark line-clamp-2 transition-colors mb-2"
              title={product.title}
            >
              {product.title}
            </Link>
          </div>

          <div className="pt-2 border-t border-sasta-border/40 flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-sm sm:text-base text-sasta-heading">
                £{product.price.toFixed(2)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-xs text-sasta-muted line-through">
                  £{product.compareAtPrice.toFixed(2)}
                </span>
              )}
            </div>

          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!product.available}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded bg-sasta-gold px-3 py-2.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-sasta-heading shadow-xs transition-colors hover:bg-sasta-gold-hover disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
          >
            {!product.available ? <span>Out of Stock</span> : justAdded ? <><Check className="h-3.5 w-3.5" /><span>Added to Cart</span></> : <><ShoppingBag className="h-3.5 w-3.5" /><span>Add to Cart</span></>}
          </button>
        </div>
      )}
    </div>
  );
}

export default React.memo(ProductCard);

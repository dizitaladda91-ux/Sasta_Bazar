import React, { createContext, useCallback, useContext, useState, useEffect, useRef } from 'react';
import { getProductImageSet } from '../data/imageCatalog';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { trackAddToCart, trackRemoveFromCart } from '../utils/analytics';

const CartContext = createContext();

const CART_STORAGE_KEY = 'sasta_bazaar_cart_v1';
const FREE_SHIPPING_THRESHOLD = 40;

function normalizeCartItem(item) {
  const variants = item.variants || [];
  const size = item.size === 'Free Size' || item.size === 'Standard' ? null : item.size;
  const color = item.color || null;
  const variant = variants.find((candidate) =>
    (!size || candidate.size === size) && (!color || candidate.color === color)
  ) || (variants.length === 1 ? variants[0] : null);

  const validItemImage = item.image && !String(item.image).includes('product-placeholder')
    ? item.image
    : '';
  return {
    ...item,
    size: size || variant?.size || null,
    color: color || variant?.color || null,
    variantId: item.variantId || variant?.id,
    image: validItemImage || item.primaryImage || item.images?.[0] || getProductImageSet(item.handle).primaryImage,
  };
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved).map(normalizeCartItem) : [];
    } catch (e) {
      console.error('Failed to parse cart from localStorage', e);
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [notification, setNotification] = useState(null);
  const { user } = useAuth();
  const prevUserId = useRef(null);

  useEffect(() => {
    let active = true;
    const syncCart = async () => {
      try {
        const currentUserId = user?.id || null;
        if (currentUserId && prevUserId.current !== currentUserId) {
          prevUserId.current = currentUserId;
          const merged = await api.mergeCart();
          if (active && Array.isArray(merged.items) && merged.items.length > 0) {
            setCartItems(merged.items.map(normalizeCartItem));
          }
          return;
        }
        const res = await api.getCart();
        if (active && Array.isArray(res.items) && res.items.length > 0) {
          setCartItems(res.items.map(normalizeCartItem));
        }
      } catch {
        // Keep localStorage cart working offline or when Redis/API is unavailable.
      }
    };
    syncCart();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  const addToCart = (product, selectedSize = null, selectedColor = null, quantity = 1) => {
    const defaultSize = selectedSize || product.sizes?.[0] || null;
    const defaultColor = selectedColor || product.colors?.[0] || null;
    trackAddToCart(product, quantity, { size: defaultSize, color: defaultColor });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('sb:fly-to-bag', {
          detail: {
            image: product.primaryImage || product.images?.[0] || '/product-placeholder.svg'
          }
        })
      );
    }
    const itemKey = `${product.id}_${defaultSize}_${defaultColor || ''}`;
    const selectedVariant = product.variants?.find((variant) =>
      (!defaultSize || variant.size === defaultSize) && (!defaultColor || variant.color === defaultColor)
    ) || (product.variants?.length === 1 ? product.variants[0] : null);

    setCartItems(prev => {
      const existingIndex = prev.findIndex(item => item.itemKey === itemKey);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity
        };
        return updated;
      } else {
        const newItem = {
          itemKey,
          id: product.id,
          variantId: selectedVariant?.id,
          handle: product.handle,
          title: product.title,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: selectedVariant?.imageUrl || product.primaryImage || (product.images && product.images[0]) || '',
          size: defaultSize || selectedVariant?.size || null,
          color: defaultColor || selectedVariant?.color || null,
          quantity: quantity,
          currency: '£'
        };
        return [...prev, newItem];
      }
    });

    api.addCartItem({
      itemKey,
      id: product.id,
      variantId: selectedVariant?.id,
      handle: product.handle,
      title: product.title,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      image: product.primaryImage || (product.images && product.images[0]) || '',
      size: defaultSize || selectedVariant?.size || null,
      color: defaultColor || selectedVariant?.color || null,
      quantity,
      currency: '£'
    }).catch(() => {});

    setIsCartOpen(true);
    showNotification(`Added "${product.title}" to your bag`);
  };

  const updateQuantity = (itemKey, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(itemKey);
      return;
    }
    setCartItems(prev =>
      prev.map(item => (item.itemKey === itemKey ? { ...item, quantity: newQuantity } : item))
    );
    api.updateCartItem(itemKey, newQuantity).catch(() => {});
  };

  const removeFromCart = (itemKey) => {
    setCartItems(prev => {
      const target = prev.find(item => item.itemKey === itemKey);
      if (target) trackRemoveFromCart(target);
      return prev.filter(item => item.itemKey !== itemKey);
    });
    api.removeCartItem(itemKey).catch(() => {});
  };

  const clearCart = useCallback(() => {
    setCartItems([]);
    api.clearServerCart().catch(() => {});
  }, []);

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const totalCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isCartOpen,
        setIsCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        subtotal,
        totalCount,
        freeShippingRemaining,
        freeShippingProgress,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
        notification
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

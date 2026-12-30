import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ChevronDown, ChevronRight, Heart, LayoutDashboard, LogOut, ShoppingBag, ShieldCheck, User } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import {
  HIJAB_MENU_CATEGORIES,
  HIJAB_MENU_GROUPS,
  KIDS_MENU_CATEGORIES,
  KIDS_MENU_GROUPS,
  MEGA_MENU_CATEGORIES,
  WOMENS_MENU_GROUPS
} from '../../data/categories';

export default function MobileNav({ isOpen, onClose }) {
  const [openSections, setOpenSections] = useState({
    womens: false,
    kids: false,
    help: false
  });

  const { wishlistCount, openWishlist } = useWishlist();
  const { totalCount, openCart } = useCart();
  const { user, isAuthenticated, logout } = useAuth();

  if (!isOpen) return null;

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleLinkClick = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-xs bg-white text-sasta-heading h-full shadow-2xl flex flex-col z-10 overflow-y-auto animate-fade-in">
        {/* Header */}
        <div className="p-4 border-b border-sasta-border flex items-center justify-between bg-sasta-yellow-cream">
          <Link to="/" onClick={onClose} className="inline-block">
            <img
              src="/logo.png"
              alt="SASTA BAZAAR - Everyday Luxury"
              className="h-12 w-auto object-contain"
            />
          </Link>
          <button
            onClick={onClose}
            className="p-2 text-sasta-heading hover:bg-white rounded-full transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick action strip: Account, Wishlist, Bag */}
        <div className="grid grid-cols-3 border-b border-sasta-border text-[11px] divide-x divide-sasta-border bg-white">
          <Link
            to={isAuthenticated ? "/account" : "/login"}
            onClick={handleLinkClick}
            className="p-2.5 flex flex-col items-center justify-center gap-1 hover:bg-sasta-yellow-cream transition-colors text-sasta-heading font-medium text-center"
          >
            <User className="w-4 h-4 text-sasta-gold-dark" />
            <span className="truncate max-w-[85px]">
              {isAuthenticated ? user?.name?.split(' ')[0] : 'Sign In'}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => {
              onClose();
              openWishlist();
            }}
            className="p-2.5 flex flex-col items-center justify-center gap-1 hover:bg-sasta-yellow-cream transition-colors text-sasta-heading font-medium text-center"
          >
            <Heart className="w-4 h-4 text-sasta-gold-dark" />
            <span>Wishlist ({wishlistCount})</span>
          </button>
          <button
            onClick={() => {
              onClose();
              openCart();
            }}
            className="p-2.5 flex flex-col items-center justify-center gap-1 hover:bg-sasta-yellow-cream transition-colors text-sasta-heading font-medium text-center"
          >
            <ShoppingBag className="w-4 h-4 text-sasta-gold-dark" />
            <span>Bag ({totalCount})</span>
          </button>
        </div>

        {isAuthenticated && user && (
          <div className="px-4 py-2.5 border-b border-sasta-border bg-sasta-yellow-cream/40 flex items-center justify-between gap-2 text-xs">
            <Link
              to="/account"
              onClick={handleLinkClick}
              className="inline-flex items-center gap-1.5 font-bold text-sasta-navy hover:text-sasta-gold-dark"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-sasta-gold-dark" />
              <span>My Dashboard</span>
            </Link>
            <button
              type="button"
              onClick={async () => {
                onClose();
                await logout();
              }}
              className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:text-rose-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        )}

        {/* Menu Links */}
        <div className="flex-1 py-4 divide-y divide-sasta-border/60">
          {/* Home */}
          <div className="px-4 py-2">
            <Link
              to="/"
              onClick={handleLinkClick}
              className="block text-sm font-semibold uppercase tracking-wider text-sasta-heading hover:text-sasta-gold-dark py-1"
            >
              Home
            </Link>
          </div>

          {/* Women's Collection Accordion */}
          <div className="px-4 py-2">
            <button
              onClick={() => toggleSection('womens')}
              className="w-full flex items-center justify-between text-sm font-semibold uppercase tracking-wider text-sasta-heading py-2"
            >
              <span>Women&apos;s Collection</span>
              {openSections.womens ? (
                <ChevronDown className="w-4 h-4 text-sasta-muted" />
              ) : (
                <ChevronRight className="w-4 h-4 text-sasta-muted" />
              )}
            </button>

            {openSections.womens && (
              <div className="mt-1 space-y-3 pb-3 pt-1 animate-fade-in">
                {WOMENS_MENU_GROUPS.map((groupName) => {
                  const items = MEGA_MENU_CATEGORIES.filter((c) => c.group === groupName);
                  return (
                    <div key={groupName} className="space-y-1">
                      <p className="px-1 font-serif text-[10px] font-bold uppercase tracking-[0.18em] text-[#B8862B]">
                        {groupName}
                      </p>
                      {items.map((category) => (
                        <Link
                          key={category.slug}
                          to={category.path}
                          onClick={handleLinkClick}
                          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs text-sasta-heading hover:bg-[#F6ECD9]/70 transition-colors"
                        >
                          <span className="flex-1 truncate font-medium">{category.name}</span>
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Kids Collection Accordion */}
          <div className="px-4 py-2">
            <button
              onClick={() => toggleSection('kids')}
              className="w-full flex items-center justify-between text-sm font-semibold uppercase tracking-wider text-sasta-heading py-2"
            >
              <span>Kids Collection</span>
              {openSections.kids ? (
                <ChevronDown className="w-4 h-4 text-sasta-muted" />
              ) : (
                <ChevronRight className="w-4 h-4 text-sasta-muted" />
              )}
            </button>

            {openSections.kids && (
              <div className="mt-1 space-y-3 pb-3 pt-1 animate-fade-in">
                {KIDS_MENU_GROUPS.map((groupName) => {
                  const items = KIDS_MENU_CATEGORIES.filter((c) => c.group === groupName);
                  return (
                    <div key={groupName} className="space-y-1">
                      <p className="px-1 font-serif text-[10px] font-bold uppercase tracking-[0.18em] text-[#B8862B]">
                        {groupName}
                      </p>
                      {items.map((category) => (
                        <Link
                          key={category.slug}
                          to={category.path}
                          onClick={handleLinkClick}
                          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs text-sasta-heading hover:bg-[#F6ECD9]/70 transition-colors"
                        >
                          <span className="flex-1 truncate font-medium">{category.name}</span>
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Women's Hijab Accordion */}
          <div className="px-4 py-2">
            <button
              onClick={() => toggleSection('hijab')}
              className="w-full flex items-center justify-between text-sm font-semibold uppercase tracking-wider text-sasta-heading py-2"
            >
              <span>Women&apos;s Hijab</span>
              {openSections.hijab ? (
                <ChevronDown className="w-4 h-4 text-sasta-muted" />
              ) : (
                <ChevronRight className="w-4 h-4 text-sasta-muted" />
              )}
            </button>

            {openSections.hijab && (
              <div className="mt-1 space-y-3 pb-3 pt-1 animate-fade-in">
                {HIJAB_MENU_GROUPS.map((groupName) => {
                  const items = HIJAB_MENU_CATEGORIES.filter((c) => c.group === groupName);
                  return (
                    <div key={groupName} className="space-y-1">
                      <p className="px-1 font-serif text-[10px] font-bold uppercase tracking-[0.18em] text-[#B8862B]">
                        {groupName}
                      </p>
                      {items.map((category) => (
                        <Link
                          key={category.slug}
                          to={category.path}
                          onClick={handleLinkClick}
                          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs text-sasta-heading hover:bg-[#F6ECD9]/70 transition-colors"
                        >
                          <span className="flex-1 truncate font-medium">{category.name}</span>
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Main pages */}
          <div className="px-4 py-2">
            <Link
              to="/about"
              onClick={handleLinkClick}
              className="block text-sm font-semibold uppercase tracking-wider text-sasta-heading hover:text-sasta-gold-dark py-1"
            >
              About Us
            </Link>
          </div>
          <div className="px-4 py-2">
            <a
              href="/blog"
              onClick={handleLinkClick}
              className="block text-sm font-semibold uppercase tracking-wider text-sasta-heading hover:text-sasta-gold-dark py-1"
            >
              Blog &amp; Style Guides
            </a>
          </div>
          <div className="px-4 py-2">
            <Link
              to="/contact"
              onClick={handleLinkClick}
              className="block text-sm font-semibold uppercase tracking-wider text-sasta-heading hover:text-sasta-gold-dark py-1"
            >
              Contact Us
            </Link>
          </div>

          {/* Help Accordion */}
          <div className="px-4 py-2">
            <button
              onClick={() => toggleSection('help')}
              className="w-full flex items-center justify-between text-sm font-semibold uppercase tracking-wider text-sasta-heading py-2"
            >
              <span>Help</span>
              {openSections.help ? (
                <ChevronDown className="w-4 h-4 text-sasta-muted" />
              ) : (
                <ChevronRight className="w-4 h-4 text-sasta-muted" />
              )}
            </button>

            {openSections.help && (
              <div className="pl-3 pb-2 space-y-2 text-xs animate-fade-in border-l border-sasta-gold/40 ml-1 mt-1">
                <Link to="/size-guide" onClick={handleLinkClick} className="block text-sasta-body hover:text-sasta-heading">
                  Size Guide
                </Link>
                <Link to="/shipping-policy" onClick={handleLinkClick} className="block text-sasta-body hover:text-sasta-heading">
                  Shipping &amp; Delivery
                </Link>
                <Link to="/refund-policy" onClick={handleLinkClick} className="block text-sasta-body hover:text-sasta-heading">
                  Returns &amp; Exchanges
                </Link>
                <Link to="/faqs" onClick={handleLinkClick} className="block text-sasta-body hover:text-sasta-heading">
                  Frequently Asked Questions
                </Link>
                <Link to="/care-instructions" onClick={handleLinkClick} className="block text-sasta-body hover:text-sasta-heading">
                  Garment &amp; Fabric Care
                </Link>
                <Link to="/customization" onClick={handleLinkClick} className="block text-sasta-body hover:text-sasta-heading">
                  Customization Requests
                </Link>
              </div>
            )}
          </div>

        </div>

        {/* Footer info in drawer */}
        <div className="p-4 bg-sasta-yellow-cream border-t border-sasta-border text-xs text-sasta-body">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-4 h-4 text-sasta-gold-dark" />
            <span className="font-semibold text-sasta-heading">100% Genuine Quality Guaranteed</span>
          </div>
          <p className="text-[11px] text-sasta-muted">
            Currency: <span className="font-semibold text-sasta-heading">GBP (£)</span> | UK Tracked Dispatch
          </p>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import MobileNav from './MobileNav';
import SearchModal from './SearchModal';
import MegaMenu from './MegaMenu';

export default function Header() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState(null); // 'womens' | 'kids' | null
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const collectionMenuRef = useRef(null);
  const accountMenuRef = useRef(null);
  const closeTimerRef = useRef(null);
  const { totalCount, openCart } = useCart();
  const { wishlistCount, openWishlist } = useWishlist();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();

  const cancelCloseTimer = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenu = (menuName) => {
    cancelCloseTimer();
    setActiveMegaMenu(menuName);
  };

  const scheduleCloseMenu = () => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveMegaMenu(null);
    }, 180);
  };

  useEffect(() => () => cancelCloseTimer(), []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileNavOpen(false);
    setIsSearchOpen(false);
    setActiveMegaMenu(null);
    setIsAccountMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isAccountMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isAccountMenuOpen]);

  useEffect(() => {
    if (!activeMegaMenu) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!collectionMenuRef.current?.contains(event.target)) setActiveMegaMenu(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setActiveMegaMenu(null);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [activeMegaMenu]);

  return (
    <>
      <header
        ref={collectionMenuRef}
        className={`sticky top-0 z-40 bg-[#fcfaf7] text-sasta-heading transition-shadow duration-300 ${isScrolled ? 'shadow-md' : ''}`}
      >
        <div className="mx-auto flex h-[76px] max-w-[1780px] items-center justify-between gap-3 px-4 sm:h-[84px] sm:px-7 lg:px-10">
          <div className="flex shrink-0 items-center gap-1 lg:w-[120px]">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              className="rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5 lg:hidden"
              aria-label="Search products"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link to="/" className="hidden lg:block">
              <img src="/logo.png" alt="Sasta Bazaar" className="h-[70px] w-auto max-w-[120px] object-contain mix-blend-multiply" />
            </Link>
          </div>

          <Link to="/" className="absolute left-1/2 -translate-x-1/2 lg:hidden">
            <img src="/logo.png" alt="Sasta Bazaar" className="h-[58px] w-auto max-w-[108px] object-contain mix-blend-multiply" />
          </Link>

          <nav className="hidden min-w-0 flex-1 lg:block" aria-label="Main navigation">
            <ul className="flex items-center justify-center gap-5 xl:gap-8">
              <li
                className="relative"
                onMouseEnter={() => openMenu('womens')}
                onMouseLeave={scheduleCloseMenu}
              >
                <button
                  type="button"
                  aria-expanded={activeMegaMenu === 'womens'}
                  aria-controls="womens-collection-menu"
                  aria-haspopup="true"
                  onClick={() => setActiveMegaMenu((curr) => (curr === 'womens' ? null : 'womens'))}
                  className={`flex items-center gap-1.5 whitespace-nowrap py-3 text-xs font-semibold tracking-wide transition-colors hover:text-[#B8862B] ${
                    activeMegaMenu === 'womens' || (location.pathname.startsWith('/collection') && !location.pathname.includes('kids')) || location.pathname === '/shop'
                      ? 'text-[#B8862B]'
                      : 'text-[#34312e]'
                  }`}
                >
                  Women&apos;s Collection
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${activeMegaMenu === 'womens' ? 'rotate-180' : ''}`} />
                </button>
              </li>
              <li
                className="relative"
                onMouseEnter={() => openMenu('kids')}
                onMouseLeave={scheduleCloseMenu}
              >
                <button
                  type="button"
                  aria-expanded={activeMegaMenu === 'kids'}
                  aria-controls="kids-collection-menu"
                  aria-haspopup="true"
                  onClick={() => setActiveMegaMenu((curr) => (curr === 'kids' ? null : 'kids'))}
                  className={`flex items-center gap-1.5 whitespace-nowrap py-3 text-xs font-semibold tracking-wide transition-colors hover:text-[#B8862B] ${
                    activeMegaMenu === 'kids' || location.pathname.includes('kids-collection')
                      ? 'text-[#B8862B]'
                      : 'text-[#34312e]'
                  }`}
                >
                  Kids Collection
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${activeMegaMenu === 'kids' ? 'rotate-180' : ''}`} />
                </button>
              </li>
              <li
                className="relative"
                onMouseEnter={() => openMenu('hijab')}
                onMouseLeave={scheduleCloseMenu}
              >
                <button
                  type="button"
                  aria-expanded={activeMegaMenu === 'hijab'}
                  aria-controls="womens-hijab-menu"
                  aria-haspopup="true"
                  onClick={() => setActiveMegaMenu((curr) => (curr === 'hijab' ? null : 'hijab'))}
                  className={`flex items-center gap-1.5 whitespace-nowrap py-3 text-xs font-semibold tracking-wide transition-colors hover:text-[#B8862B] ${
                    activeMegaMenu === 'hijab' || location.pathname.startsWith('/womens-hijab')
                      ? 'text-[#B8862B]'
                      : 'text-[#34312e]'
                  }`}
                >
                  Women&apos;s Hijab
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${activeMegaMenu === 'hijab' ? 'rotate-180' : ''}`} />
                </button>
              </li>
              <li>
                <Link
                  to="/about"
                  aria-current={location.pathname === '/about' ? 'page' : undefined}
                  className={`whitespace-nowrap py-3 text-xs font-semibold tracking-wide transition-colors hover:text-[#8d6b36] ${
                    location.pathname === '/about' ? 'text-[#8d6b36]' : 'text-[#34312e]'
                  }`}
                >
                  About Us
                </Link>
              </li>
              <li>
                <a
                  href="/blog"
                  aria-current={location.pathname.startsWith('/blog') ? 'page' : undefined}
                  className={`whitespace-nowrap py-3 text-xs font-semibold tracking-wide transition-colors hover:text-[#8d6b36] ${
                    location.pathname.startsWith('/blog') ? 'text-[#8d6b36]' : 'text-[#34312e]'
                  }`}
                >
                  Blog
                </a>
              </li>
              <li>
                <Link
                  to="/contact"
                  aria-current={location.pathname === '/contact' ? 'page' : undefined}
                  className={`whitespace-nowrap py-3 text-xs font-semibold tracking-wide transition-colors hover:text-[#8d6b36] ${
                    location.pathname === '/contact' ? 'text-[#8d6b36]' : 'text-[#34312e]'
                  }`}
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </nav>

          <div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-1 lg:min-w-[140px]">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="hidden rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5 lg:inline-flex"
              aria-label="Search products"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={openWishlist}
              className="relative hidden rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5 sm:inline-flex"
              aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ''}`}
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#a4ed00] px-1 text-[9px] font-bold text-black">{wishlistCount}</span>}
            </button>
            {isAuthenticated && user ? (
              <div ref={accountMenuRef} className="relative hidden sm:inline-flex">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((open) => !open)}
                  aria-expanded={isAccountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1.5 rounded-full border border-sasta-border bg-white/80 px-3 py-1.5 text-xs font-semibold text-sasta-heading transition-colors hover:bg-sasta-yellow-cream"
                >
                  <User className="h-4 w-4 text-sasta-gold-dark" />
                  <span className="max-w-[96px] truncate">{user.name?.split(' ')[0] || 'Account'}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isAccountMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isAccountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-sasta-border bg-white p-1.5 shadow-xl z-50"
                  >
                    <div className="px-3 py-2 border-b border-sasta-border/70">
                      <p className="text-xs font-bold text-sasta-heading truncate">{user.name}</p>
                      <p className="text-[11px] text-sasta-muted truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/account"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-sasta-heading hover:bg-sasta-yellow-cream transition-colors"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-sasta-gold-dark" />
                      <span>My Dashboard</span>
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-sasta-navy hover:bg-sasta-yellow-cream transition-colors"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-sasta-gold-dark" />
                        <span>Store Admin Portal</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        setIsAccountMenuOpen(false);
                        await logout();
                      }}
                      className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors text-left"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                title="Sign in"
                className="hidden rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5 sm:inline-flex"
                aria-label="Sign in"
              >
                <User className="h-[18px] w-[18px]" />
              </Link>
            )}
            <button
              type="button"
              onClick={openCart}
              className="relative rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5"
              aria-label={`Shopping bag${totalCount ? `, ${totalCount} items` : ''}`}
            >
              <ShoppingBag className="h-[19px] w-[19px]" />
              <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#a4ed00] px-1 text-[9px] font-bold text-black">
                {totalCount}
              </span>
            </button>
          </div>
        </div>
        <MegaMenu
          activeMenu={activeMegaMenu}
          pathname={location.pathname}
          onClose={() => setActiveMegaMenu(null)}
          onMouseEnter={() => { if (activeMegaMenu) openMenu(activeMegaMenu); }}
          onMouseLeave={scheduleCloseMenu}
        />
      </header>

      <MobileNav isOpen={isMobileNavOpen} onClose={() => setIsMobileNavOpen(false)} />
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}

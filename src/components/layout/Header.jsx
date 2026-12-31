import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import MobileNav from './MobileNav';
import SearchModal from './SearchModal';
import MegaMenu from './MegaMenu';

const MENU_ORDER = ['womens', 'kids', 'hijab'];

export default function Header() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [activeMegaMenu, setActiveMegaMenu] = useState(null); // 'womens' | 'kids' | 'hijab' | null
  const [menuDirection, setMenuDirection] = useState(0); // -1 | 0 | 1
  const [menuAnchorX, setMenuAnchorX] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [bagPopped, setBagPopped] = useState(false);
  const collectionMenuRef = useRef(null);
  const menuTriggerRefs = useRef({});
  const accountMenuRef = useRef(null);
  const searchBoxRef = useRef(null);
  const searchInputRef = useRef(null);
  const closeTimerRef = useRef(null);
  const { totalCount, openCart } = useCart();
  const { wishlistCount, openWishlist } = useWishlist();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const cancelCloseTimer = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const measureTriggerCenter = (menuName) => {
    const triggerEl = menuTriggerRefs.current[menuName];
    if (!triggerEl) return null;
    const rect = triggerEl.getBoundingClientRect();
    return rect.left + rect.width / 2;
  };

  const openMenu = (menuName) => {
    cancelCloseTimer();
    const center = measureTriggerCenter(menuName);
    if (center !== null) setMenuAnchorX(center);
    setActiveMegaMenu((prev) => {
      if (!prev) {
        setMenuDirection(0);
      } else if (prev !== menuName) {
        const prevIdx = MENU_ORDER.indexOf(prev);
        const nextIdx = MENU_ORDER.indexOf(menuName);
        setMenuDirection(nextIdx > prevIdx ? 1 : -1);
      }
      return menuName;
    });
  };

  const toggleMenu = (menuName) => {
    if (activeMegaMenu === menuName) {
      setActiveMegaMenu(null);
      setMenuDirection(0);
    } else {
      openMenu(menuName);
    }
  };

  const scheduleCloseMenu = () => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveMegaMenu(null);
      setMenuDirection(0);
    }, 180);
  };

  useEffect(() => () => cancelCloseTimer(), []);

  useEffect(() => {
    let popTimer;
    const handleBagLanded = () => {
      setBagPopped(true);
      window.clearTimeout(popTimer);
      popTimer = window.setTimeout(() => setBagPopped(false), 420);
    };
    window.addEventListener('sb:fly-to-bag-landed', handleBagLanded);
    return () => {
      window.removeEventListener('sb:fly-to-bag-landed', handleBagLanded);
      window.clearTimeout(popTimer);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileNavOpen(false);
    setIsSearchOpen(false);
    setIsSearchExpanded(false);
    setActiveMegaMenu(null);
    setIsAccountMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isSearchExpanded) return undefined;
    const focusTimer = window.setTimeout(() => searchInputRef.current?.focus(), 80);
    const handleOutside = (event) => {
      if (!searchBoxRef.current?.contains(event.target)) {
        setIsSearchExpanded(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setIsSearchExpanded(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isSearchExpanded]);

  useEffect(() => {
    if (!isSearchExpanded || !searchQuery.trim()) {
      setSearchResults([]);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      api.getProducts({ search: searchQuery.trim(), limit: 5 })
        .then(setSearchResults)
        .catch(() => setSearchResults([]));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [isSearchExpanded, searchQuery]);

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
    const syncAnchor = () => {
      const center = measureTriggerCenter(activeMegaMenu);
      if (center !== null) setMenuAnchorX(center);
    };
    const closeOnOutsideClick = (event) => {
      if (!collectionMenuRef.current?.contains(event.target)) setActiveMegaMenu(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setActiveMegaMenu(null);
    };
    window.addEventListener('resize', syncAnchor);
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('resize', syncAnchor);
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
                  ref={(el) => { menuTriggerRefs.current.womens = el; }}
                  type="button"
                  aria-expanded={activeMegaMenu === 'womens'}
                  aria-controls="womens-collection-menu"
                  aria-haspopup="true"
                  onClick={() => toggleMenu('womens')}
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
                  ref={(el) => { menuTriggerRefs.current.kids = el; }}
                  type="button"
                  aria-expanded={activeMegaMenu === 'kids'}
                  aria-controls="kids-collection-menu"
                  aria-haspopup="true"
                  onClick={() => toggleMenu('kids')}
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
                  ref={(el) => { menuTriggerRefs.current.hijab = el; }}
                  type="button"
                  aria-expanded={activeMegaMenu === 'hijab'}
                  aria-controls="womens-hijab-menu"
                  aria-haspopup="true"
                  onClick={() => toggleMenu('hijab')}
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
            {/* Expandable Inline Search Bar (Desktop) + Mobile Trigger */}
            <div ref={searchBoxRef} className="relative flex items-center">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = searchQuery.trim();
                  if (!trimmed) return;
                  setIsSearchExpanded(false);
                  navigate(`/search?q=${encodeURIComponent(trimmed)}`);
                }}
                className={`hidden lg:flex items-center overflow-hidden rounded-full border transition-all duration-300 ease-out ${
                  isSearchExpanded
                    ? 'w-60 xl:w-72 border-sasta-gold bg-white px-3 py-1 shadow-sm'
                    : 'w-9 border-transparent bg-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setIsSearchExpanded((prev) => !prev)}
                  className="shrink-0 rounded-full p-1.5 text-sasta-heading transition-colors hover:bg-black/5"
                  aria-label="Search products"
                  aria-expanded={isSearchExpanded}
                >
                  <Search className="h-[18px] w-[18px]" />
                </button>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search suits, lehengas, hijabs..."
                  tabIndex={isSearchExpanded ? 0 : -1}
                  className={`bg-transparent text-xs font-medium text-sasta-heading placeholder:text-sasta-muted focus:outline-none transition-all duration-300 ${
                    isSearchExpanded ? 'ml-1.5 w-full opacity-100' : 'w-0 opacity-0 pointer-events-none'
                  }`}
                />
                {isSearchExpanded && (
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery) setSearchQuery('');
                      else setIsSearchExpanded(false);
                    }}
                    className="ml-1 shrink-0 rounded-full p-1 text-sasta-muted hover:text-sasta-heading"
                    aria-label="Clear or close search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>

              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="inline-flex rounded-full p-2 text-sasta-heading transition-colors hover:bg-black/5 lg:hidden"
                aria-label="Search products"
              >
                <Search className="h-[18px] w-[18px]" />
              </button>

              {isSearchExpanded && searchQuery.trim() && (
                <div className="hidden lg:block absolute right-0 top-full mt-2 w-80 origin-top-right animate-origin-pop rounded-xl border border-sasta-border bg-white shadow-2xl z-50 overflow-hidden">
                  {searchResults.length > 0 ? (
                    <div className="divide-y divide-sasta-border/50">
                      {searchResults.map((item) => (
                        <Link
                          key={item.id}
                          to={`/product/${item.handle}`}
                          onClick={() => setIsSearchExpanded(false)}
                          className="flex items-center gap-3 p-2.5 hover:bg-sasta-yellow-cream/60 transition-colors"
                        >
                          <img
                            src={item.primaryImage || item.images?.[0] || '/product-placeholder.svg'}
                            alt={item.title}
                            className="h-12 w-9 shrink-0 rounded object-cover bg-neutral-100"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-sasta-heading">{item.title}</p>
                            <p className="text-[11px] font-bold text-sasta-navy">£{Number(item.price || 0).toFixed(2)}</p>
                          </div>
                        </Link>
                      ))}
                      <Link
                        to={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                        onClick={() => setIsSearchExpanded(false)}
                        className="block bg-sasta-yellow-cream/50 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-sasta-navy hover:bg-sasta-gold/30"
                      >
                        View all results for &ldquo;{searchQuery.trim()}&rdquo;
                      </Link>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-sasta-muted">
                      No matching products found.
                    </div>
                  )}
                </div>
              )}
            </div>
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
                    className="absolute right-0 top-full mt-2 w-56 origin-top-right animate-origin-pop rounded-xl border border-sasta-border bg-white p-1.5 shadow-xl z-50"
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
              data-cart-bag-target="true"
              onClick={openCart}
              className={`relative rounded-full p-2 text-sasta-heading transition-all duration-300 hover:bg-black/5 ${
                bagPopped ? 'scale-125 bg-[#F6ECD9] ring-2 ring-[#B8862B]/60' : ''
              }`}
              aria-label={`Shopping bag${totalCount ? `, ${totalCount} items` : ''}`}
            >
              <ShoppingBag className="h-[19px] w-[19px]" />
              <span
                className={`absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#a4ed00] px-1 text-[9px] font-bold text-black transition-transform duration-300 ${
                  bagPopped ? 'scale-125' : ''
                }`}
              >
                {totalCount}
              </span>
            </button>
          </div>
        </div>
        <MegaMenu
          activeMenu={activeMegaMenu}
          anchorX={menuAnchorX}
          direction={menuDirection}
          pathname={location.pathname}
          onClose={() => {
            setActiveMegaMenu(null);
            setMenuDirection(0);
          }}
          onMouseEnter={() => { if (activeMegaMenu) openMenu(activeMegaMenu); }}
          onMouseLeave={scheduleCloseMenu}
        />
      </header>

      <MobileNav isOpen={isMobileNavOpen} onClose={() => setIsMobileNavOpen(false)} />
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}

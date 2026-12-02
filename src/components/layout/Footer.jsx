import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Instagram, Facebook, Banknote } from 'lucide-react';

function PaymentBadges() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Accepted payment methods">
      {/* Visa */}
      <span className="inline-flex h-8 items-center justify-center rounded-md border border-sasta-border bg-white px-2.5 shadow-xs" title="Visa">
        <svg viewBox="0 0 48 16" className="h-3.5 w-auto" aria-label="Visa">
          <text x="0" y="13" fill="#1A1F71" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="15" fontStyle="italic" letterSpacing="-0.5">
            VISA
          </text>
        </svg>
      </span>

      {/* Mastercard */}
      <span className="inline-flex h-8 items-center gap-1 rounded-md border border-sasta-border bg-white px-2.5 shadow-xs" title="Mastercard">
        <svg viewBox="0 0 36 22" className="h-4 w-auto" aria-label="Mastercard">
          <circle cx="13" cy="11" r="9" fill="#EB001B" />
          <circle cx="23" cy="11" r="9" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
        <span className="text-[10px] font-extrabold tracking-tight text-[#1F1F1F]">Mastercard</span>
      </span>

      {/* American Express */}
      <span className="inline-flex h-8 items-center justify-center rounded-md border border-[#1E6FB8] bg-[#2E77BC] px-2.5 shadow-xs" title="American Express">
        <span className="text-[10px] font-black tracking-tight text-white">AMEX</span>
      </span>

      {/* Apple Pay */}
      <span className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-800 bg-black px-2.5 shadow-xs text-white" title="Apple Pay">
        <svg viewBox="0 0 14 17" className="h-3.5 w-auto fill-current" aria-hidden="true">
          <path d="M11.6 9.1c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.4 0-2.6.8-3.3 2-.1.2-1.4 2.5-.3 5.6.6 1.5 1.4 3.1 2.4 3.1 1 0 1.4-.6 2.5-.6 1.2 0 1.5.6 2.5.6 1.1 0 1.8-1.5 2.4-3 .7-1.5 1-3 1-3.1-.1-.1-2-.8-2-2.9zm-2-5.9c.5-.7.9-1.6.8-2.6-.8 0-1.8.5-2.3 1.2-.5.6-.9 1.6-.8 2.5.9.1 1.8-.4 2.3-1.1z" />
        </svg>
        <span className="text-[11px] font-bold tracking-tight">Pay</span>
      </span>

      {/* Google Pay */}
      <span className="inline-flex h-8 items-center gap-1 rounded-md border border-sasta-border bg-white px-2.5 shadow-xs" title="Google Pay">
        <svg viewBox="0 0 18 18" className="h-3.5 w-auto" aria-hidden="true">
          <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
          <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z" />
          <path fill="#FBBC05" d="M3.97 10.71A5.41 5.41 0 0 1 3.69 9c0-.59.1-1.17.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3.01-2.33z" />
          <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
        </svg>
        <span className="text-[11px] font-bold text-[#3C4043]">Pay</span>
      </span>

      {/* Stripe */}
      <span className="inline-flex h-8 items-center justify-center rounded-md border border-[#5449D6] bg-[#635BFF] px-2.5 shadow-xs" title="Powered by Stripe">
        <span className="text-[11px] font-black tracking-tight text-white">stripe</span>
      </span>

      {/* Cash on Delivery */}
      <span className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-700 bg-emerald-50 px-2.5 shadow-xs text-emerald-800" title="Cash on Delivery">
        <Banknote className="h-3.5 w-3.5" />
        <span className="text-[10px] font-extrabold uppercase tracking-wide">COD</span>
      </span>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="bg-sasta-yellow-light border-t border-sasta-border text-sasta-heading transition-colors">
      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Column 1: Brand Blurb */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-block mb-1">
              <img
                src="/logo.png"
                alt="SASTA BAZAAR - Everyday Luxury"
                className="h-16 w-auto object-contain"
              />
            </Link>
            <p className="text-xs sm:text-sm font-semibold text-sasta-heading/85 leading-relaxed max-w-sm">
              Born from the universal desire for graceful, modest ethnic fashion at honest prices.
              We specialize in ladies and kids ethnic suits, designer lehengas, festive shararas,
              and double-stitched jersey hijabs with fast tracked UK shipping.
            </p>
            <div className="pt-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-sasta-heading block mb-2">
                Connect With Us
              </span>
              <div className="flex items-center gap-3">
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-gold hover:text-white transition-colors"
                  aria-label="Instagram"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-gold hover:text-white transition-colors"
                  aria-label="Facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href="mailto:support@sastabazaarclothing.com"
                  className="w-8 h-8 rounded-full bg-white border border-sasta-border flex items-center justify-center text-sasta-heading hover:bg-sasta-gold hover:text-white transition-colors"
                  aria-label="Email support"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-3">
            <h4 className="font-serif font-extrabold text-sm sm:text-base text-sasta-heading uppercase tracking-wider">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs font-semibold text-sasta-heading/85">
              <li>
                <Link to="/login" className="hover:text-sasta-gold-dark transition-colors font-bold text-sasta-navy">
                  Customer Sign In &amp; Register (10% Off)
                </Link>
              </li>
              <li>
                <Link to="/size-guide" className="hover:text-sasta-gold-dark transition-colors">
                  Size Guide &amp; Measurements
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-sasta-gold-dark transition-colors font-bold">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/faqs" className="hover:text-sasta-gold-dark transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link to="/customization" className="hover:text-sasta-gold-dark transition-colors">
                  Customization &amp; Stitching
                </Link>
              </li>
              <li>
                <Link to="/care-instructions" className="hover:text-sasta-gold-dark transition-colors">
                  Care Instructions
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Legal & Policies */}
          <div className="space-y-3">
            <h4 className="font-serif font-extrabold text-sm sm:text-base text-sasta-heading uppercase tracking-wider">
              Legal &amp; Policies
            </h4>
            <ul className="space-y-2 text-xs font-semibold text-sasta-heading/85">
              <li>
                <Link to="/privacy-policy" className="hover:text-sasta-gold-dark transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="hover:text-sasta-gold-dark transition-colors">
                  Shipping &amp; Delivery
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-sasta-gold-dark transition-colors">
                  Returns &amp; Exchanges
                </Link>
              </li>
              <li>
                <Link to="/cookie-policy" className="hover:text-sasta-gold-dark transition-colors">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-sasta-gold-dark transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Our Company */}
          <div className="space-y-3">
            <h4 className="font-serif font-extrabold text-sm sm:text-base text-sasta-heading uppercase tracking-wider">
              Our Company
            </h4>
            <ul className="space-y-2 text-xs font-semibold text-sasta-heading/85">
              <li>
                <Link to="/about" className="hover:text-sasta-gold-dark transition-colors">
                  About Sasta Bazaar
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-sasta-gold-dark transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-sasta-gold-dark transition-colors">
                  All Collections
                </Link>
              </li>
              <li>
                <a href="/blog" className="hover:text-sasta-gold-dark transition-colors">
                  Style Journal (Blog)
                </a>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-sasta-gold-dark transition-colors">
                  My Wishlist
                </Link>
              </li>
            </ul>
            <div className="pt-2 text-xs font-semibold text-sasta-heading/85">
              <span className="font-extrabold block text-sasta-heading">Store Enquiries:</span>
              <span>sastabazaarclothing@gmail.com</span>
            </div>
          </div>
        </div>

        {/* Payment Icons and Copyright */}
        <div className="mt-12 pt-6 border-t border-sasta-border/70 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-semibold text-sasta-heading/80">
          <div>
            &copy; {new Date().getFullYear()} SASTA BAZAAR - Everyday Luxury. All Rights Reserved.
          </div>

          <PaymentBadges />
        </div>
      </div>
    </footer>
  );
}

import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/common/SEO';
import HeroBanner from '../components/home/HeroBanner';
import SareeCurtainReveal from '../components/home/SareeCurtainReveal';
import SignatureCollection from '../components/home/SignatureCollection';
import EverydayWearSection from '../components/home/EverydayWearSection';
import ClothingRailSection from '../components/home/ClothingRailSection';
import TryTheLookSection from '../components/home/TryTheLookSection';
import EditorialBlocks, { ContemporaryGraceSection } from '../components/home/EditorialBlocks';
import BestSellersCarousel from '../components/home/BestSellersCarousel';
import ShopYourWaySection from '../components/home/ShopYourWaySection';
import CustomerReviews from '../components/home/CustomerReviews';
import TrustStrip from '../components/home/TrustStrip';
import { trackPageContentView } from '../utils/analytics';

export default function HomePage() {
  useEffect(() => {
    window.scrollTo(0, 0);
    trackPageContentView({
      contentName: 'SASTA BAZAAR Storefront Home',
      contentCategory: 'Home',
      contentType: 'product_group'
    });
  }, []);

  const homeSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://sastabazaarclothing.com/#organization',
        'name': 'SASTA BAZAAR - Everyday Luxury',
        'url': 'https://sastabazaarclothing.com',
        'logo': 'https://sastabazaarclothing.com/logo.png',
        'description': 'Premier online clothing store for Ladies & Kids ethnic wear in the UK, specializing in ready-to-wear Salwar Kameez, Shararas, Lehengas, and Jersey Hijabs.',
        'address': {
          '@type': 'PostalAddress',
          'addressCountry': 'GB',
          'addressLocality': 'London'
        },
        'contactPoint': {
          '@type': 'ContactPoint',
          'contactType': 'Customer Support',
          'email': 'support@sastabazaarclothing.com',
          'availableLanguage': ['English', 'Urdu', 'Hindi']
        }
      },
      {
        '@type': 'WebSite',
        '@id': 'https://sastabazaarclothing.com/#website',
        'url': 'https://sastabazaarclothing.com',
        'name': 'SASTA BAZAAR',
        'potentialAction': {
          '@type': 'SearchAction',
          'target': 'https://sastabazaarclothing.com/search?q={search_term_string}',
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  };

  return (
    <div className="min-h-screen">
      <SareeCurtainReveal />
      <SEO
        title="SASTA BAZAAR UK | Ready-to-Wear Suits, Lehengas, Shararas & Hijabs"
        description="Shop ready-to-wear Pakistani & Indian ethnic wear in the UK. Designer suits, bridal lehengas, festive shararas, kids outfits & hijabs with free UK delivery."
        keywords="sasta bazaar, everyday luxury, pakistani suits uk, indian ethnic wear uk, salwar kameez online london, ready to wear suits uk, chickenkari kurta, lehenga choli uk, sharara suit, kids ethnic clothes, jersey hijabs uk, modest fashion uk, ladies dresses uk"
        canonical="/"
        schema={homeSchema}
      />
      <HeroBanner />
      <EverydayWearSection />
      <SignatureCollection />
      <section className="relative w-full overflow-hidden bg-white">
        <img
          src="/Banner%20(2).png"
          alt="Elegance That Steals the Show - Sasta Bazaar Featured Collection"
          loading="lazy"
          decoding="async"
          className="block w-full aspect-[8/3] object-cover object-center"
        />
        <div className="flex justify-center py-3 sm:py-0 sm:absolute sm:inset-y-0 sm:left-0 sm:w-[62%] sm:items-end sm:justify-center sm:pb-8 lg:pb-12">
          <Link
            to="/collection/lehenga-choli"
            className="inline-flex min-h-10 sm:min-h-11 items-center justify-center border border-[#EDE3B8] bg-[#FFF8DC] px-6 sm:px-8 text-xs font-bold uppercase tracking-wider text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#FFF3C4]"
          >
            Explore Now
          </Link>
        </div>
      </section>
      <ClothingRailSection />
      <TryTheLookSection />
      <ContemporaryGraceSection />
      <BestSellersCarousel />
      <EditorialBlocks />
      <ShopYourWaySection />
      <CustomerReviews />
      <TrustStrip />
    </div>
  );
}

// Application Environment Configuration
export const ENV = {
  storeName: process.env.NEXT_PUBLIC_STORE_NAME || 'SASTA BAZAAR',
  tagline: process.env.NEXT_PUBLIC_STORE_TAGLINE || 'Everyday Luxury',
  currencySymbol: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '£',
  currencyCode: process.env.NEXT_PUBLIC_CURRENCY_CODE || 'GBP',
  freeShippingThreshold: 40,
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@sastabazaarclothing.com',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '+447000000000',
  instagramHandle: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE || '@sastabazaarclothing',

  // Optional external integrations
  stripeKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
  gaId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '',
  googleAdsId: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || '',
  googleAdsConversionLabel: process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL || '',
  pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || '',
  gtmId: process.env.NEXT_PUBLIC_GTM_ID || '',
  tiktokPixelId: process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || '',
};

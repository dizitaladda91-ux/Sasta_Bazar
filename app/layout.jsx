import '../src/index.css';
import { getSiteUrl } from '../lib/blog-seo';
import { Playfair_Display } from 'next/font/google';
import AdTrackingScripts from '../src/components/analytics/AdTrackingScripts';

const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair-display', display: 'swap' });

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'SASTA BAZAAR - Everyday Luxury Ethnic Fashion',
    template: '%s | SASTA BAZAAR'
  },
  description:
    'Shop ladies and kids ethnic fashion at Sasta Bazaar: suits, lehengas, shararas, dresses and hijabs.',
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' }
    ],
    shortcut: '/favicon.png',
    apple: '/favicon.png'
  },
  openGraph: {
    siteName: 'SASTA BAZAAR - Everyday Luxury',
    locale: 'en_GB',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${playfair.variable} bg-white text-sasta-body font-sans antialiased selection:bg-sasta-gold selection:text-sasta-heading`}>
        <AdTrackingScripts />
        {children}
      </body>
    </html>
  );
}

import Script from 'next/script';
import '../src/index.css';
import { getSiteUrl } from '../lib/blog-seo';
import { Playfair_Display } from 'next/font/google';

const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair-display', display: 'swap' });
const rawGaId = String(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '').trim();
const gaMeasurementId = rawGaId
  ? (/^(G|GT|AW|DC)-/i.test(rawGaId) ? rawGaId : `G-${rawGaId}`)
  : '';

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'SASTA BAZAAR UK | Ready-to-Wear Suits, Lehengas, Shararas & Hijabs',
    template: '%s | SASTA BAZAAR'
  },
  description:
    'Shop ready-to-wear Pakistani & Indian ethnic wear in the UK. Designer suits, bridal lehengas, festive shararas, kids outfits & hijabs with free UK delivery.',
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
  },
  verification: {
    google: 'HYK1davKCJmCYM5vOSU4q036K7IKARsIXACxyRRUh3I'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${playfair.variable} bg-white text-sasta-body font-sans antialiased selection:bg-sasta-gold selection:text-sasta-heading`}>
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NB9V4MM8"
          strategy="beforeInteractive"
        />
        {gaMeasurementId ? (
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
            strategy="beforeInteractive"
          />
        ) : null}
        <Script id="gtm-gtag-init" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = window.gtag || gtag;
            gtag('js', new Date());
            ${gaMeasurementId ? `gtag('config', ${JSON.stringify(gaMeasurementId)});` : ''}
          `}
        </Script>
        <Script id="meta-pixel-init" strategy="beforeInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '3098371027220767');
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=3098371027220767&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}

import { Html, Head, Main, NextScript } from 'next/document';

const rawGaId = String(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '').trim();
const gaMeasurementId = rawGaId
  ? (/^(G|GT|AW|DC)-/i.test(rawGaId) ? rawGaId : `G-${rawGaId}`)
  : '';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="theme-color" content="#FFF8DC" />
        <meta name="google-site-verification" content="HYK1davKCJmCYM5vOSU4q036K7IKARsIXACxyRRUh3I" />
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-NB9V4MM8" />
        {gaMeasurementId && (
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`} />
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = window.gtag || gtag;
gtag('js', new Date());${gaMeasurementId ? `\ngtag('config', ${JSON.stringify(gaMeasurementId)}, { send_page_view: false });` : ''}`
          }}
        />
        <link rel="preload" as="image" href="/3.png" />
        <link rel="preload" as="image" href="/logo.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '3098371027220767');
fbq('track', 'PageView');`
          }}
        />
      </Head>
      <body className="bg-white text-sasta-body font-sans antialiased selection:bg-sasta-gold selection:text-sasta-heading">
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=3098371027220767&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

import Head from 'next/head';
import '../src/index.css';
import { Playfair_Display } from 'next/font/google';
import AdTrackingScripts from '../src/components/analytics/AdTrackingScripts';

const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair-display', display: 'swap' });

export default function App({ Component, pageProps }) {
  return (
    <div className={playfair.variable}>
      <Head>
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/favicon.png" />
      </Head>
      <AdTrackingScripts />
      <Component {...pageProps} />
    </div>
  );
}

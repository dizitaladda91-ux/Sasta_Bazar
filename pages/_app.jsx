import '../src/index.css';
import { Playfair_Display } from 'next/font/google';

const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair-display', display: 'swap' });

export default function App({ Component, pageProps }) {
  return <div className={playfair.variable}><Component {...pageProps} /></div>;
}

import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="theme-color" content="#FFF8DC" />
        <link rel="preload" as="image" href="/3.png" />
        <link rel="preload" as="image" href="/logo.png" />
      </Head>
      <body className="bg-white text-sasta-body font-sans antialiased selection:bg-sasta-gold selection:text-sasta-heading">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

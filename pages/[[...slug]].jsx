import dynamic from 'next/dynamic';
import Head from 'next/head';
import { safeJsonLdStringify } from '../lib/blog-seo.js';
import { cacheAside } from '../server/services/redisCache.js';
import { StorefrontShellSkeleton } from '../src/components/common/LoadingStates';

const Storefront = dynamic(() => import('../src/App.jsx'), {
  ssr: false,
  loading: () => <StorefrontShellSkeleton />
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sasta-bazar-xi.vercel.app').replace(/\/+$/, '');

const REDIRECT_TO_SHOP_HANDLES = new Set([
  'sb43-wine-rayon-cotton-suit-with-dark-gold-print-sequence-work-neck-patch-net-designer-dupatta✨',
  'sb42-bottle-green-rayon-cotton-suit-with-dark-gold-print-sequence-work-neck-patch-net-designer-dupatta-✨',
  'sb41-navy-blue-rayon-cotton-suit-with-dark-gold-print-sequence-work-neck-patch-net-designer-dupatta-✨',
  'sb40-black-rayon-cotton-suit-with-dark-gold-print-sequence-work-neck-patch-net-designer-dupatta-✨',
  'sb38-hot-pink-3-piece-foil-print-suit-with-net-designer-dupatta-amp-plain-trousers-✨',
  'sb37-mustard-3-piece-foil-print-suit-with-net-designer-dupatta-amp-plain-trousers-✨',
  'sb36-reddish-maroon-3-piece-foil-print-suit-with-net-designer-dupatta-and-plain-trousers-✨',
  'sb35-navy-blue-rayon-cotton-suit-with-dark-gold-print-sequence-work-neck-patch-amp-net-designer-dupatta-✨',
  'sb34-grey-rayon-cotton-suit-with-dark-gold-print-sequence-work-neck-patch-net-designer-dupatta-✨'
]);

const STATIC_SEO = {
  '/': {
    title: 'SASTA BAZAAR UK | Ready-to-Wear Suits, Lehengas, Shararas & Hijabs',
    description: 'Shop ready-to-wear Pakistani & Indian ethnic wear in the UK. Designer suits, bridal lehengas, festive shararas, kids outfits & hijabs with free UK delivery.'
  },
  '/shop': {
    title: 'Shop All Ethnic Wear UK | SASTA BAZAAR',
    description: 'Browse our complete UK collection of ladies suits, lehenga choli, sharara sets, kids ethnic wear, unstitched suits, and premium jersey hijabs in GBP (£).'
  },
  '/womens-hijab': {
    title: "Women's Hijabs UK | Cotton Silk, Jersey & Chiffon | SASTA BAZAAR",
    description: 'Discover breathable everyday hijabs in cotton silk, double-stitched jersey, and chiffon. Shop modest fashion online in the UK with fast delivery.'
  },
  '/sitemap': {
    title: 'HTML Sitemap | SASTA BAZAAR UK',
    description: 'Browse all Sasta Bazaar UK collections, ethnic wear categories, hijabs, style guides, and active products in one place.'
  },
  '/about': {
    title: 'About Us | SASTA BAZAAR - Everyday Luxury',
    description: 'Discover the story behind Sasta Bazaar — bringing graceful, modest Indian ethnic fashion at honest prices.'
  },
  '/contact': {
    title: 'Contact Us | SASTA BAZAAR',
    description: 'Get in touch with Sasta Bazaar customer care for orders, sizing, and custom stitching enquiries.'
  },
  '/size-guide': {
    title: 'Size Guide & Measurements | SASTA BAZAAR',
    description: 'Check UK/India measurements for ladies suits, lehengas, shararas, and kids ethnic wear.'
  },
  '/faqs': {
    title: 'Frequently Asked Questions | SASTA BAZAAR',
    description: 'Answers about shipping, returns, sizing, and custom orders at Sasta Bazaar.'
  }
};

export async function getServerSideProps({ resolvedUrl }) {
  const rawCleanPath = (resolvedUrl || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const segments = rawCleanPath.split('/').filter(Boolean).map((seg) => {
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  });
  const cleanPath = segments.length ? `/${segments.join('/')}` : '/';
  const canonical = `${SITE_URL}${rawCleanPath === '/' ? '' : rawCleanPath}`;

  let seo = STATIC_SEO[cleanPath] || {
    title: 'SASTA BAZAAR UK | Everyday Luxury Ethnic Fashion',
    description: 'Shop ready-to-wear Pakistani & Indian ethnic wear in the UK: suits, lehengas, shararas, kids outfits & hijabs with free UK delivery.'
  };
  let ogImage = `${SITE_URL}/logo.png`;
  let ogType = 'website';
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'SASTA BAZAAR - Everyday Luxury',
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'SASTA BAZAAR',
      url: SITE_URL,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    }
  ];

  try {
    if (segments[0] === 'collection' && segments[1]) {
      const slug = segments[1];
      const { query } = await import('../server/db.js');
      const { value: collection } = await cacheAside(`seo:collection:${slug}`, 300, async () => {
        const result = await query(
          `SELECT
             (EXISTS (SELECT 1 FROM storefront_content WHERE content_key='collection_pages' AND content ? $1)
               OR EXISTS (SELECT 1 FROM products WHERE collection_slug=$1 AND is_active=TRUE)) AS exists,
             (SELECT content->$1->>'title' FROM storefront_content WHERE content_key='collection_pages' LIMIT 1) AS title,
             (SELECT content->$1->>'description' FROM storefront_content WHERE content_key='collection_pages' LIMIT 1) AS description`,
          [slug]
        );
        return result.rows[0] || { exists: false };
      });
      if (!collection.exists) {
        const redirectRes = await query(
          `SELECT to_path, status_code FROM redirects WHERE from_path = $1 LIMIT 1`,
          [cleanPath]
        ).catch(() => ({ rows: [] }));
        if (redirectRes.rows[0]?.to_path) {
          return {
            redirect: {
              destination: redirectRes.rows[0].to_path,
              permanent: Number(redirectRes.rows[0].status_code) === 301
            }
          };
        }
        return { notFound: true };
      }
      const name = collection.title || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      seo = {
        title: `${name} | SASTA BAZAAR`,
        description: `Shop ${name} at Sasta Bazaar — everyday luxury ethnic wear with fast tracked delivery.`
      };
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name,
        url: canonical,
        description: seo.description
      });
    } else if (segments[0] === 'product' && segments[1]) {
      if (REDIRECT_TO_SHOP_HANDLES.has(segments[1])) {
        return {
          redirect: {
            destination: '/shop',
            permanent: false
          }
        };
      }
      const { query } = await import('../server/db.js');
      const { value: product } = await cacheAside(`seo:product:${segments[1]}`, 300, async () => {
        const result = await query(
          `SELECT title, description, price, currency, primary_image, stock, vendor, is_active, collection_slug
           FROM products WHERE handle = $1 OR external_id = $1 LIMIT 1`,
          [segments[1]]
        );
        return result.rows[0] || null;
      });
      if (product && product.is_active === false) {
        const fallbackCollection =
          product.collection_slug && product.collection_slug !== 'test-products'
            ? `/collection/${product.collection_slug}`
            : '/shop';
        return {
          redirect: {
            destination: fallbackCollection,
            permanent: false
          }
        };
      }
      if (!product) {
        const redirectRes = await query(
          `SELECT to_path, status_code FROM redirects WHERE from_path = $1 LIMIT 1`,
          [cleanPath]
        ).catch(() => ({ rows: [] }));
        if (redirectRes.rows[0]?.to_path) {
          return {
            redirect: {
              destination: redirectRes.rows[0].to_path,
              permanent: Number(redirectRes.rows[0].status_code) === 301
            }
          };
        }
        return { notFound: true };
      }
      {
        const p = product;
        const plainDesc = String(p.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        seo = {
          title: `${p.title} | SASTA BAZAAR`,
          description: plainDesc.slice(0, 155) || `Buy ${p.title} at Sasta Bazaar.`
        };
        if (p.primary_image) ogImage = p.primary_image.startsWith('http') ? p.primary_image : `${SITE_URL}${p.primary_image}`;
        ogType = 'product';
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.title,
          image: [ogImage],
          description: seo.description,
          brand: { '@type': 'Brand', name: p.vendor || 'SASTA BAZAAR' },
          offers: {
            '@type': 'Offer',
            url: canonical,
            priceCurrency: p.currency || 'GBP',
            price: Number(p.price || 0).toFixed(2),
            availability: Number(p.stock ?? 1) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
          }
        });
      }
    }
  } catch (error) {
    console.error('[seo:ssr-lookup-failed]', error);
    throw error;
  }

  return {
    props: {
      seo: {
        ...seo,
        canonical,
        ogImage,
        ogType,
        noindex: ['/admin', '/cart', '/track-order', '/account'].some((p) => cleanPath.startsWith(p)),
        jsonLd
      }
    }
  };
}

export default function StorefrontPage({ seo }) {
  return (
    <>
      {seo && (
        <Head>
          <title>{seo.title}</title>
          <meta name="description" content={seo.description} />
          <link rel="canonical" href={seo.canonical} />
          {seo.noindex && <meta name="robots" content="noindex,nofollow" />}
          <meta property="og:type" content={seo.ogType} />
          <meta property="og:title" content={seo.title} />
          <meta property="og:description" content={seo.description} />
          <meta property="og:url" content={seo.canonical} />
          <meta property="og:image" content={seo.ogImage} />
          <meta name="twitter:title" content={seo.title} />
          <meta name="twitter:description" content={seo.description} />
          <meta name="twitter:image" content={seo.ogImage} />
          {seo.jsonLd?.map((schema, idx) => (
            <script
              key={idx}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(schema) }}
            />
          ))}
        </Head>
      )}
      <Storefront />
    </>
  );
}

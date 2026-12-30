import { getAllBlogCategories, getAllPublishedSlugsForFeed } from '../lib/blog-data';
import { getSiteUrl } from '../lib/blog-seo';
import { query } from '../server/db.js';
import { collectionSitemapEntries } from '../lib/seo-rules.js';

export const revalidate = 300;
export const dynamic = 'force-dynamic';

const STATIC_STORE_ROUTES = [
  { path: '/', changeFrequency: 'daily', priority: 1.0 },
  { path: '/shop', changeFrequency: 'daily', priority: 0.9 },
  { path: '/womens-hijab', changeFrequency: 'daily', priority: 0.9 },
  { path: '/womens-hijab/cotton-silk', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/womens-hijab/double-stitched', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/womens-hijab/jersey', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/womens-hijab/chiffon', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/blog', changeFrequency: 'daily', priority: 0.9 },
  { path: '/articles', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/sitemap', changeFrequency: 'weekly', priority: 0.5 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/size-guide', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/faqs', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/customization', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/care-instructions', changeFrequency: 'monthly', priority: 0.5 }
];

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const [posts, categories, catalog, collections] = await Promise.all([
    getAllPublishedSlugsForFeed(),
    getAllBlogCategories(),
    query(`SELECT handle, updated_at FROM products WHERE is_active = TRUE AND handle <> 'test-product' AND collection_slug <> 'test-products' ORDER BY handle`).catch(() => ({ rows: [] })),
    query(`
      SELECT DISTINCT collection_slug AS slug FROM products
      WHERE is_active=TRUE AND collection_slug <> '' AND collection_slug <> 'test-products'
      UNION
      SELECT collection_key.slug FROM storefront_content content_row
        CROSS JOIN LATERAL jsonb_object_keys(content_row.content) AS collection_key(slug)
      WHERE content_row.content_key='collection_pages'
      ORDER BY slug
    `)
  ]);

  const staticEntries = STATIC_STORE_ROUTES.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority
  }));

  const categoryEntries = categories.map((cat) => ({
    url: `${siteUrl}/blog/category/${cat.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7
  }));

  const postEntries = posts
    .filter((p) => !p.noindex)
    .map((post) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt || post.publishedAt),
      changeFrequency: 'weekly',
      priority: 0.8
    }));

  const productEntries = catalog.rows.map((product) => ({
    url: `${siteUrl}/product/${product.handle}`,
    lastModified: product.updated_at ? new Date(product.updated_at) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.7
  }));

  const allEntries = [
    ...staticEntries,
    ...collectionSitemapEntries(
      collections.rows.map((row) => row.slug).filter((slug) => slug && !['test-products', 'admin', 'seo-portal'].includes(slug)),
      siteUrl
    ),
    ...categoryEntries,
    ...postEntries,
    ...productEntries
  ];

  // Never expose admin or SEO portal URLs in sitemap.xml
  return allEntries.filter((entry) => {
    const u = String(entry?.url || '').toLowerCase();
    return !u.includes('/admin') && !u.includes('/seo-portal');
  });
}

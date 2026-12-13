import { getAllBlogCategories, getAllPublishedSlugsForFeed } from '../lib/blog-data';
import { getSiteUrl } from '../lib/blog-seo';
import { query } from '../server/db.js';

export const revalidate = 300;

const STATIC_STORE_ROUTES = [
  { path: '/', changeFrequency: 'daily', priority: 1.0 },
  { path: '/shop', changeFrequency: 'daily', priority: 0.9 },
  { path: '/blog', changeFrequency: 'daily', priority: 0.9 },
  { path: '/collection/ladies-collection', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/collection/casual-wear', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/collection/lehenga-choli', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/collection/sharara-gharara-suits', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/collection/kids-collection', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/collection/unstitched-suits', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/collection/scarves', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/size-guide', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/faqs', changeFrequency: 'monthly', priority: 0.5 }
];

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const [posts, categories, catalog] = await Promise.all([
    getAllPublishedSlugsForFeed(),
    getAllBlogCategories(),
    query(`SELECT handle, updated_at FROM products WHERE is_active = TRUE ORDER BY handle`).catch(() => ({ rows: [] }))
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

  return [...staticEntries, ...categoryEntries, ...postEntries, ...productEntries];
}

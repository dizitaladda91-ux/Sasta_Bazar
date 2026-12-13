import crypto from 'node:crypto';
import { inTransaction, pool, query } from '../server/db.js';
import { uploadToCloudinary } from '../server/services/cloudinary.js';

const dryRun = process.argv.includes('--dry-run');
const isShopifyImage = (value) => /^https:\/\/cdn\.shopify\.com\//i.test(String(value || ''));
const urlToPublicId = (url) => `shopify-${crypto.createHash('sha256').update(url).digest('hex')}`;

async function main() {
  const products = await query('SELECT id,images,primary_image,hover_image FROM products');
  const variants = await query('SELECT id,image_url FROM variants WHERE image_url IS NOT NULL');
  const sources = new Set();
  for (const product of products.rows) {
    for (const image of product.images || []) if (isShopifyImage(image)) sources.add(image);
    if (isShopifyImage(product.primary_image)) sources.add(product.primary_image);
    if (isShopifyImage(product.hover_image)) sources.add(product.hover_image);
  }
  for (const variant of variants.rows) if (isShopifyImage(variant.image_url)) sources.add(variant.image_url);
  if (dryRun) {
    console.log(`Dry run: ${sources.size} unique Shopify images would be copied; database was not changed.`);
    return;
  }

  const copied = new Map();
  for (const source of sources) {
    const result = await uploadToCloudinary({
      fileUrl: source,
      folder: 'sasta-bazaar/products',
      publicId: urlToPublicId(source),
      overwrite: true
    });
    copied.set(source, result.url);
  }

  await inTransaction(async (client) => {
    for (const product of products.rows) {
      const images = (product.images || []).map((image) => copied.get(image) || image);
      const primaryImage = copied.get(product.primary_image) || product.primary_image;
      const hoverImage = copied.get(product.hover_image) || product.hover_image;
      if (images.every((image, index) => image === (product.images || [])[index])
        && primaryImage === product.primary_image && hoverImage === product.hover_image) continue;
      await client.query(
        'UPDATE products SET images=$2,primary_image=$3,hover_image=$4,updated_at=NOW() WHERE id=$1',
        [product.id, images, primaryImage, hoverImage]
      );
    }
    for (const variant of variants.rows) {
      const image = copied.get(variant.image_url);
      if (image) await client.query('UPDATE variants SET image_url=$2 WHERE id=$1', [variant.id, image]);
    }
  });
  console.log(`Copied ${copied.size} Shopify images to Cloudinary and rewrote the catalog URLs.`);
}

main()
  .catch((error) => {
    console.error('Image migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

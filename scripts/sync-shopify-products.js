import { inTransaction, pool } from '../server/db.js';
import { transformShopifyProduct } from '../server/services/shopifyProductTransform.js';

const SOURCE_URL = 'https://sastabazaarclothing.com/products.json?limit=250';
const dryRun = process.argv.includes('--dry-run');
const slugify = (value) => String(value || '').toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

async function fetchPage(page) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`https://sastabazaarclothing.com/products.json?limit=250&page=${page}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(30_000)
      });
      if (!response.ok) throw new Error(`Shopify returned HTTP ${response.status}.`);
      const data = await response.json();
      if (!Array.isArray(data.products)) throw new Error('Shopify returned an invalid product list.');
      return data.products;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
  throw lastError;
}

async function fetchAllProducts() {
  const products = [];
  for (let page = 1; page <= 50; page += 1) {
    const batch = await fetchPage(page);
    if (!batch.length) break;
    products.push(...batch);
    if (batch.length < 250) break;
  }
  return products;
}

async function upsertProduct(client, product) {
  const parentSlug = slugify(product.category) || 'uncategorized';
  const parent = await client.query(
    `INSERT INTO categories (name,slug) VALUES ($1,$2)
     ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
    [product.category, parentSlug]
  );
  const childSlug = `${parentSlug}-${slugify(product.subcategory)}`;
  const child = await client.query(
    `INSERT INTO categories (parent_id,name,slug) VALUES ($1,$2,$3)
     ON CONFLICT (slug) DO UPDATE SET parent_id=EXCLUDED.parent_id,name=EXCLUDED.name RETURNING id`,
    [parent.rows[0].id, product.subcategory, childSlug]
  );
  const existing = await client.query(
    `SELECT id FROM products WHERE external_id=$1 OR handle=$2 LIMIT 1 FOR UPDATE`,
    [product.externalId, product.handle]
  );
  const values = [
    product.externalId, child.rows[0].id, product.handle, product.title, product.rawTitle,
    product.subcategory, product.collectionSlug, product.description, product.price, product.stock,
    product.compareAtPrice, product.discountPercent, product.images, product.sizes, product.colors,
    product.primaryImage, product.hoverImage, product.vendor
  ];
  let productId;
  if (existing.rowCount) {
    const updated = await client.query(
      `UPDATE products SET external_id=$2,category_id=$3,handle=$4,title=$5,raw_title=$6,
         subcategory=$7,collection_slug=$8,description=$9,price=$10,stock=$11,
         compare_at_price=$12,discount_percent=$13,images=$14,sizes=$15,colors=$16,
         primary_image=$17,hover_image=$18,vendor=$19,is_active=TRUE,updated_at=NOW()
       WHERE id=$1 RETURNING id`,
      [existing.rows[0].id, ...values]
    );
    productId = updated.rows[0].id;
  } else {
    const inserted = await client.query(
      `INSERT INTO products
         (external_id,category_id,handle,title,raw_title,subcategory,collection_slug,description,
          price,stock,compare_at_price,discount_percent,images,sizes,colors,primary_image,hover_image,vendor,is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,TRUE)
       RETURNING id`,
      values
    );
    productId = inserted.rows[0].id;
  }

  const variantIds = [];
  for (const variant of product.variants) {
    if (!variant.externalId) throw new Error(`Shopify variant on ${product.handle} has no ID.`);
    variantIds.push(variant.externalId);
    await client.query(
      `INSERT INTO variants
         (external_id,product_id,title,size,color,stock,is_available,price,compare_at_price,image_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (external_id) DO UPDATE SET
         product_id=EXCLUDED.product_id,title=EXCLUDED.title,size=EXCLUDED.size,color=EXCLUDED.color,
         stock=EXCLUDED.stock,is_available=EXCLUDED.is_available,price=EXCLUDED.price,
         compare_at_price=EXCLUDED.compare_at_price,image_url=EXCLUDED.image_url`,
      [variant.externalId, productId, variant.title, variant.size, variant.color, variant.stock,
        variant.available, variant.price, variant.compareAtPrice, variant.image]
    );
  }
  await client.query(
    `UPDATE variants SET stock=0,is_available=FALSE
     WHERE product_id=$1 AND NOT (external_id=ANY($2::text[]))`,
    [productId, variantIds]
  );
}

async function main() {
  console.log(`Fetching catalog from ${SOURCE_URL}`);
  const rawProducts = await fetchAllProducts();
  if (!rawProducts.length) throw new Error('Shopify returned no products; refusing to deactivate the current catalog.');
  const products = rawProducts.map(transformShopifyProduct);
  const externalIds = products.map((product) => product.externalId).filter(Boolean);
  if (externalIds.length !== products.length) throw new Error('At least one Shopify product has no ID.');
  const needingStock = products.filter((product) => product.stock === 0);

  console.log(`Fetched ${products.length} products; ${needingStock.length} have no imported stock and need a stock count.`);
  if (needingStock.length) console.log(`Stock entry required: ${needingStock.map((product) => product.handle).join(', ')}`);
  if (dryRun) {
    console.log('Dry run complete; database was not changed.');
    return;
  }

  await inTransaction(async (client) => {
    for (const product of products) await upsertProduct(client, product);
    await client.query(
      `UPDATE products SET is_active=FALSE,updated_at=NOW()
       WHERE external_id IS NOT NULL AND NOT (external_id=ANY($1::text[]))`,
      [externalIds]
    );
  });
  console.log(`Catalog sync complete: ${products.length} products upserted and ${needingStock.length} need stock entry.`);
}

main()
  .catch((error) => {
    console.error('Shopify sync failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

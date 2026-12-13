import sanitizeHtml from 'sanitize-html';
import { isScarfOrHijabProduct } from './productRules.js';

export function normalizeShopifyHandle(value) {
  return String(value || '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function determineShopifyCategory(product) {
  const handle = String(product.handle || '').toLowerCase();
  const title = String(product.title || '').toLowerCase();
  const type = String(product.product_type || '').toLowerCase();
  const text = `${handle} ${title} ${type}`;
  if (/unstitched/.test(text)) {
    return { category: 'Unstitched Suits', subcategory: 'Unstitched Suits', collectionSlug: 'unstitched-suits' };
  }
  if (/hijab|scarf/.test(text)) {
    return { category: 'Scarves', subcategory: 'Premium Jersey Hijabs', collectionSlug: 'scarves' };
  }
  if (/kids|children/.test(text)) {
    return { category: 'Kids Collection', subcategory: 'Kids Ethnic Wear', collectionSlug: 'kids-collection' };
  }
  if (/lehenga/.test(text)) {
    return { category: 'Ladies Collection', subcategory: 'Lehenga Choli', collectionSlug: 'lehenga-choli' };
  }
  if (/sharara|gharara/.test(text)) {
    return { category: 'Ladies Collection', subcategory: 'Sharara & Gharara Suits', collectionSlug: 'sharara-gharara-suits' };
  }
  if (/dress|gown|saree.?drape/.test(text)) {
    return { category: 'Ladies Collection', subcategory: 'Dresses', collectionSlug: 'dresses' };
  }
  if (/salwar/.test(text)) {
    return { category: 'Ladies Collection', subcategory: 'Salwar Kameez / Suit Sets', collectionSlug: 'salwar-kameez-suit-sets' };
  }
  return { category: 'Ladies Collection', subcategory: 'Casual Everyday Wear Suits', collectionSlug: 'casual-wear' };
}

function optionPosition(options, aliases) {
  return (options || []).findIndex((option) => aliases.includes(String(option.name || '').trim().toLowerCase()));
}

function optionValue(variant, position) {
  if (position < 0) return null;
  const value = variant[`option${position + 1}`];
  if (!value || String(value).trim().toLowerCase() === 'default title') return null;
  return String(value).trim();
}

function parsePrice(value, name) {
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0) throw new TypeError(`Shopify product has an invalid ${name}.`);
  return price;
}

function actualInventory(variant) {
  if (!Object.hasOwn(variant, 'inventory_quantity')) return 0;
  const stock = Number(variant.inventory_quantity);
  return Number.isInteger(stock) && stock >= 0 ? stock : 0;
}

export function transformShopifyProduct(product) {
  const handle = normalizeShopifyHandle(product.handle);
  if (!handle) throw new TypeError('Shopify product has no usable handle.');
  const category = determineShopifyCategory(product);
  const scarf = isScarfOrHijabProduct({ ...category, title: product.title });
  const options = Array.isArray(product.options) ? product.options : [];
  const sizePosition = optionPosition(options, ['size']);
  const colorPosition = optionPosition(options, ['color', 'colour']);
  const sourceVariants = Array.isArray(product.variants) ? product.variants : [];

  const variants = sourceVariants.map((variant) => {
    const price = parsePrice(variant.price, 'variant price');
    const compareValue = variant.compare_at_price == null || variant.compare_at_price === ''
      ? null
      : parsePrice(variant.compare_at_price, 'compare-at price');
    const compareAtPrice = compareValue != null && compareValue > price ? compareValue : null;
    return {
      externalId: variant.id == null ? null : String(variant.id),
      title: String(variant.title || '').trim(),
      size: scarf ? null : optionValue(variant, sizePosition),
      color: optionValue(variant, colorPosition),
      price,
      compareAtPrice,
      stock: actualInventory(variant),
      available: Boolean(variant.available),
      image: variant.featured_image?.src || null
    };
  });
  const firstVariant = variants[0];
  if (!firstVariant) throw new TypeError('Shopify product has no variants.');
  const price = Math.min(...variants.map((variant) => variant.price));
  const compareAtPrice = firstVariant.compareAtPrice;
  const discountPercent = compareAtPrice && compareAtPrice > price
    ? Math.round((compareAtPrice - price) / compareAtPrice * 100)
    : 0;
  const images = (product.images || []).map((image) => image.src).filter((src) => /^https:\/\/cdn\.shopify\.com\//i.test(src || ''));
  const sizes = [...new Set(variants.map((variant) => variant.size).filter(Boolean))];
  const colors = [...new Set(variants.map((variant) => variant.color).filter(Boolean))];

  return {
    externalId: product.id == null ? null : String(product.id),
    handle,
    title: String(product.title || '').replace(/\s+/g, ' ').trim(),
    rawTitle: String(product.title || ''),
    ...category,
    description: sanitizeHtml(String(product.body_html || ''), { allowedSchemesRelative: false }),
    price,
    compareAtPrice,
    discountPercent,
    stock: variants.reduce((sum, variant) => sum + variant.stock, 0),
    images,
    primaryImage: images[0] || '',
    hoverImage: images[1] || images[0] || '',
    sizes,
    colors,
    vendor: String(product.vendor || 'SASTA BAZAAR'),
    available: variants.some((variant) => variant.available),
    variants
  };
}

import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { inTransaction, pool, query } from './db.js';
import {
  clearAuthCookie, clearSeoCookie, optionalAuth, requireAdmin, requireAuth, requireSeoAccess,
  revokeAllUserTokensInDb, setAuthCookie, setSeoCookie, signEmailVerifyToken, signPasswordResetToken,
  signTwoFactorChallenge, verifyEmailVerifyToken, verifyPasswordResetToken, verifyTwoFactorChallenge
} from './middleware/auth.js';
import {
  buildOtpAuthUri, consumeBackupCode, decryptTotpSecret, encryptTotpSecret,
  generateBackupCodes, generateTotpSecret, getVerifiedTotpCounter, verifyTotpCode
} from './services/twoFactor.js';
import { validate } from './middleware/validate.js';
import {
  addressBody, bulkStockUpdateBody, changePasswordBody, checkoutBody, contactBody, customizationBody,
  forgotPasswordBody, loginBody, newsletterBody, orderIdParams, orderStatusBody, pageQuery,
  productCreateBody, productIdParams, productUpdateBody, productsQuery, profileBody, refundBody,
  registerBody, resetPasswordBody, reviewCreateBody, reviewStatusBody, trackingQuery, verifyEmailBody,
  newsletterVerifyBody
} from './validators/index.js';
import { getStripe } from './services/stripe.js';
import { releaseStaleOrders, restoreOrderReservation, syncProductStock } from './services/orders.js';
import { issueOrderRefund } from './services/refunds.js';
import { recordAdminAudit } from './services/auditLog.js';
import { processStripeEvent } from './services/stripe-webhook.js';
import {
  sendAdminNewOrderAlert, sendLoginOtpEmail, sendOrderConfirmationEmail, sendOrderDispatchedEmail, sendOrderStatusUpdateEmail,
  sendPasswordResetEmail, sendVerificationEmail, sendNewsletterVerificationEmail
} from './services/email.js';
import { issueSubscriberCoupon } from './services/newsletterCoupons.js';
import { sanitizeProductHtml } from './services/productHtml.js';
import { appCache, TTL } from './services/cache.js';
import { cacheAside, invalidateRedisPrefix } from './services/redisCache.js';
import { getRedisClient, isRedisEnabled } from './lib/redis.js';
import { sessionStore } from './services/sessionStore.js';
import { renderOrderInvoiceHtml } from './services/invoice.js';
import { matchesTrackingToken } from './services/orderTrackingRules.js';
import { cartStore, getCartKey } from './services/cartStore.js';
import { verifyPassword } from './services/passwordRules.js';
import { inferProductColors, isColorValue } from '../src/data/colorHex.js';
import { calculateCouponDiscount, couponEmailAllowed, hasCouponUsageAvailable } from './services/couponRules.js';
import { getReservationLockKeys, hasReservationCapacity } from './services/reservationRules.js';
import { assertOrderStatusTransition } from './services/orderStatusRules.js';
import {
  assertTopLevelStockAllowed, getIncomingVariants, isScarfOrHijabProduct,
  replaceProductVariants, sortCheckoutItems
} from './services/productRules.js';
import { requireCronSecret } from './middleware/cronAuth.js';
import {
  generalLimiter, loginLimiter, registerLimiter, contactLimiter,
  customizationLimiter, newsletterLimiter, trackLimiter, checkoutLimiter,
  loginPerIpLimiter, loginPerIdentityLimiter
} from './middleware/ratelimit.js';
import blogAdminRouter from './routes/blog.js';
import { validateProductionEnvironment } from './services/runtimeEnv.js';
import { logger } from './lib/logger.js';
import { getHealthStatus } from './services/health.js';
import { getDiscountPercent } from '../src/utils/productDiscount.js';

const app = express();
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV === 'production' && !isRedisEnabled()) {
  throw new Error('Redis must be configured in production (Upstash REST or REDIS_URL).');
}
const route = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);


app.set('trust proxy', 1);
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
  credentials: true
}));
app.use(helmet({
  contentSecurityPolicy: false,
  strictTransportSecurity: process.env.NODE_ENV === 'production' ? undefined : false
}));
app.use('/api/admin', (req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  delete req.headers['if-none-match'];
  delete req.headers['if-modified-since'];
  next();
});

app.post(['/api/webhooks/stripe', '/webhook/stripe'], express.raw({ type: 'application/json', limit: '100kb' }), route(async (req, res) => {
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error('[stripe:webhook] STRIPE_WEBHOOK_SECRET is not configured.');
    return res.status(503).json({ success: false, message: 'Stripe webhooks are not configured.' });
  }
  let event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('[stripe:webhook] Signature verification failed:', err.message);
    return res.status(400).json({ success: false, message: 'Invalid Stripe webhook signature.' });
  }
  const processed = await processStripeEvent(event);
  console.info(`[stripe:webhook] event=${event.type} id=${event.id} processed=${processed}`);
  return res.json({ received: true, duplicate: !processed });
}));

app.use(['/api/seo/blog', '/api/admin/blog'], cookieParser(), express.json({ limit: '6mb' }), blogAdminRouter);
app.get('/api/uploads/db/:id', route(async (req, res) => {
  const result = await query('SELECT mime_type, data FROM uploaded_images WHERE id=$1 LIMIT 1', [String(req.params.id || '')]);
  const row = result.rows[0];
  if (!row) return res.status(404).end();
  res.setHeader('Content-Type', row.mime_type);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.send(row.data);
}));
app.use('/api/uploads', express.static(path.join(process.cwd(), 'public', 'uploads'), { maxAge: '30d' }));

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

let analyticsSchemaReady = false;
async function ensureAnalyticsSchema() {
  if (analyticsSchemaReady) return;
  await query(`
    ALTER TABLE analytics_events
      ADD COLUMN IF NOT EXISTS session_id TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS referrer TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS utm_source TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS utm_medium TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS utm_campaign TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS device_type TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS browser TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS search_query TEXT NOT NULL DEFAULT ''
  `);
  await query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'analytics_events_event_type_check'
      ) THEN
        ALTER TABLE analytics_events DROP CONSTRAINT analytics_events_event_type_check;
      END IF;
      ALTER TABLE analytics_events
        ADD CONSTRAINT analytics_events_event_type_check
        CHECK (event_type IN ('page_view', 'product_view', 'add_to_cart', 'begin_checkout', 'purchase', 'search', 'lead', 'account_created'));
    END $$;
  `);
  await query('CREATE INDEX IF NOT EXISTS analytics_events_created_idx ON analytics_events(created_at DESC)');
  analyticsSchemaReady = true;
}

const ALLOWED_ANALYTICS_EVENTS = new Set([
  'page_view',
  'product_view',
  'add_to_cart',
  'begin_checkout',
  'purchase',
  'search',
  'lead',
  'account_created'
]);

app.post('/api/analytics/events', trackLimiter, route(async (req, res) => {
  await ensureAnalyticsSchema();
  const {
    eventType,
    visitorId,
    sessionId = '',
    pagePath = '',
    productHandle = '',
    referrer = '',
    utmSource = '',
    utmMedium = '',
    utmCampaign = '',
    deviceType = '',
    browser = '',
    searchQuery = ''
  } = req.body || {};
  if (!ALLOWED_ANALYTICS_EVENTS.has(eventType) ||
      typeof visitorId !== 'string' || !/^[a-f0-9-]{36}$/i.test(visitorId) ||
      typeof pagePath !== 'string' || pagePath.length > 300 ||
      typeof productHandle !== 'string' || productHandle.length > 200) {
    return res.status(400).json({ success: false, message: 'Invalid analytics event.' });
  }
  let productId = null;
  if (['product_view', 'add_to_cart'].includes(eventType) && productHandle) {
    const { rows } = await query('SELECT id FROM products WHERE handle = $1 OR external_id = $1 LIMIT 1', [productHandle]);
    productId = rows[0]?.id || null;
  }
  if (['product_view', 'add_to_cart'].includes(eventType) && !productId) {
    return res.status(400).json({ success: false, message: 'Product was not found.' });
  }
  await query(
    `INSERT INTO analytics_events
      (event_type, visitor_id, session_id, product_id, page_path, referrer, utm_source, utm_medium, utm_campaign, device_type, browser, search_query)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      eventType,
      visitorId,
      String(sessionId || '').slice(0, 80),
      productId,
      pagePath.slice(0, 300),
      String(referrer || '').slice(0, 300),
      String(utmSource || '').slice(0, 100),
      String(utmMedium || '').slice(0, 100),
      String(utmCampaign || '').slice(0, 150),
      String(deviceType || '').slice(0, 40),
      String(browser || '').slice(0, 40),
      String(searchQuery || '').slice(0, 150)
    ]
  );
  return res.status(202).json({ success: true });
}));
app.use('/api', (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  if (req.path === '/webhooks/stripe' || req.path.startsWith('/cron/')) return next();
  const originHeader = req.headers.origin || req.headers.referer;
  if (!originHeader) return next();
  try {
    const requestOrigin = new URL(originHeader).origin;
    const hostOrigin = req.headers.host ? `${req.protocol}://${req.headers.host}` : null;
    if (allowedOrigins.includes(requestOrigin) || (hostOrigin && requestOrigin === hostOrigin)) {
      return next();
    }
  } catch {
    // Malformed Origin/Referer
  }
  return res.status(403).json({ success: false, message: 'Cross-site request blocked by CSRF origin check.' });
});
app.use(['/api/auth', '/api/cart', '/api/admin', '/api/seo'], (_req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Vary', 'Cookie');
  next();
});

app.use('/api', generalLimiter);

app.post('/api/orders', (_req, res) => res.status(410).json({
  success: false,
  message: 'Order creation is only available through the secure Stripe checkout.'
}));

const toPublicId = (value) => /^\d+$/.test(String(value)) ? Number(value) : value;
const money = (value) => Math.round(Number(value) * 100) / 100;
const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const categorySlug = (value) => slugify(value) || 'uncategorized';

function collectionSqlFilter(collection) {
  const asSlug = (column) => `REGEXP_REPLACE(REGEXP_REPLACE(LOWER(COALESCE(${column},'')), '[^a-z0-9]+', '-', 'g'), '(^-|-$)', '', 'g')`;
  const assignedCategory = `(p.collection_slug=? OR ${asSlug('c.name')}=? OR ${asSlug('p.subcategory')}=? OR ${asSlug('parent.name')}=?)`;
  const notKids = `(COALESCE(parent.name,'') NOT ILIKE '%kids%' AND COALESCE(c.name,'') NOT ILIKE '%kids%'
    AND COALESCE(p.collection_slug,'') != 'kids-collection' AND p.title !~* '\\m(kids?|girls?)\\M'
    AND COALESCE(p.subcategory,'') !~* '\\m(kids?|girls?)\\M')`;
  if (collection === 'kids-collection') {
    return `(${assignedCategory} OR COALESCE(parent.name,'') ILIKE '%kids%' OR COALESCE(c.name,'') ILIKE '%kids%'
      OR p.collection_slug='kids-collection' OR p.title ~* '\\m(kids?|girls?)\\M' OR COALESCE(p.subcategory,'') ~* '\\m(kids?|girls?)\\M')`;
  }
  if (collection === 'salwar-kameez-suit-sets') {
    return `(${notKids} AND ((${assignedCategory} OR (p.collection_slug IN ('salwar-kameez-suit-sets','casual-wear')
      OR c.name ILIKE '%salwar%' OR parent.name ILIKE '%salwar%' OR p.subcategory ILIKE '%suit%'))
      AND p.title NOT ILIKE '%unstitched%' AND p.subcategory NOT ILIKE '%unstitched%'
      AND c.name NOT ILIKE '%unstitched%' AND parent.name NOT ILIKE '%unstitched%'))`;
  }
  if (collection === 'unstitched-suits') {
    return `(${notKids} AND (${assignedCategory} OR (p.collection_slug='unstitched-suits' OR p.title ILIKE '%unstitched%'
      OR p.subcategory ILIKE '%unstitched%' OR c.name ILIKE '%unstitched%'
      OR parent.name ILIKE '%unstitched%' OR p.description ILIKE '%unstitched%')))`;
  }
  if (collection === 'dresses') {
    return `(${notKids} AND ((${assignedCategory} OR (p.collection_slug='dresses' OR c.name ILIKE '%dress%' OR c.name ILIKE '%gown%'
      OR parent.name ILIKE '%dress%' OR p.subcategory ILIKE '%dress%' OR p.subcategory ILIKE '%gown%'
      OR p.title ILIKE '%dress%' OR p.title ILIKE '%gown%' OR p.title ILIKE '%frock%' OR p.title ILIKE '%anarkali%'))
      AND p.title NOT ILIKE '%unstitched%' AND p.subcategory NOT ILIKE '%unstitched%'
      AND c.name NOT ILIKE '%unstitched%' AND parent.name NOT ILIKE '%unstitched%'))`;
  }
  if (collection === 'lehenga-choli') {
    return `(${notKids} AND (${assignedCategory} OR (p.collection_slug='lehenga-choli' OR c.name ILIKE '%lehenga%' OR c.name ILIKE '%lehnga%'
      OR p.subcategory ILIKE '%lehenga%' OR p.subcategory ILIKE '%lehnga%' OR p.title ILIKE '%lehenga%' OR p.title ILIKE '%lehnga%')))`;
  }
  if (collection === 'sharara-gharara-suits') {
    return `(${notKids} AND (${assignedCategory} OR (p.collection_slug='sharara-gharara-suits' OR c.name ILIKE '%sharara%' OR c.name ILIKE '%gharara%'
      OR p.subcategory ILIKE '%sharara%' OR p.subcategory ILIKE '%gharara%' OR p.title ILIKE '%sharara%' OR p.title ILIKE '%gharara%')))`;
  }
  if (collection === 'casual-wear') {
    return `(${notKids} AND (${assignedCategory} OR p.collection_slug='casual-wear' OR c.name ILIKE '%casual%'
      OR p.subcategory ILIKE '%casual%' OR p.subcategory ILIKE '%everyday%'))`;
  }
  return `(${notKids} AND ${assignedCategory})`;
}
const normalizeOrderReference = (value) => String(value).trim().toUpperCase();
const createOrderReference = () => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bytes = crypto.randomBytes(5);
  let value = 0;
  let bits = 0;
  let reference = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      reference += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
      value &= (1 << bits) - 1;
    }
  }
  return `SB-${reference}`;
};
const withoutImages = (value) => {
  if (Array.isArray(value)) return value.map(withoutImages);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !['image', 'images', 'primaryImage', 'hoverImage'].includes(key))
    .map(([key, entry]) => [key, withoutImages(entry)]));
};

async function getProducts(where = '', values = [], orderBy = '', pagination = null, runQuery = query, includeInactive = false) {
  const queryValues = [...values];
  let pageClause = '';
  if (pagination) {
    queryValues.push(pagination.limit, (pagination.page - 1) * pagination.limit);
    pageClause = ` LIMIT $${queryValues.length - 1} OFFSET $${queryValues.length}`;
  }
  const { rows } = await runQuery(
    `SELECT p.id, p.external_id, p.handle, p.title, p.raw_title, p.category_id,
            p.subcategory, p.collection_slug, p.price, p.compare_at_price,
            p.discount_percent, p.currency, p.stock, p.description, p.sizes,
            p.colors, p.images, p.primary_image, p.hover_image, p.is_active,
            p.vendor, p.is_best_seller, p.is_new_arrival,
            c.name AS subcategory_name,
            COALESCE(parent.name, c.name) AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN categories parent ON parent.id = c.parent_id
     WHERE ${includeInactive ? 'TRUE' : 'p.is_active = TRUE'} ${where} ${orderBy}${pageClause}`,
    queryValues
  );
  if (!rows.length) return [];
  const variants = await runQuery(
    `SELECT v.id, v.external_id, v.product_id, v.title, v.size, v.color,
            v.stock, v.is_available, v.price, v.compare_at_price FROM variants v
     JOIN products p ON p.id = v.product_id WHERE p.id = ANY($1::bigint[])
     ORDER BY v.id`,
    [rows.map((product) => product.id)]
  );
  const variantsByProduct = new Map();
  for (const variant of variants.rows) {
    const key = String(variant.product_id);
    if (!variantsByProduct.has(key)) variantsByProduct.set(key, []);
    variantsByProduct.get(key).push({
      id: toPublicId(variant.external_id || variant.id),
      title: variant.title,
      size: variant.size,
      color: variant.color,
      stock: variant.stock,
      price: Number(variant.price),
      compareAtPrice: variant.compare_at_price == null ? null : Number(variant.compare_at_price),
      available: variant.is_available
    });
  }
  return rows.map((row) => {
    const productVariants = variantsByProduct.get(String(row.id)) || [];
    return {
      id: toPublicId(row.external_id || row.id),
      handle: row.handle,
      title: row.title,
      rawTitle: row.raw_title,
      category: row.category_name || 'Uncategorized',
      subcategory: row.subcategory || row.subcategory_name || '',
      collectionSlug: row.collection_slug,
      price: Number(row.price),
      compareAtPrice: row.compare_at_price == null ? null : Number(row.compare_at_price),
      discountPercent: getDiscountPercent(row.price, row.compare_at_price),
      currency: '£',
      stock: row.stock,
      available: row.stock > 0,
      description: sanitizeProductHtml(row.description),
      images: row.images,
      primaryImage: row.primary_image,
      hoverImage: row.hover_image,
      isActive: row.is_active,
      sizes: isScarfOrHijabProduct({
        category: row.category_name,
        subcategory: row.subcategory || row.subcategory_name,
        collectionSlug: row.collection_slug,
        title: row.title
      })
        ? []
        : (row.sizes.length ? row.sizes : productVariants.map((variant) => variant.size).filter(Boolean)),
      colors: [...new Map([
        ...(Array.isArray(row.colors) ? row.colors : []),
        ...productVariants.map((variant) => variant.color),
        ...inferProductColors({ title: row.title, rawTitle: row.raw_title })
      ].filter(isColorValue).map((color) => [String(color).trim().toLowerCase(), String(color).trim()])).values()],
      vendor: row.vendor,
      isBestSeller: row.is_best_seller,
      isNewArrival: row.is_new_arrival,
      variants: productVariants
    };
  });
}

function formatOrder(row, itemRows) {
  return {
    orderId: row.order_ref,
    customer: {
      name: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
      address: row.shipping_address,
      city: row.shipping_city,
      postcode: row.shipping_postcode
    },
    items: itemRows.map((item) => ({
      id: toPublicId(item.variant_external_id || item.product_external_id || item.variant_id || item.product_id),
      title: item.product_title,
      variantTitle: item.variant_title,
      size: item.size,
      color: item.color,
      price: Number(item.unit_price),
      quantity: item.quantity,
      image: item.image_url,
      handle: item.product_handle
    })),
    subtotal: Number(row.subtotal),
    shipping: Number(row.shipping),
    discount: Number(row.discount),
    refundedAmount: Number(row.refunded_amount || 0),
    total: Number(row.total),
    currency: '£',
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    trackingNumber: row.tracking_number,
    courier: row.courier,
    createdAt: row.created_at
  };
}

async function getOrder(orderId) {
  const result = await query('SELECT * FROM orders WHERE order_ref = $1', [normalizeOrderReference(orderId)]);
  if (!result.rowCount) return null;
  const itemRows = await query(
    `SELECT item.id, item.order_id, item.product_id, item.variant_id, item.product_title, item.variant_title,
            item.size, item.color, item.unit_price, item.quantity, item.line_total,
            COALESCE(NULLIF(item.image_url, ''), NULLIF(variant.image_url, ''), product.primary_image, '') AS image_url,
            variant.external_id AS variant_external_id,
            product.external_id AS product_external_id, product.handle AS product_handle
     FROM order_items item
     LEFT JOIN variants variant ON variant.id = item.variant_id
     LEFT JOIN products product ON product.id = item.product_id
     WHERE item.order_id = $1 ORDER BY item.id`,
    [result.rows[0].id]
  );
  return formatOrder(result.rows[0], itemRows.rows);
}

async function getOrders(where = '', values = [], pagination = null) {
  const queryValues = [...values];
  let pageClause = '';
  if (pagination) {
    queryValues.push(pagination.limit, (pagination.page - 1) * pagination.limit);
    pageClause = ` LIMIT $${queryValues.length - 1} OFFSET $${queryValues.length}`;
  }
  const { rows } = await query(
    `SELECT * FROM orders ${where} ORDER BY created_at DESC${pageClause}`,
    queryValues
  );
  if (!rows.length) return [];
  const itemRows = await query(
    `SELECT item.id, item.order_id, item.product_id, item.variant_id, item.product_title, item.variant_title,
            item.size, item.color, item.unit_price, item.quantity, item.line_total,
            COALESCE(NULLIF(item.image_url, ''), NULLIF(variant.image_url, ''), product.primary_image, '') AS image_url,
            variant.external_id AS variant_external_id,
            product.external_id AS product_external_id, product.handle AS product_handle
     FROM order_items item
     LEFT JOIN variants variant ON variant.id = item.variant_id
     LEFT JOIN products product ON product.id = item.product_id
     WHERE item.order_id = ANY($1::bigint[]) ORDER BY item.order_id, item.id`,
    [rows.map((row) => row.id)]
  );
  const itemsByOrder = new Map(rows.map((row) => [String(row.id), []]));
  for (const item of itemRows.rows) itemsByOrder.get(String(item.order_id)).push(item);
  return rows.map((row) => formatOrder(row, itemsByOrder.get(String(row.id))));
}

async function createProduct(client, input) {
  const price = Number(input.price);
  const compareAtPrice = input.compareAtPrice ? Number(input.compareAtPrice) : null;
  const incomingVariants = getIncomingVariants(input, price, compareAtPrice);

  const parentName = input.category || 'Ladies Collection';
  const parentSlug = categorySlug(parentName);
  const collectionSlug = input.collectionSlug || parentSlug;
  const parent = await client.query(
    `INSERT INTO categories (name, slug) VALUES ($1, $2)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [parentName, parentSlug]
  );
  let categoryId = parent.rows[0].id;
  const subcategory = input.subcategory || 'Casual Everyday Wear Suits';
  const subcategorySlug = `${parentSlug}-${slugify(subcategory)}`;
  const child = await client.query(
    `INSERT INTO categories (parent_id, name, slug) VALUES ($1, $2, $3)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, parent_id = EXCLUDED.parent_id RETURNING id`,
    [categoryId, subcategory, subcategorySlug]
  );
  categoryId = child.rows[0].id;

  const discount = compareAtPrice > price ? Math.round((compareAtPrice - price) / compareAtPrice * 100) : 0;
  const images = Array.isArray(input.images) && input.images.length
    ? input.images
    : ['/products/1E1687CB-99B0-4DF8-B0A1-477F97E542DC-3284e568.png'];
  const colors = Array.isArray(input.colors) ? input.colors : [];
  const isScarf = isScarfOrHijabProduct({
    category: input.category,
    subcategory,
    collectionSlug: parentSlug,
    title: input.title
  });
  const sizes = isScarf
    ? []
    : Array.isArray(input.sizes) && input.sizes.length
      ? input.sizes
      : colors.length ? [] : ['S', 'M', 'L', 'XL', 'XXL'];
  const handle = input.handle || `${slugify(input.title)}-${Date.now()}`;
  const result = await client.query(
    `INSERT INTO products
      (category_id, handle, title, raw_title, subcategory, collection_slug, description, price, stock,
       compare_at_price, discount_percent, images, sizes, colors, primary_image, hover_image, is_new_arrival, is_active)
     VALUES ($1,$2,$3,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,TRUE,TRUE) RETURNING id`,
    [categoryId, handle, input.title, subcategory, collectionSlug, sanitizeProductHtml(input.description),
      price, Number(input.stock) || 0, compareAtPrice, discount, images, sizes, colors, images[0], images[1] || images[0]]
  );
  const productId = result.rows[0].id;
  for (const [index, variant] of incomingVariants.entries()) {
    const totalStock = Math.max(0, Number(input.stock) || 0);
    const variantStock = incomingVariants.length
      ? Math.floor(totalStock / incomingVariants.length) + (index < totalStock % incomingVariants.length ? 1 : 0)
      : 0;
    await client.query(
      `INSERT INTO variants (product_id, external_id, title, size, color, stock, price, compare_at_price, image_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [productId, variant.externalId ?? (variant.id == null ? null : String(variant.id)),
        variant.title || variant.size || variant.color || '', variant.size || null,
        variant.color || null, Number(variant.stock ?? variantStock) || 0, Number(variant.price ?? price),
        variant.compareAtPrice ? Number(variant.compareAtPrice) : compareAtPrice, variant.image || null]
    );
  }
  await syncProductStock(client, productId);
  return productId;
}

const invalidateCatalogCache = async () => {
  appCache.invalidatePrefix('products:');
  appCache.invalidatePrefix('product:');
  appCache.invalidatePrefix('categories:');
  await Promise.all([
    invalidateRedisPrefix('products:'),
    invalidateRedisPrefix('product:'),
    invalidateRedisPrefix('categories:')
  ]);
};

app.get('/api/products', validate({ query: productsQuery }), route(async (req, res) => {
  const { page, limit, category, subcategory, search, filter, sort, collection } = req.validated.query;
  const currentPage = page ?? 1;
  const pageSize = limit ?? 250;

  // Keep catalog responses briefly in process memory. Product mutations invalidate this
  // prefix, so storefront loads avoid repeating the count, product, and variant queries.
  const cacheKey = `products:${JSON.stringify(req.validated.query)}`;
  const { value: response } = await appCache.getOrSet(cacheKey, TTL.ONE_MIN, async () => {
    const values = [];
    const filters = [];
    const addFilter = (sql, value) => {
      values.push(value);
      filters.push(sql.replace(/\?/g, `$${values.length}`));
    };
    if (search) addFilter(`(p.title ILIKE '%' || ? || '%' OR p.handle ILIKE '%' || ? || '%' OR c.name ILIKE '%' || ? || '%')`, search);
    if (category && category !== 'All') addFilter(`(c.name = ? OR parent.name = ?)`, category);
    if (subcategory) addFilter(`c.name = ?`, subcategory);
    if (collection) {
      addFilter(collectionSqlFilter(collection), collection);
    }
    if (filter === 'sale') filters.push('p.discount_percent > 0');
    if (filter === 'new') filters.push('p.is_new_arrival = TRUE');
    if (filter === 'best-seller') filters.push('p.is_best_seller = TRUE');
    const orderBy = {
      'price-low': 'ORDER BY p.price ASC, p.id',
      'price-high': 'ORDER BY p.price DESC, p.id',
      discount: 'ORDER BY p.discount_percent DESC, p.id',
      newest: 'ORDER BY p.is_new_arrival DESC, p.created_at DESC, p.id'
    }[sort] || 'ORDER BY p.created_at DESC, p.id';
    const where = filters.length ? `AND ${filters.join(' AND ')}` : '';
    const count = await query(
      `SELECT COUNT(DISTINCT p.id)::int AS total
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN categories parent ON parent.id = c.parent_id
       WHERE p.is_active = TRUE ${where}`,
      values
    );
    const total = count.rows[0].total;
    const products = await getProducts(
      where,
      values,
      orderBy,
      { page: currentPage, limit: pageSize }
    );
    return {
      success: true,
      count: products.length,
      total,
      page: currentPage,
      pages: Math.ceil(total / pageSize),
      products
    };
  });

  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.json(response);
}));

app.get('/api/products/colors', validate({ query: productsQuery }), route(async (req, res) => {
  const { category, subcategory, collection, style } = req.validated.query;
  const values = [];
  const filters = ['p.is_active = TRUE'];
  const addFilter = (sql, value) => {
    values.push(value);
    filters.push(sql.replace(/\?/g, `$${values.length}`));
  };
  if (category && category !== 'All') addFilter('(c.name = ? OR parent.name = ?)', category);
  if (subcategory) addFilter('c.name = ?', subcategory);
  if (collection) {
    addFilter(collectionSqlFilter(collection), collection);
  }
  const styleKeywords = {
    sharara: ['sharara', 'gharara'],
    'salwar-suit': ['salwar', 'patiala', 'suit'],
    dresses: ['dress', 'gown', 'frock', 'anarkali'],
    lehenga: ['lehenga', 'lehnga', 'chaniya']
  }[style];
  if (styleKeywords) {
    const clauses = styleKeywords.map((keyword) => {
      values.push(`%${keyword}%`);
      const placeholder = `$${values.length}`;
      return `(p.title ILIKE ${placeholder} OR p.subcategory ILIKE ${placeholder} OR p.description ILIKE ${placeholder})`;
    });
    filters.push(`(${clauses.join(' OR ')})`);
  }

  const { rows } = await query(
    `SELECT p.id, p.colors, p.title, p.raw_title
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN categories parent ON parent.id = c.parent_id
     WHERE ${filters.join(' AND ')}`,
    values
  );
  const colorMap = new Map();
  const addColor = (value) => {
    const color = String(value || '').trim();
    const key = color.toLowerCase();
    if (isColorValue(color) && !colorMap.has(key)) colorMap.set(key, color);
  };
  for (const product of rows) {
    for (const color of [
      ...(Array.isArray(product.colors) ? product.colors : []),
      ...inferProductColors({ title: product.title, rawTitle: product.raw_title })
    ]) addColor(color);
  }
  if (rows.length) {
    const { rows: variantColors } = await query(
      `SELECT DISTINCT BTRIM(v.color) AS color
       FROM variants v
       WHERE v.product_id = ANY($1::bigint[])
         AND NULLIF(BTRIM(v.color), '') IS NOT NULL`,
      [rows.map((product) => product.id)]
    );
    for (const row of variantColors) addColor(row.color);
  }
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.json({ success: true, colors: [...colorMap.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })) });
}));

app.get('/api/products/:handle', route(async (req, res) => {
  // Always resolve product detail against the current active catalog state.
  let requestedHandle = String(req.params.handle || '').trim();
  try {
    requestedHandle = decodeURIComponent(requestedHandle);
  } catch {
    // Keep raw param if already decoded or malformed.
  }
  const products = await getProducts('AND (p.handle = $1 OR p.external_id = $1)', [requestedHandle]);
  const product = products[0] || null;
  if (!product) return res.status(404).json({ success: false, message: `Product "${requestedHandle}" not found` });
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.json({ success: true, product });
}));

app.get('/api/products/:handle/reviews', route(async (req, res) => {
  const { rows: productRows } = await query(
    'SELECT id FROM products WHERE (handle = $1 OR external_id = $1) AND is_active = TRUE',
    [req.params.handle]
  );
  if (!productRows.length) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }
  const productId = productRows[0].id;
  const { rows } = await query(
    `SELECT id, reviewer_name AS "reviewerName", rating, title, body, created_at AS "createdAt"
     FROM reviews
     WHERE product_id = $1 AND status = 'published'
     ORDER BY created_at DESC
     LIMIT 100`,
    [productId]
  );
  const totalReviews = rows.length;
  const averageRating = totalReviews
    ? Number((rows.reduce((sum, r) => sum + Number(r.rating), 0) / totalReviews).toFixed(1))
    : 0;
  const breakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: rows.filter((r) => Number(r.rating) === star).length
  }));
  res.json({ success: true, reviews: rows, summary: { totalReviews, averageRating, breakdown } });
}));

app.post('/api/products/:handle/reviews', contactLimiter, optionalAuth, validate({ body: reviewCreateBody }), route(async (req, res) => {
  const { rows: productRows } = await query(
    'SELECT id FROM products WHERE (handle = $1 OR external_id = $1) AND is_active = TRUE',
    [req.params.handle]
  );
  if (!productRows.length) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }
  const productId = productRows[0].id;
  const { reviewerName, reviewerEmail, rating, title, body } = req.validated.body;
  const { rows } = await query(
    `INSERT INTO reviews (product_id, user_id, reviewer_name, reviewer_email, rating, title, body, status)
     VALUES ($1, $2, $3, LOWER($4), $5, $6, $7, 'published')
     RETURNING id, reviewer_name AS "reviewerName", rating, title, body, created_at AS "createdAt"`,
    [productId, req.user?.id || null, reviewerName, reviewerEmail || req.user?.email || '', rating, title || '', body]
  );
  res.status(201).json({ success: true, message: 'Thank you for your review!', review: rows[0] });
}));

app.get('/api/reviews/featured', route(async (_req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.reviewer_name AS "reviewerName", r.rating, r.title, r.body, r.created_at AS "createdAt",
            p.title AS "productTitle", p.handle AS "productHandle"
     FROM reviews r
     JOIN products p ON p.id = r.product_id
     WHERE r.status = 'published' AND p.is_active = TRUE
     ORDER BY r.rating DESC, r.created_at DESC
     LIMIT 6`
  );
  res.json({ success: true, reviews: rows });
}));

app.get('/api/categories', route(async (_req, res) => {
  const { value: categories, hit } = await appCache.getOrSet('categories:all', TTL.FIFTEEN_MIN, async () => {
    const { rows } = await query(`
      SELECT parent.name, parent.slug, parent.description,
             COUNT(DISTINCT p.id)::int AS count,
             COALESCE(array_agg(DISTINCT child.name) FILTER (WHERE child.name IS NOT NULL), '{}') AS subcategories
      FROM categories parent
      LEFT JOIN categories child ON child.parent_id = parent.id
      LEFT JOIN products p ON p.category_id = child.id AND p.is_active = TRUE
      WHERE parent.parent_id IS NULL GROUP BY parent.id ORDER BY parent.sort_order, parent.name
    `);
    return rows.map(({ name, slug, description, count, subcategories }) => ({ name, slug, description, count, subcategories }));
  });
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.json({ success: true, categories });
}));

app.get('/api/storefront/content/:key', route(async (req, res) => {
  const cacheKey = `content:${req.params.key}`;
  const { value: content, hit } = await appCache.getOrSet(cacheKey, TTL.FIFTEEN_MIN, async () => {
    const { rows } = await query('SELECT content FROM storefront_content WHERE content_key = $1', [req.params.key]);
    return rows.length ? withoutImages(rows[0].content) : null;
  });
  if (!content) return res.status(404).json({ success: false, message: 'Store content was not found.' });
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
  res.setHeader('X-Cache', hit ? 'HIT' : 'MISS');
  res.json({ success: true, content });
}));

app.get('/api/config', route(async (_req, res) => {
  const { value: config, hit } = await appCache.getOrSet('site:config', TTL.FIFTEEN_MIN, async () => ({
    siteName: 'SASTA BAZAAR - Everyday Luxury',
    currency: 'GBP',
    symbol: '£',
    freeShippingThreshold: 40,
    standardShipping: 0,
    rates: { GBP: 1, INR: 108, USD: 1.27, EUR: 1.17 }
  }));
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
  res.setHeader('X-Cache', hit ? 'HIT' : 'MISS');
  res.json({ success: true, config });
}));

function resolveCartKey(req, res) {
  if (req.user?.id) return getCartKey({ userId: req.user.id });
  let guestId = req.cookies?.sb_cart_id;
  if (!guestId || !/^[a-zA-Z0-9_-]{8,80}$/.test(guestId)) {
    guestId = crypto.randomUUID();
    res.cookie('sb_cart_id', guestId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000
    });
  }
  return getCartKey({ guestId });
}

app.get('/api/cart', optionalAuth, route(async (req, res) => {
  const cartKey = resolveCartKey(req, res);
  const items = await cartStore.getItems(cartKey);
  res.json({ success: true, cartKey, backend: cartStore.backendKind, items });
}));

app.post('/api/cart/items', optionalAuth, route(async (req, res) => {
  const item = req.body;
  if (!item || !item.id || !item.title) {
    return res.status(400).json({ success: false, message: 'Valid cart item is required.' });
  }
  const cartKey = resolveCartKey(req, res);
  const items = await cartStore.addItem(cartKey, item);
  res.json({ success: true, cartKey, items });
}));

app.patch('/api/cart/items/:itemKey', optionalAuth, route(async (req, res) => {
  const cartKey = resolveCartKey(req, res);
  const items = await cartStore.setItemQuantity(cartKey, req.params.itemKey, Number(req.body?.quantity ?? 1));
  res.json({ success: true, cartKey, items });
}));

app.delete('/api/cart/items/:itemKey', optionalAuth, route(async (req, res) => {
  const cartKey = resolveCartKey(req, res);
  const items = await cartStore.removeItem(cartKey, req.params.itemKey);
  res.json({ success: true, cartKey, items });
}));

app.delete('/api/cart', optionalAuth, route(async (req, res) => {
  const cartKey = resolveCartKey(req, res);
  await cartStore.clearCart(cartKey);
  res.json({ success: true, cartKey, items: [] });
}));

app.post('/api/cart/merge', requireAuth, route(async (req, res) => {
  const guestId = req.cookies?.sb_cart_id;
  const userKey = getCartKey({ userId: req.user.id });
  const guestKey = guestId ? getCartKey({ guestId }) : null;
  const items = await cartStore.mergeCarts(guestKey, userKey);
  res.json({ success: true, cartKey: userKey, items });
}));

app.post('/api/coupons/validate', generalLimiter, route(async (req, res) => {
  const code = String(req.body?.code || '').trim();
  const subtotal = Number(req.body?.subtotal || 0);
  if (!code) {
    return res.status(400).json({ success: false, message: 'Please enter a promo code.' });
  }
  const { rows } = await query(
    `SELECT id, code, discount_type, discount_value, minimum_order, max_redemptions, redemption_count, restricted_email
     FROM coupons
     WHERE UPPER(code)=UPPER($1) AND is_active=TRUE
       AND (starts_at IS NULL OR starts_at <= NOW())
       AND (expires_at IS NULL OR expires_at > NOW())
     LIMIT 1`,
    [code]
  );
  const coupon = rows[0];
  if (!coupon) {
    return res.status(404).json({ success: false, message: 'This promo code is invalid or expired.' });
  }
  if (!hasCouponUsageAvailable(coupon, 0)) {
    return res.status(400).json({ success: false, message: 'This promo code has reached its redemption limit.' });
  }
  const discount = money(calculateCouponDiscount(Math.max(0, subtotal), coupon));
  return res.json({
    success: true,
    code: coupon.code,
    discount,
    discountType: coupon.discount_type,
    discountValue: Number(coupon.discount_value),
    message: `Promo ${coupon.code} applied (-£${discount.toFixed(2)})`
  });
}));

async function createReservedOrder({ req, customer, items, promoCode, orderStatus = 'Awaiting Payment' }) {
  const orderedItems = sortCheckoutItems(items);
  const attemptCreate = async () => {
    const orderRef = createOrderReference();
    const order = await inTransaction(async (client) => {
      const customerIp = req.ip || '';
      for (const lockKey of getReservationLockKeys(customer.email, customerIp)) {
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [lockKey]);
      }
      // Auto-release this customer's own abandoned Stripe checkouts older than 1 minute
      // so retrying checkout after backing out of Stripe never triggers a 429.
      const staleOwnPending = await client.query(
        `SELECT id FROM orders
         WHERE payment_status='Pending' AND order_status='Awaiting Payment' AND payment_method='Stripe'
           AND LOWER(customer_email)=LOWER($1)
           AND created_at < NOW() - INTERVAL '1 minute'
         FOR UPDATE`,
        [customer.email]
      );
      for (const staleRow of staleOwnPending.rows) {
        await restoreOrderReservation(client, staleRow.id);
        await client.query(
          `UPDATE orders SET order_status='Cancelled', payment_status='Failed', updated_at=NOW() WHERE id=$1`,
          [staleRow.id]
        );
      }

      const reservations = await client.query(
        `SELECT COUNT(*) FILTER (WHERE LOWER(customer_email)=LOWER($1))::int AS email_count,
                COUNT(*) FILTER (WHERE $2 <> '' AND customer_ip=$2)::int AS ip_count
         FROM orders
         WHERE payment_status='Pending' AND order_status != 'Cancelled' AND payment_method='Stripe'
           AND created_at > NOW() - INTERVAL '15 minutes'
           AND (LOWER(customer_email)=LOWER($1) OR ($2 <> '' AND customer_ip=$2))`,
        [customer.email, customerIp]
      );
      if (!hasReservationCapacity(reservations.rows[0].email_count, reservations.rows[0].ip_count, 10)) {
        throw Object.assign(new Error('Too many unpaid checkout attempts. Please wait a minute before trying again.'), { status: 429 });
      }
      const variantsById = new Map();
      for (const item of orderedItems) {
        const productResult = await client.query(
          `SELECT id, title, primary_image, is_active FROM products
           WHERE external_id = $1 OR id::text = $1 LIMIT 1 FOR UPDATE`,
          [String(item.productId)]
        );
        if (!productResult.rowCount || !productResult.rows[0].is_active) {
          throw Object.assign(new Error('A product in your bag is unavailable.'), { status: 409 });
        }
        const product = productResult.rows[0];
        let variantResult = item.variantId == null
          ? await client.query(
              `SELECT id, title, size, color, stock, is_available, price
               FROM variants WHERE product_id=$1 AND COALESCE(size,'')=$2 AND COALESCE(color,'')=$3
               FOR UPDATE`,
              [product.id, item.size || '', item.color || '']
            )
          : await client.query(
              `SELECT id, title, size, color, stock, is_available, price
               FROM variants WHERE product_id=$1 AND (external_id=$2 OR id::text=$2) FOR UPDATE`,
              [product.id, String(item.variantId)]
            );
        if (!variantResult.rowCount && item.variantId == null && !item.size) {
          variantResult = await client.query(
            `SELECT id, title, size, color, stock, is_available, price
             FROM variants WHERE product_id=$1 AND COALESCE(color,'')=$2
             ORDER BY is_available DESC, stock DESC, id ASC LIMIT 1 FOR UPDATE`,
            [product.id, item.color || '']
          );
        }
        if (!variantResult.rowCount) {
          throw Object.assign(new Error('A selected product option is no longer available.'), { status: 409 });
        }
        const variant = variantResult.rows[0];
        if (!variant.is_available) {
          throw Object.assign(new Error(`${product.title} is no longer available.`), { status: 409 });
        }
        const key = String(variant.id);
        const existing = variantsById.get(key);
        if (existing) existing.quantity += item.quantity;
        else variantsById.set(key, {
          product, variant, quantity: item.quantity, unitPrice: Number(variant.price)
        });
      }

      const resolvedItems = [...variantsById.values()];
      for (const item of resolvedItems) {
        if (item.variant.stock < item.quantity) {
          throw Object.assign(new Error(`${item.product.title} does not have enough stock for that quantity.`), { status: 409 });
        }
      }
      const subtotal = money(resolvedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
      let coupon = null;
      let discount = 0;
      if (promoCode) {
        const couponResult = await client.query(
          `SELECT id, code, discount_type, discount_value, minimum_order,
                  max_redemptions, redemption_count, restricted_email
           FROM coupons
           WHERE UPPER(code)=UPPER($1) AND is_active=TRUE
             AND (starts_at IS NULL OR starts_at <= NOW())
             AND (expires_at IS NULL OR expires_at > NOW())
           FOR UPDATE`,
          [promoCode]
        );
        coupon = couponResult.rows[0];
        if (!coupon) {
          throw Object.assign(new Error('This promo code is invalid or expired.'), { status: 400 });
        }
        if (!couponEmailAllowed(coupon, customer.email)) {
          throw Object.assign(new Error('This promo code is invalid or expired.'), { status: 400 });
        }
        const pending = await client.query(
          `SELECT COUNT(*)::int AS count FROM orders
           WHERE coupon_id=$1 AND payment_status='Pending' AND payment_method='Stripe'
             AND created_at > NOW() - INTERVAL '30 minutes'`,
          [coupon.id]
        );
        if (!hasCouponUsageAvailable(coupon, pending.rows[0].count)) {
          throw Object.assign(new Error('This promo code has reached its redemption limit.'), { status: 400 });
        }
        discount = money(calculateCouponDiscount(subtotal, coupon));
      }
      const shipping = 0;
      const total = money(Math.max(0, subtotal - discount + shipping));
      const fullShippingAddress = [customer.address, customer.region, customer.country]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
        .join(', ');
      const trackingToken = crypto.randomBytes(32).toString('base64url');
      const inserted = await client.query(
        `INSERT INTO orders
          (order_ref,user_id,coupon_id,customer_name,customer_email,tracking_token,customer_ip,customer_phone,shipping_address,shipping_city,
           shipping_postcode,subtotal,shipping,discount,total,payment_method,payment_status,order_status,courier)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'Pending',$17,'Royal Mail Tracked 48')
         RETURNING id`,
        [orderRef, req.user?.id || null, coupon?.id || null, customer.name, customer.email, trackingToken, customerIp, customer.phone,
          fullShippingAddress, customer.city, customer.postcode, subtotal, shipping, discount, total, 'Stripe', orderStatus]
      );
      const orderId = inserted.rows[0].id;
      const productIds = new Set();
      for (const { product, variant, quantity, unitPrice } of resolvedItems) {
        await client.query('UPDATE variants SET stock=stock-$2 WHERE id=$1', [variant.id, quantity]);
        productIds.add(String(product.id));
        await client.query(
          `INSERT INTO order_items
            (order_id,product_id,variant_id,product_title,variant_title,size,color,image_url,unit_price,quantity,line_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [orderId, product.id, variant.id, product.title, variant.title || '',
            variant.size || '', variant.color || '', product.primary_image || '',
            unitPrice, quantity, money(unitPrice * quantity)]
        );
      }
      for (const productId of productIds) await syncProductStock(client, productId);
      if (req.user?.id) {
        await client.query(
          `UPDATE users
           SET name = CASE WHEN COALESCE(name, '') = '' THEN $2 ELSE name END,
               phone = CASE WHEN $3 <> '' THEN $3 ELSE phone END,
               updated_at = NOW()
           WHERE id = $1`,
          [req.user.id, customer.name, customer.phone || '']
        );
        if (customer.phone || customer.address || customer.city || customer.postcode) {
          await client.query(
            `UPDATE addresses
             SET recipient_name = CASE WHEN COALESCE(recipient_name, '') = '' THEN $2 ELSE recipient_name END,
                 phone = CASE WHEN $3 <> '' THEN $3 ELSE phone END,
                 street = CASE WHEN $4 <> '' THEN $4 ELSE street END,
                 city = CASE WHEN $5 <> '' THEN $5 ELSE city END,
                 region = CASE WHEN $6 <> '' THEN $6 ELSE region END,
                 postal_code = CASE WHEN $7 <> '' THEN $7 ELSE postal_code END
             WHERE id = (SELECT id FROM addresses WHERE user_id=$1 ORDER BY is_default DESC, id LIMIT 1)`,
            [req.user.id, customer.name, customer.phone || '', customer.address || '', customer.city || '', customer.region || '', customer.postcode || '']
          );
        }
      }
      return { id: orderId, orderRef, total, trackingToken };
    });
    await invalidateCatalogCache();
    return order;
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await attemptCreate();
    } catch (error) {
      if (error.code !== '23505' || error.constraint !== 'orders_order_ref_key' || attempt === 2) throw error;
    }
  }
}

app.post('/api/checkout/create-payment-intent', checkoutLimiter, requireAuth, validate({ body: checkoutBody }), route(async (req, res) => {
  const { customer, items, promoCode } = req.validated.body;
  const stripe = getStripe();
  const pendingOrder = await createReservedOrder({
    req,
    customer,
    items,
    promoCode,
    orderStatus: 'Awaiting Payment'
  });

  let paymentIntent;
  try {
    paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(pendingOrder.total * 100),
      currency: 'gbp',
      automatic_payment_methods: { enabled: true },
      receipt_email: customer.email,
      metadata: { order_ref: pendingOrder.orderRef }
    }, { idempotencyKey: pendingOrder.orderRef });
    await query('UPDATE orders SET stripe_payment_intent_id=$2 WHERE id=$1', [pendingOrder.id, paymentIntent.id]);
  } catch (error) {
    if (paymentIntent) {
      try {
        await stripe.paymentIntents.cancel(paymentIntent.id);
      } catch (cancelError) {
        console.error('Unable to cancel an unreturned Stripe payment intent.');
        throw error;
      }
    }
    await inTransaction(async (client) => {
      await client.query(
        `UPDATE orders SET payment_status='Failed', order_status='Cancelled' WHERE id=$1 AND payment_status='Pending'`,
        [pendingOrder.id]
      );
      await restoreOrderReservation(client, pendingOrder.id);
    });
    throw error;
  }

  return res.status(201).json({
    success: true,
    clientSecret: paymentIntent.client_secret,
    orderId: pendingOrder.orderRef,
    total: pendingOrder.total
  });
}));

app.post('/api/checkout/create-checkout-session', checkoutLimiter, requireAuth, validate({ body: checkoutBody }), route(async (req, res) => {
  const { customer, items, promoCode } = req.validated.body;
  const stripe = getStripe();
  const pendingOrder = await createReservedOrder({
    req,
    customer,
    items,
    promoCode,
    orderStatus: 'Awaiting Payment'
  });

  const rawSiteOrigin = (req.headers.origin || process.env.NEXT_PUBLIC_SITE_URL || 'https://sastabazaarclothing.com').trim().replace(/\/+$/, '');
  const siteOrigin = /^https?:\/\//i.test(rawSiteOrigin) ? rawSiteOrigin : `https://${rawSiteOrigin}`;

  let session;
  try {
    const orderRows = await query(
      'SELECT product_title, variant_title, unit_price, quantity FROM order_items WHERE order_id=$1 ORDER BY id',
      [pendingOrder.id]
    );
    const orderHeader = (await query(
      'SELECT subtotal, shipping, discount FROM orders WHERE id=$1',
      [pendingOrder.id]
    )).rows[0] || {};

    const hasDiscount = Number(orderHeader.discount || 0) > 0;
    const lineItems = hasDiscount
      ? [
          {
            price_data: {
              currency: 'gbp',
              product_data: {
                name: `Sasta Bazaar Order ${pendingOrder.orderRef}`,
                description: orderRows.rows.map((r) => `${r.quantity}x ${r.product_title}`).join(', ').slice(0, 450)
              },
              unit_amount: Math.round(pendingOrder.total * 100)
            },
            quantity: 1
          }
        ]
      : [
          ...orderRows.rows.map((row) => ({
            price_data: {
              currency: 'gbp',
              product_data: {
                name: row.product_title,
                ...(row.variant_title ? { description: row.variant_title } : {})
              },
              unit_amount: Math.round(Number(row.unit_price) * 100)
            },
            quantity: Number(row.quantity)
          })),
          ...(Number(orderHeader.shipping || 0) > 0
            ? [
                {
                  price_data: {
                    currency: 'gbp',
                    product_data: { name: 'Tracked Shipping (Royal Mail Tracked 48)' },
                    unit_amount: Math.round(Number(orderHeader.shipping) * 100)
                  },
                  quantity: 1
                }
              ]
            : [])
        ];

    session = await stripe.checkout.sessions.create({
      mode: 'payment',
      expires_at: Math.floor(Date.now() / 1000) + (30 * 60),
      managed_payments: { enabled: false },
      customer_email: customer.email,
      line_items: lineItems,
      payment_intent_data: {
        metadata: { order_ref: pendingOrder.orderRef }
      },
      metadata: { order_ref: pendingOrder.orderRef },
      success_url: `${siteOrigin}/success?session_id={CHECKOUT_SESSION_ID}&orderId=${encodeURIComponent(pendingOrder.orderRef)}`,
      cancel_url: `${siteOrigin}/cancel?orderId=${encodeURIComponent(pendingOrder.orderRef)}`
    }, { idempotencyKey: `cs_${pendingOrder.orderRef}` });

    await query(
      `UPDATE orders SET stripe_checkout_session_id=$2,
         stripe_payment_intent_id=COALESCE($3,stripe_payment_intent_id) WHERE id=$1`,
      [pendingOrder.id, session.id, session.payment_intent
        ? (typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent.id)
        : null]
    );
    console.info(`[stripe:checkout] Created session=${session.id} order=${pendingOrder.orderRef} total=GBP ${pendingOrder.total}`);
  } catch (error) {
    console.error(`[stripe:checkout] Failed for order=${pendingOrder.orderRef}:`, error.message);
    await inTransaction(async (client) => {
      await client.query(
        `UPDATE orders SET payment_status='Failed', order_status='Cancelled' WHERE id=$1 AND payment_status='Pending'`,
        [pendingOrder.id]
      );
      await restoreOrderReservation(client, pendingOrder.id);
    });
    throw error;
  }

  return res.status(201).json({
    success: true,
    url: session.url,
    sessionId: session.id,
    orderId: pendingOrder.orderRef,
    total: pendingOrder.total
  });
}));

app.get('/api/orders/:orderId', trackLimiter, optionalAuth,
  validate({ params: orderIdParams, query: trackingQuery }), route(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Vary', 'Cookie');
    const { orderId } = req.validated.params;
    const { rows } = await query(
      'SELECT id, user_id, customer_email, tracking_token FROM orders WHERE order_ref=$1',
      [normalizeOrderReference(orderId)]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Order not found.' });
    const orderRecord = rows[0];
    const isOwner = req.user && String(req.user.id) === String(orderRecord.user_id);
    const hasValidTrackingToken = matchesTrackingToken(orderRecord.tracking_token, req.validated.query.token);
    if (!isOwner && !hasValidTrackingToken) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    return res.json({ success: true, order: await getOrder(orderId) });
  }));

app.get('/api/orders/:orderId/invoice', trackLimiter, optionalAuth,
  validate({ params: orderIdParams, query: trackingQuery }), route(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Vary', 'Cookie');
    const { orderId } = req.validated.params;
    const { rows } = await query(
      'SELECT id, user_id, customer_email, tracking_token FROM orders WHERE order_ref=$1',
      [normalizeOrderReference(orderId)]
    );
    if (!rows.length) return res.status(404).send('Order not found.');
    const orderRecord = rows[0];
    const isAdmin = req.user?.role === 'admin';
    const isOwner = req.user && String(req.user.id) === String(orderRecord.user_id);
    const hasValidTrackingToken = matchesTrackingToken(orderRecord.tracking_token, req.validated.query.token);
    if (!isAdmin && !isOwner && !hasValidTrackingToken) {
      return res.status(404).send('Order not found.');
    }
    const order = await getOrder(orderId);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(renderOrderInvoiceHtml(order));
  }));

app.post('/api/contact', contactLimiter, validate({ body: contactBody }), route(async (req, res) => {
  const { name, email, orderRef, subject, message } = req.validated.body;
  const id = `INQ-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const { rows } = await query(
    `INSERT INTO inquiries (public_id,type,name,email,order_ref,subject,message,status)
     VALUES ($1,'contact',$2,LOWER($3),$4,$5,$6,'Pending') RETURNING *`,
    [id, name, email, orderRef || null, subject || 'General Inquiry', message]
  );
  res.status(201).json({ success: true, message: 'Inquiry received. We will respond within 24 hours.', inquiry: {
    id, type: 'contact', name: rows[0].name, email: rows[0].email, orderRef: rows[0].order_ref,
    subject: rows[0].subject, message: rows[0].message, status: rows[0].status, createdAt: rows[0].created_at
  } });
}));

app.post('/api/customization', customizationLimiter, validate({ body: customizationBody }), route(async (req, res) => {
  const { name, email, phone, garmentType, details } = req.validated.body;
  const id = `TAILOR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  await query(
    `INSERT INTO inquiries (public_id,type,name,email,phone,garment_type,details,status)
     VALUES ($1,'customization',$2,LOWER($3),$4,$5,$6,'Pending Review')`,
    [id, name, email, phone || '', garmentType || 'Suit Alteration', details]
  );
  res.status(201).json({ success: true, message: 'Tailoring request received. Our coordinator will contact you.',
    request: { id, type: 'customization', name, email, phone: phone || '', garmentType: garmentType || 'Suit Alteration', details, status: 'Pending Review', createdAt: new Date().toISOString() } });
}));

app.post('/api/newsletter', newsletterLimiter, validate({ body: newsletterBody }), route(async (req, res) => {
  const { email } = req.validated.body;
  await ensureEmailVerifiedColumn();
  const user = await query('SELECT email_verified FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1', [email]);
  if (user.rows[0]?.email_verified) {
    const couponCode = await inTransaction(async (client) => {
      await client.query(
        `INSERT INTO subscribers (email,is_active,verified_at)
         VALUES ($1,TRUE,NOW())
         ON CONFLICT (email) DO UPDATE SET is_active=TRUE,verified_at=COALESCE(subscribers.verified_at,NOW())`,
        [email]
      );
      return issueSubscriberCoupon(client, email);
    });
    return res.json({ success: true, message: 'Subscription confirmed. Your single-use discount is ready.', couponCode });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const inserted = await query(
    `INSERT INTO subscribers (email,is_active,verification_token_hash,verification_expires_at)
     VALUES ($1,FALSE,$2,NOW() + INTERVAL '24 hours')
     ON CONFLICT (email) DO UPDATE SET
       verification_token_hash=EXCLUDED.verification_token_hash,
       verification_expires_at=EXCLUDED.verification_expires_at,
       is_active=CASE WHEN subscribers.verified_at IS NULL THEN FALSE ELSE subscribers.is_active END
     WHERE subscribers.verified_at IS NULL
     RETURNING id`,
    [email, tokenHash]
  );
  if (!inserted.rowCount) {
    const couponCode = await inTransaction((client) => issueSubscriberCoupon(client, email));
    return res.json({ success: true, message: 'You are already subscribed. Your single-use discount is ready.', couponCode });
  }
  const siteUrl = (req.headers.origin || process.env.NEXT_PUBLIC_SITE_URL || 'https://sastabazaarclothing.com').replace(/\/+$/, '');
  await sendNewsletterVerificationEmail({
    email,
    verifyUrl: `${siteUrl}/verify-email?subscriberToken=${encodeURIComponent(token)}`
  });
  return res.status(202).json({ success: true, message: 'Check your email to confirm your subscription and receive your unique discount code.' });
}));

app.post('/api/newsletter/verify', validate({ body: newsletterVerifyBody }), route(async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.validated.body.token).digest('hex');
  const couponCode = await inTransaction(async (client) => {
    const subscriber = await client.query(
      `SELECT email FROM subscribers
       WHERE verification_token_hash=$1 AND verification_expires_at > NOW()
       FOR UPDATE`,
      [tokenHash]
    );
    if (!subscriber.rowCount) return null;
    const email = subscriber.rows[0].email;
    await client.query(
      `UPDATE subscribers SET verified_at=NOW(),is_active=TRUE,
         verification_token_hash=NULL,verification_expires_at=NULL WHERE email=$1`,
      [email]
    );
    return issueSubscriberCoupon(client, email);
  });
  if (!couponCode) return res.status(400).json({ success: false, message: 'This subscription link is invalid or expired.' });
  return res.json({ success: true, couponCode, message: 'Subscription confirmed. Your unique single-use discount code is ready.' });
}));

function safeUser(row, address) {
  return {
    id: row.public_id || `USR-${row.id}`,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    emailVerified: Boolean(row.email_verified),
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    joinedAt: row.created_at,
    address: address ? { street: address.street, city: address.city, postalCode: address.postal_code, country: address.country } : null
  };
}

let emailVerifiedColumnReady = false;
let loginOtpTableReady = false;
async function ensureEmailVerifiedColumn() {
  if (emailVerifiedColumnReady) return;
  await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE');
  emailVerifiedColumnReady = true;
}

async function ensureLoginOtpTable() {
  if (loginOtpTableReady) return;
  await query(`CREATE TABLE IF NOT EXISTS auth_login_otps (
    challenge_id UUID PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await query('CREATE INDEX IF NOT EXISTS auth_login_otps_expires_idx ON auth_login_otps(expires_at)');
  loginOtpTableReady = true;
}

async function userWithAddress(email) {
  return query(
    `SELECT u.*, a.street, a.city, a.postal_code, a.country
     FROM users u LEFT JOIN LATERAL
       (SELECT * FROM addresses WHERE user_id = u.id ORDER BY is_default DESC, id LIMIT 1) a ON TRUE
     WHERE LOWER(u.email) = LOWER($1)`,
    [email]
  );
}

async function userWithAddressById(userId) {
  return query(
    `SELECT u.*, a.street, a.city, a.postal_code, a.country
     FROM users u LEFT JOIN LATERAL
       (SELECT * FROM addresses WHERE user_id = u.id ORDER BY is_default DESC, id LIMIT 1) a ON TRUE
     WHERE u.id = $1`,
    [userId]
  );
}

app.post('/api/auth/register', registerLimiter, validate({ body: registerBody }), route(async (req, res) => {
  const { name, email: normalizedEmail, password, phone, newsletter } = req.validated.body;
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const result = await inTransaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO users (public_id,name,email,password_hash,phone)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [`USR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`, name, normalizedEmail, passwordHash, phone || '']
      );
      const user = inserted.rows[0];
      await client.query(
        `INSERT INTO addresses (user_id,street,city,postal_code,country,is_default)
         VALUES ($1,'','London','','United Kingdom',TRUE)`, [user.id]
      );
      if (newsletter) {
        await client.query(
          `INSERT INTO subscribers (email,is_active)
           VALUES ($1,FALSE)
           ON CONFLICT (email) DO NOTHING`, [normalizedEmail]
        );
      }
      return user;
    });
    const { rows } = await userWithAddress(result.email);
    await setAuthCookie(res, result);
    const verifyToken = signEmailVerifyToken(result);
    const siteUrl = (req.headers.origin || process.env.NEXT_PUBLIC_SITE_URL || 'https://sastabazaarclothing.com').replace(/\/+$/, '');
    await sendVerificationEmail({
      name: result.name,
      email: result.email,
      verifyUrl: `${siteUrl}/verify-email?token=${encodeURIComponent(verifyToken)}`
    }).catch(() => {});
    res.status(201).json({ success: true, message: 'Welcome to Sasta Bazaar! Your account has been created.',
      user: safeUser(rows[0], rows[0].street == null ? null : rows[0]) });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ success: false, message: 'An account with this email address already exists. Please log in.' });
    throw error;
  }
}));

app.post('/api/auth/login', loginPerIpLimiter, loginPerIdentityLimiter, loginLimiter, validate({ body: loginBody }), route(async (req, res) => {
  await ensureLoginOtpTable();
  const { email, password } = req.validated.body;
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envAdminPassword = process.env.ADMIN_PASSWORD;

  if (envAdminEmail && envAdminPassword && email === envAdminEmail && password === envAdminPassword) {
    const passwordHash = await bcrypt.hash(envAdminPassword, 12);
    await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Store Admin', $1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash, role = 'admin', updated_at = NOW()`,
      [envAdminEmail, passwordHash]
    );
  }

  const { rows } = await userWithAddress(email);
  if (!(await verifyPassword(password, rows[0]?.password_hash))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  // Email OTP is for customer accounts only. Admins sign in with their
  // password and do not receive an OTP challenge.
  if (rows[0].role === 'admin') {
    await setAuthCookie(res, rows[0]);
    return res.json({
      success: true,
      message: 'Administrator signed in successfully!',
      user: safeUser(rows[0], rows[0].street == null ? null : rows[0])
    });
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const challengeId = crypto.randomUUID();
  const codeHash = crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${challengeId}:${code}`).digest('hex');
  await query('DELETE FROM auth_login_otps WHERE expires_at <= NOW()');
  await query(
    `INSERT INTO auth_login_otps (challenge_id,user_id,code_hash,expires_at)
     VALUES ($1,$2,$3,NOW() + INTERVAL '10 minutes')`,
    [challengeId, rows[0].id, codeHash]
  );
  const delivery = await sendLoginOtpEmail({ name: rows[0].name, email: rows[0].email, code });
  if (!delivery.sent) {
    await query('DELETE FROM auth_login_otps WHERE challenge_id=$1', [challengeId]);
    return res.status(503).json({ success: false, message: 'We could not send your sign-in code. Please try again later.' });
  }
  res.json({
    success: true,
    requiresEmailOtp: true,
    challengeId,
    message: 'A 6-digit sign-in code has been sent to your email.'
  });
}));

// OTP requests carry only a challenge ID, not an email identity. Keep the IP
// limit here and enforce per-challenge attempts in the OTP table instead of
// charging the shared "identity:unknown" login bucket.
app.post('/api/auth/verify-login-otp', loginPerIpLimiter, route(async (req, res) => {
  await ensureLoginOtpTable();
  await ensureEmailVerifiedColumn();
  const challengeId = String(req.body?.challengeId || '').trim();
  const code = String(req.body?.code || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(challengeId) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ success: false, message: 'Enter the 6-digit code from your email.' });
  }
  const normalizedChallengeId = challengeId.toLowerCase();
  const result = await inTransaction(async (client) => {
    const challenge = await client.query(
      `SELECT c.user_id,c.code_hash,c.attempts,u.name,u.email,u.role,u.public_id,u.phone,u.email_verified,u.two_factor_enabled
       FROM auth_login_otps c JOIN users u ON u.id=c.user_id
       WHERE c.challenge_id=$1 AND c.expires_at>NOW() FOR UPDATE OF c`,
      [normalizedChallengeId]
    );
    const row = challenge.rows[0];
    if (!row) return { failure: 'missing_or_expired' };
    if (row.attempts >= 5) return { failure: 'attempt_limit' };
    const suppliedHash = crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${normalizedChallengeId}:${code}`).digest('hex');
    const matches = crypto.timingSafeEqual(Buffer.from(row.code_hash, 'hex'), Buffer.from(suppliedHash, 'hex'));
    if (!matches) {
      await client.query('UPDATE auth_login_otps SET attempts=attempts+1 WHERE challenge_id=$1', [normalizedChallengeId]);
      return { failure: 'code_mismatch' };
    }
    await client.query('DELETE FROM auth_login_otps WHERE challenge_id=$1', [normalizedChallengeId]);
    return { row };
  });
  if (result.failure) {
    console.warn(`[auth:email-otp] Verification failed (${result.failure})`);
    const message = result.failure === 'code_mismatch'
      ? 'That code did not match. Check the latest email and try again.'
      : 'This sign-in code expired or was already used. Please sign in again for a new code.';
    return res.status(401).json({ success: false, message });
  }
  const verifiedChallenge = result.row;
  if (verifiedChallenge.two_factor_enabled) {
    const { rows: twoFactorRows } = await userWithAddressById(verifiedChallenge.user_id);
    if (twoFactorRows[0]?.two_factor_secret) {
      return res.json({
        success: true,
        requires2fa: true,
        challengeToken: signTwoFactorChallenge(twoFactorRows[0]),
        message: 'Email verified. Enter your authenticator code to complete sign in.'
      });
    }
  }
  const { rows } = await userWithAddressById(verifiedChallenge.user_id);
  if (!rows.length) return res.status(401).json({ success: false, message: 'Account no longer exists.' });
  await setAuthCookie(res, rows[0]);
  return res.json({ success: true, message: 'Signed in successfully!', user: safeUser(rows[0], rows[0].street == null ? null : rows[0]) });
}));

app.post('/api/auth/forgot-password', loginPerIpLimiter, loginPerIdentityLimiter, loginLimiter, validate({ body: forgotPasswordBody }), route(async (req, res) => {
  const { email } = req.validated.body;
  const { rows } = await query('SELECT id, public_id, name, email, password_hash FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  if (rows.length && rows[0].password_hash) {
    const user = rows[0];
    const token = signPasswordResetToken(user);
    const uid = user.public_id || `USR-${user.id}`;
    const siteUrl = (req.headers.origin || process.env.NEXT_PUBLIC_SITE_URL || 'https://sastabazaarclothing.com').replace(/\/+$/, '');
    await sendPasswordResetEmail({
      name: user.name,
      email: user.email,
      resetUrl: `${siteUrl}/reset-password?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(token)}`
    }).catch(() => {});
  }
  res.json({ success: true, message: 'If an account exists for that email, a password reset link has been sent.' });
}));

app.post('/api/auth/reset-password', loginPerIpLimiter, loginPerIdentityLimiter, loginLimiter, validate({ body: resetPasswordBody }), route(async (req, res) => {
  const { uid, token, newPassword } = req.validated.body;
  const numericId = /^USR-(\d+)$/i.test(uid) ? Number(uid.slice(4)) : null;
  const { rows } = await query(
    'SELECT id, public_id, password_hash FROM users WHERE public_id = $1 OR ($2::bigint IS NOT NULL AND id = $2)',
    [uid, numericId]
  );
  if (!rows.length) {
    return res.status(400).json({ success: false, message: 'Invalid or expired password reset link.' });
  }
  const user = rows[0];
  try {
    verifyPasswordResetToken(token, user.password_hash);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid or expired password reset link.' });
  }
  const nextHash = await bcrypt.hash(newPassword, 12);
  await query('UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1', [user.id, nextHash]);
  await sessionStore.revokeAllUserSessions(user.id).catch(() => {});
  await revokeAllUserTokensInDb(user.id);
  res.json({ success: true, message: 'Password updated successfully. You can now sign in with your new password.' });
}));

app.put('/api/auth/password', requireAuth, validate({ body: changePasswordBody }), route(async (req, res) => {
  const { currentPassword, newPassword } = req.validated.body;
  const { rows } = await query('SELECT id, password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!rows.length || !(await verifyPassword(currentPassword, rows[0].password_hash))) {
    return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
  }
  const nextHash = await bcrypt.hash(newPassword, 12);
  await query('UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1', [req.user.id, nextHash]);
  res.json({ success: true, message: 'Password updated successfully.' });
}));

app.post('/api/auth/verify-email', loginLimiter, validate({ body: verifyEmailBody }), route(async (req, res) => {
  let payload;
  try {
    payload = verifyEmailVerifyToken(req.validated.body.token);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid or expired verification link.' });
  }
  await ensureEmailVerifiedColumn();
  const verifiedUser = await query(
    'UPDATE users SET email_verified=TRUE,updated_at=NOW() WHERE id=$1 RETURNING email',
    [payload.sub]
  );
  if (!verifiedUser.rowCount) return res.status(400).json({ success: false, message: 'Invalid or expired verification link.' });
  const couponCode = await inTransaction(async (client) => {
    await client.query(
      `UPDATE subscribers SET verified_at=COALESCE(verified_at,NOW()),is_active=TRUE
       WHERE LOWER(email)=LOWER($1)`,
      [verifiedUser.rows[0].email]
    );
    return issueSubscriberCoupon(client, verifiedUser.rows[0].email);
  });
  res.json({
    success: true,
    message: couponCode
      ? `Email verified. Your unique single-use 10% discount code is ${couponCode}.`
      : 'Email address verified successfully!'
  });
}));

app.post('/api/auth/resend-verification', requireAuth, loginLimiter, route(async (req, res) => {
  await ensureEmailVerifiedColumn();
  const { rows } = await query('SELECT id, name, email, email_verified FROM users WHERE id = $1', [req.user.id]);
  if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
  if (rows[0].email_verified) {
    return res.json({ success: true, message: 'Your email is already verified.' });
  }
  const verifyToken = signEmailVerifyToken(rows[0]);
  const siteUrl = (req.headers.origin || process.env.NEXT_PUBLIC_SITE_URL || 'https://sastabazaarclothing.com').replace(/\/+$/, '');
  await sendVerificationEmail({
    name: rows[0].name,
    email: rows[0].email,
    verifyUrl: `${siteUrl}/verify-email?token=${encodeURIComponent(verifyToken)}`
  });
  res.json({ success: true, message: 'Verification email sent! Please check your inbox.' });
}));

app.post('/api/auth/2fa/verify-login', loginPerIpLimiter, loginPerIdentityLimiter, loginLimiter, route(async (req, res) => {
  const challengeToken = String(req.body?.challengeToken || '');
  const code = String(req.body?.code || '').trim();
  if (!challengeToken || !code) {
    return res.status(400).json({ success: false, message: 'Verification code is required.' });
  }
  let payload;
  try {
    payload = verifyTwoFactorChallenge(challengeToken);
  } catch {
    return res.status(401).json({ success: false, message: '2FA session expired. Please sign in again.' });
  }
  const { rows } = await userWithAddressById(payload.sub);
  if (!rows.length || !rows[0].two_factor_enabled || !rows[0].two_factor_secret) {
    return res.status(401).json({ success: false, message: '2FA is not active for this account.' });
  }
  const userRow = rows[0];
  const decryptedSecret = decryptTotpSecret(userRow.two_factor_secret);
  const matchedCounter = getVerifiedTotpCounter(decryptedSecret, code);
  let valid = matchedCounter !== null;
  if (valid) {
    const consumed = await query(
      `UPDATE users SET last_used_totp_counter=$2
       WHERE id=$1 AND (last_used_totp_counter IS NULL OR last_used_totp_counter < $2)
       RETURNING id`,
      [userRow.id, matchedCounter]
    );
    valid = consumed.rowCount === 1;
  }
  if (!valid) {
    const backup = await consumeBackupCode(code, userRow.two_factor_backup_hashes || []);
    if (backup.matched) {
      valid = true;
      await query('UPDATE users SET two_factor_backup_hashes=$2, updated_at=NOW() WHERE id=$1', [userRow.id, backup.remainingHashes]);
    }
  }
  if (!valid) {
    return res.status(401).json({ success: false, message: 'Invalid 2FA or backup code.' });
  }
  await setAuthCookie(res, userRow);
  return res.json({ success: true, message: 'Signed in successfully!', user: safeUser(userRow, userRow.street == null ? null : userRow) });
}));

app.post('/api/auth/2fa/setup', requireAuth, route(async (req, res) => {
  const secret = generateTotpSecret();
  const otpauthUri = buildOtpAuthUri({ email: req.user.email, secret });
  return res.json({ success: true, secret, otpauthUri });
}));

app.post('/api/auth/2fa/enable', requireAuth, route(async (req, res) => {
  const secret = String(req.body?.secret || '').trim().toUpperCase();
  const code = String(req.body?.code || '').trim();
  if (!secret || !verifyTotpCode(secret, code)) {
    return res.status(400).json({ success: false, message: 'Invalid 6-digit code. Check your authenticator app time and try again.' });
  }
  const { plainCodes, hashes } = await generateBackupCodes(6);
  const encryptedSecret = encryptTotpSecret(secret);
  await query(
    `UPDATE users SET two_factor_enabled=TRUE, two_factor_secret=$2, two_factor_backup_hashes=$3, updated_at=NOW()
     WHERE id=$1`,
    [req.user.id, encryptedSecret, hashes]
  );
  return res.json({ success: true, message: 'Two-factor authentication enabled!', backupCodes: plainCodes });
}));

app.post('/api/auth/2fa/disable', requireAuth, route(async (req, res) => {
  const password = String(req.body?.password || '');
  if (!password) {
    return res.status(400).json({ success: false, message: 'Current password is required to disable 2FA.' });
  }
  const { rows } = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
  if (!(await verifyPassword(password, rows[0]?.password_hash))) {
    return res.status(401).json({ success: false, message: 'Incorrect password.' });
  }
  await query(
    `UPDATE users SET two_factor_enabled=FALSE, two_factor_secret='', two_factor_backup_hashes='{}', updated_at=NOW()
     WHERE id=$1`,
    [req.user.id]
  );
  return res.json({ success: true, message: 'Two-factor authentication disabled.' });
}));

app.post('/api/auth/logout', requireAuth, route(async (req, res) => {
  await sessionStore.revokeAllUserSessions(req.user.id);
  await revokeAllUserTokensInDb(req.user.id);
  await clearAuthCookie(res, req);
  res.json({ success: true, message: 'Signed out successfully.' });
}));

app.get('/api/auth/sessions', requireAuth, route(async (req, res) => {
  const activeSessions = await sessionStore.countUserSessions(req.user.id);
  res.json({ success: true, activeSessions, backend: sessionStore.backendKind });
}));

app.post('/api/auth/logout-all', requireAuth, route(async (req, res) => {
  const revoked = await sessionStore.revokeAllUserSessions(req.user.id);
  await revokeAllUserTokensInDb(req.user.id);
  await clearAuthCookie(res);
  res.json({ success: true, revoked, message: 'Signed out from all devices.' });
}));

app.get('/api/auth/session', optionalAuth, route(async (req, res) => {
  if (!req.user) {
    return res.json({ success: true, authenticated: false, user: null });
  }
  const { rows } = await userWithAddressById(req.user.id);
  if (!rows.length) return res.json({ success: true, authenticated: false, user: null });
  return res.json({ success: true, authenticated: true, user: safeUser(rows[0], rows[0].street == null ? null : rows[0]) });
}));

app.get('/api/auth/me', requireAuth, route(async (req, res) => {
  const { rows } = await userWithAddressById(req.user.id);
  if (!rows.length) return res.status(401).json({ success: false, message: 'Authentication is required.' });
  return res.json({ success: true, user: safeUser(rows[0], rows[0].street == null ? null : rows[0]) });
}));

app.get('/api/auth/profile', requireAuth, route(async (req, res) => {
  const { rows } = await userWithAddressById(req.user.id);
  if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
  return res.json({ success: true, user: safeUser(rows[0], rows[0].street == null ? null : rows[0]) });
}));

app.put('/api/auth/profile', requireAuth, validate({ body: profileBody }), route(async (req, res) => {
  const { name, email, phone, address } = req.validated.body;
  try {
    const updated = await inTransaction(async (client) => {
      const current = await client.query('SELECT id, email FROM users WHERE id=$1 FOR UPDATE', [req.user.id]);
      if (!current.rowCount) return null;
      const emailChanged = email && email.toLowerCase() !== current.rows[0].email.toLowerCase();
      if (emailChanged) {
        await ensureEmailVerifiedColumn();
      }
      const user = await client.query(
        `UPDATE users
         SET name = COALESCE($2, name),
             email = COALESCE($3, email),
             phone = COALESCE($4, phone),
             email_verified = CASE WHEN $5 THEN FALSE ELSE email_verified END,
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [req.user.id, name ?? null, email ?? null, phone ?? null, Boolean(emailChanged)]
      );
      if (address) {
        await client.query(
          `UPDATE addresses SET street=COALESCE($2,street), city=COALESCE($3,city),
             postal_code=COALESCE($4,postal_code), country=COALESCE($5,country)
           WHERE user_id=$1 AND is_default=TRUE`,
          [user.rows[0].id, address.street ?? null, address.city ?? null, address.postalCode ?? null, address.country ?? null]
        );
      }
      return user.rows[0];
    });
    if (!updated) return res.status(404).json({ success: false, message: 'User not found' });
    const { rows } = await userWithAddressById(updated.id);
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: safeUser(rows[0], rows[0].street == null ? null : rows[0])
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'That email address is already in use.' });
    }
    throw error;
  }
}));

const mapAddressRow = (row) => ({
  id: row.id,
  label: row.label,
  recipientName: row.recipient_name,
  phone: row.phone,
  street: row.street,
  city: row.city,
  region: row.region,
  postalCode: row.postal_code,
  country: row.country,
  isDefault: Boolean(row.is_default)
});

app.get('/api/auth/addresses', requireAuth, route(async (req, res) => {
  const { rows } = await query(
    `SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, id DESC`,
    [req.user.id]
  );
  res.json({ success: true, addresses: rows.map(mapAddressRow) });
}));

app.post('/api/auth/addresses', requireAuth, validate({ body: addressBody }), route(async (req, res) => {
  const { label, recipientName, phone, street, city, region, postalCode, country, isDefault } = req.validated.body;
  const created = await inTransaction(async (client) => {
    const existing = await client.query('SELECT COUNT(*)::int AS count FROM addresses WHERE user_id=$1', [req.user.id]);
    const shouldBeDefault = isDefault || existing.rows[0].count === 0;
    if (shouldBeDefault) {
      await client.query('UPDATE addresses SET is_default=FALSE WHERE user_id=$1', [req.user.id]);
    }
    const { rows } = await client.query(
      `INSERT INTO addresses (user_id,label,recipient_name,phone,street,city,region,postal_code,country,is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [req.user.id, label, recipientName, phone || '', street, city, region || '', postalCode, country, shouldBeDefault]
    );
    return mapAddressRow(rows[0]);
  });
  res.status(201).json({ success: true, address: created, message: 'Address saved.' });
}));

app.put('/api/auth/addresses/:id', requireAuth, validate({ params: productIdParams, body: addressBody }), route(async (req, res) => {
  const addressId = Number(req.validated.params.id);
  if (!Number.isInteger(addressId) || addressId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid address ID.' });
  }
  const { label, recipientName, phone, street, city, region, postalCode, country, isDefault } = req.validated.body;
  const updated = await inTransaction(async (client) => {
    const own = await client.query('SELECT id FROM addresses WHERE id=$1 AND user_id=$2 FOR UPDATE', [addressId, req.user.id]);
    if (!own.rowCount) return null;
    if (isDefault) {
      await client.query('UPDATE addresses SET is_default=FALSE WHERE user_id=$1', [req.user.id]);
    }
    const { rows } = await client.query(
      `UPDATE addresses
       SET label=$3, recipient_name=$4, phone=$5, street=$6, city=$7, region=$8, postal_code=$9, country=$10,
           is_default=CASE WHEN $11 THEN TRUE ELSE is_default END
       WHERE id=$1 AND user_id=$2 RETURNING *`,
      [addressId, req.user.id, label, recipientName, phone || '', street, city, region || '', postalCode, country, Boolean(isDefault)]
    );
    return mapAddressRow(rows[0]);
  });
  if (!updated) return res.status(404).json({ success: false, message: 'Address not found.' });
  res.json({ success: true, address: updated, message: 'Address updated.' });
}));

app.patch('/api/auth/addresses/:id/default', requireAuth, validate({ params: productIdParams }), route(async (req, res) => {
  const addressId = Number(req.validated.params.id);
  if (!Number.isInteger(addressId) || addressId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid address ID.' });
  }
  const ok = await inTransaction(async (client) => {
    const own = await client.query('SELECT id FROM addresses WHERE id=$1 AND user_id=$2 FOR UPDATE', [addressId, req.user.id]);
    if (!own.rowCount) return false;
    await client.query('UPDATE addresses SET is_default=FALSE WHERE user_id=$1', [req.user.id]);
    await client.query('UPDATE addresses SET is_default=TRUE WHERE id=$1 AND user_id=$2', [addressId, req.user.id]);
    return true;
  });
  if (!ok) return res.status(404).json({ success: false, message: 'Address not found.' });
  res.json({ success: true, message: 'Default address updated.' });
}));

app.delete('/api/auth/addresses/:id', requireAuth, validate({ params: productIdParams }), route(async (req, res) => {
  const addressId = Number(req.validated.params.id);
  if (!Number.isInteger(addressId) || addressId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid address ID.' });
  }
  const deleted = await inTransaction(async (client) => {
    const resDel = await client.query(
      'DELETE FROM addresses WHERE id=$1 AND user_id=$2 RETURNING is_default',
      [addressId, req.user.id]
    );
    if (!resDel.rowCount) return false;
    if (resDel.rows[0].is_default) {
      await client.query(
        `UPDATE addresses SET is_default=TRUE
         WHERE id = (SELECT id FROM addresses WHERE user_id=$1 ORDER BY id DESC LIMIT 1)`,
        [req.user.id]
      );
    }
    return true;
  });
  if (!deleted) return res.status(404).json({ success: false, message: 'Address not found.' });
  res.json({ success: true, message: 'Address removed.' });
}));

app.get('/api/auth/orders', requireAuth, route(async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Vary', 'Cookie');
  return res.json({ success: true, orders: await getOrders('WHERE user_id=$1', [req.user.id]) });
}));

app.get('/api/cron/release-stale-orders', requireCronSecret, route(async (_req, res) => {
  const summary = await releaseStaleOrders();
  const cleanup = await query('DELETE FROM revoked_tokens WHERE expires_at < NOW()');
  return res.json({ success: true, ...summary, revokedTokensRemoved: cleanup.rowCount });
}));

function timingSafeTextEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

app.get('/api/seo/me', requireSeoAccess, route(async (req, res) => {
  return res.json({ success: true, user: req.seoUser });
}));

app.post('/api/seo/login', loginPerIpLimiter, route(async (req, res) => {
  const configuredEmail = String(process.env.SEO_PORTAL_EMAIL || '').trim();
  const configuredPassword = String(process.env.SEO_PORTAL_PASSWORD || '');
  if (!configuredEmail || !configuredPassword) {
    return res.status(503).json({ success: false, message: 'SEO Portal credentials are not configured on the server.' });
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const emailOk = timingSafeTextEqual(email, configuredEmail.toLowerCase());
  const passOk = timingSafeTextEqual(password, configuredPassword);
  if (!emailOk || !passOk) {
    return res.status(401).json({ success: false, message: 'Invalid SEO Portal ID or password.' });
  }
  setSeoCookie(res, configuredEmail);
  return res.json({ success: true, user: { email: configuredEmail, role: 'seo' } });
}));

app.post('/api/seo/logout', (_req, res) => {
  clearSeoCookie(res);
  return res.json({ success: true });
});

app.use('/api/admin', requireAdmin);

app.get('/api/admin/products', route(async (_req, res) => {
  const products = await getProducts('', [], 'ORDER BY p.updated_at DESC, p.id DESC', null, query, true);
  res.json({ success: true, count: products.length, products });
}));

app.get('/api/admin/stats', route(async (_req, res) => {
  const { rows } = await query(`
    SELECT (SELECT COUNT(*) FROM products WHERE is_active=TRUE)::int AS total_products,
      COUNT(*) FILTER (
        WHERE payment_status='Paid' OR order_status NOT IN ('Awaiting Payment','Cancelled')
      )::int AS total_orders,
      COALESCE(SUM(total - refunded_amount) FILTER (WHERE payment_status='Paid'),0)::numeric AS total_sales,
      COUNT(*) FILTER (WHERE order_status='Processing')::int AS pending_orders,
      (SELECT COUNT(*) FROM subscribers WHERE is_active=TRUE)::int AS total_subscribers,
      (SELECT COUNT(*) FROM inquiries)::int AS total_inquiries
    FROM orders
  `);
  const row = rows[0];
  res.json({ success: true, stats: {
    totalProducts: row.total_products, totalOrders: row.total_orders, totalSales: money(row.total_sales),
    currency: '£', pendingOrders: row.pending_orders, totalSubscribers: row.total_subscribers, totalInquiries: row.total_inquiries
  } });
}));

app.get('/api/admin/analytics', route(async (req, res) => {
  await ensureAnalyticsSchema();
  const rawDays = Number(req.query.days || 30);
  const periodDays = [1, 7, 30, 90].includes(rawDays) ? rawDays : 30;
  const intervalStr = `${periodDays} days`;
  const doubleIntervalStr = `${periodDays * 2} days`;

  const [
    summaryRes,
    prevSummaryRes,
    bounceRes,
    ordersRes,
    prevOrdersRes,
    realtimeRes,
    realtimePagesRes,
    recentEventsRes,
    dailyEventsRes,
    dailyOrdersRes,
    sourcesRes,
    campaignsRes,
    devicesRes,
    browsersRes,
    topPagesRes,
    topProductsRes,
    topSearchesRes
  ] = await Promise.all([
    query(`
      SELECT
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'page_view')::int AS visitors,
        COUNT(DISTINCT NULLIF(session_id, '')) FILTER (WHERE event_type = 'page_view')::int AS sessions,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
        COUNT(*) FILTER (WHERE event_type = 'product_view')::int AS product_views,
        COUNT(*) FILTER (WHERE event_type = 'add_to_cart')::int AS cart_adds,
        COUNT(*) FILTER (WHERE event_type = 'begin_checkout')::int AS checkouts_started,
        COUNT(*) FILTER (WHERE event_type = 'purchase')::int AS tracked_purchases,
        COUNT(*) FILTER (WHERE event_type = 'account_created')::int AS account_creations,
        COUNT(*) FILTER (WHERE event_type = 'search')::int AS searches,
        COUNT(*) FILTER (WHERE event_type = 'lead')::int AS leads
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval
    `, [intervalStr]),
    query(`
      SELECT
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'page_view')::int AS visitors,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
        COUNT(*) FILTER (WHERE event_type = 'product_view')::int AS product_views,
        COUNT(*) FILTER (WHERE event_type = 'add_to_cart')::int AS cart_adds
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval AND created_at < NOW() - $2::interval
    `, [doubleIntervalStr, intervalStr]),
    query(`
      WITH sess AS (
        SELECT
          COALESCE(NULLIF(session_id, ''), visitor_id) AS sid,
          COUNT(*) FILTER (WHERE event_type = 'page_view') AS pv
        FROM analytics_events
        WHERE created_at >= NOW() - $1::interval AND event_type = 'page_view'
        GROUP BY 1
      )
      SELECT
        COUNT(*)::int AS total_sessions,
        COUNT(*) FILTER (WHERE pv <= 1)::int AS bounced_sessions
      FROM sess
    `, [intervalStr]),
    query(`
      SELECT
        COUNT(*)::int AS orders_count,
        COALESCE(SUM(total - refunded_amount), 0)::numeric AS revenue
      FROM orders
      WHERE payment_status = 'Paid' AND created_at >= NOW() - $1::interval
    `, [intervalStr]),
    query(`
      SELECT
        COUNT(*)::int AS orders_count,
        COALESCE(SUM(total - refunded_amount), 0)::numeric AS revenue
      FROM orders
      WHERE payment_status = 'Paid' AND created_at >= NOW() - $1::interval AND created_at < NOW() - $2::interval
    `, [doubleIntervalStr, intervalStr]),
    query(`
      SELECT
        COUNT(DISTINCT visitor_id) FILTER (WHERE created_at >= NOW() - INTERVAL '5 minutes')::int AS active_5m,
        COUNT(DISTINCT visitor_id) FILTER (WHERE created_at >= NOW() - INTERVAL '30 minutes')::int AS active_30m
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '30 minutes'
    `),
    query(`
      SELECT page_path, COUNT(*)::int AS views, COUNT(DISTINCT visitor_id)::int AS visitors
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '30 minutes' AND event_type = 'page_view' AND page_path <> ''
      GROUP BY page_path
      ORDER BY views DESC
      LIMIT 6
    `),
    query(`
      SELECT ae.event_type, ae.page_path, ae.device_type, ae.utm_source, ae.search_query, ae.created_at, p.title AS product_title
      FROM analytics_events ae
      LEFT JOIN products p ON p.id = ae.product_id
      ORDER BY ae.created_at DESC
      LIMIT 15
    `),
    query(`
      SELECT
        TO_CHAR(DATE_TRUNC('day', created_at), 'YYYY-MM-DD') AS day,
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'page_view')::int AS visitors,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
        COUNT(*) FILTER (WHERE event_type = 'product_view')::int AS product_views,
        COUNT(*) FILTER (WHERE event_type = 'add_to_cart')::int AS cart_adds
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval
      GROUP BY 1
      ORDER BY 1 ASC
    `, [intervalStr]),
    query(`
      SELECT
        TO_CHAR(DATE_TRUNC('day', created_at), 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS orders,
        COALESCE(SUM(total - refunded_amount), 0)::numeric AS revenue
      FROM orders
      WHERE payment_status = 'Paid' AND created_at >= NOW() - $1::interval
      GROUP BY 1
      ORDER BY 1 ASC
    `, [intervalStr]),
    query(`
      SELECT
        CASE
          WHEN utm_source <> '' THEN LOWER(utm_source)
          WHEN referrer ILIKE '%instagram%' THEN 'instagram'
          WHEN referrer ILIKE '%facebook%' OR referrer ILIKE '%fb.com%' THEN 'facebook'
          WHEN referrer ILIKE '%google%' THEN 'google'
          WHEN referrer ILIKE '%tiktok%' THEN 'tiktok'
          WHEN referrer <> '' THEN regexp_replace(LOWER(referrer), '^https?://(www\\.)?([^/]+).*$', '\\2')
          ELSE 'direct'
        END AS source,
        COALESCE(NULLIF(LOWER(utm_medium), ''), CASE WHEN referrer <> '' THEN 'referral' ELSE 'none' END) AS medium,
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval
      GROUP BY 1, 2
      ORDER BY visitors DESC, page_views DESC
      LIMIT 10
    `, [intervalStr]),
    query(`
      SELECT utm_campaign AS campaign, COALESCE(NULLIF(utm_source, ''), 'unknown') AS source,
             COUNT(DISTINCT visitor_id)::int AS visitors, COUNT(*)::int AS events
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval AND utm_campaign <> ''
      GROUP BY 1, 2
      ORDER BY visitors DESC
      LIMIT 10
    `, [intervalStr]),
    query(`
      SELECT COALESCE(NULLIF(device_type, ''), 'Unknown') AS device, COUNT(DISTINCT visitor_id)::int AS visitors
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval
      GROUP BY 1
      ORDER BY visitors DESC
    `, [intervalStr]),
    query(`
      SELECT COALESCE(NULLIF(browser, ''), 'Unknown') AS browser, COUNT(DISTINCT visitor_id)::int AS visitors
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval
      GROUP BY 1
      ORDER BY visitors DESC
      LIMIT 6
    `, [intervalStr]),
    query(`
      SELECT page_path, COUNT(*)::int AS views, COUNT(DISTINCT visitor_id)::int AS visitors
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval AND event_type = 'page_view' AND page_path <> ''
      GROUP BY page_path
      ORDER BY views DESC
      LIMIT 10
    `, [intervalStr]),
    query(`
      SELECT p.id, p.handle, p.title, p.primary_image,
             COUNT(*) FILTER (WHERE ae.event_type = 'product_view')::int AS views,
             COUNT(*) FILTER (WHERE ae.event_type = 'add_to_cart')::int AS cart_adds
      FROM analytics_events ae
      JOIN products p ON p.id = ae.product_id
      WHERE ae.created_at >= NOW() - $1::interval AND ae.event_type IN ('product_view', 'add_to_cart')
      GROUP BY p.id, p.handle, p.title, p.primary_image
      ORDER BY views DESC, cart_adds DESC
      LIMIT 10
    `, [intervalStr]),
    query(`
      SELECT LOWER(TRIM(search_query)) AS query, COUNT(*)::int AS count
      FROM analytics_events
      WHERE created_at >= NOW() - $1::interval AND event_type = 'search' AND TRIM(search_query) <> ''
      GROUP BY 1
      ORDER BY count DESC
      LIMIT 10
    `, [intervalStr])
  ]);

  const cur = summaryRes.rows[0] || {};
  const prev = prevSummaryRes.rows[0] || {};
  const bounce = bounceRes.rows[0] || {};
  const ord = ordersRes.rows[0] || {};
  const prevOrd = prevOrdersRes.rows[0] || {};
  const rt = realtimeRes.rows[0] || {};

  const visitors = Number(cur.visitors || 0);
  const pageViews = Number(cur.page_views || 0);
  const totalSessions = Math.max(Number(bounce.total_sessions || 0), Number(cur.sessions || 0), visitors);
  const bouncedSessions = Number(bounce.bounced_sessions || 0);
  const ordersCount = Number(ord.orders_count || 0);
  const revenue = Number(ord.revenue || 0);
  const prevRevenue = Number(prevOrd.revenue || 0);

  // Fill every calendar day in the selected period so trend charts are continuous
  const eventsByDay = new Map(dailyEventsRes.rows.map((r) => [r.day, r]));
  const ordersByDay = new Map(dailyOrdersRes.rows.map((r) => [r.day, r]));
  const dailyTrend = [];
  const today = new Date();
  for (let offset = periodDays - 1; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const ev = eventsByDay.get(key) || {};
    const od = ordersByDay.get(key) || {};
    dailyTrend.push({
      date: key,
      label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      visitors: Number(ev.visitors || 0),
      pageViews: Number(ev.page_views || 0),
      productViews: Number(ev.product_views || 0),
      cartAdds: Number(ev.cart_adds || 0),
      orders: Number(od.orders || 0),
      revenue: Number(od.revenue || 0)
    });
  }

  const totalDeviceVisitors = devicesRes.rows.reduce((s, r) => s + Number(r.visitors || 0), 0) || 1;
  const totalBrowserVisitors = browsersRes.rows.reduce((s, r) => s + Number(r.visitors || 0), 0) || 1;

  res.json({
    success: true,
    periodDays,
    analytics: {
      visitors,
      prevVisitors: Number(prev.visitors || 0),
      sessions: totalSessions,
      pageViews,
      prevPageViews: Number(prev.page_views || 0),
      productViews: Number(cur.product_views || 0),
      prevProductViews: Number(prev.product_views || 0),
      cartAdds: Number(cur.cart_adds || 0),
      prevCartAdds: Number(prev.cart_adds || 0),
      checkoutsStarted: Number(cur.checkouts_started || 0),
      purchases: ordersCount,
      trackedPurchases: Number(cur.tracked_purchases || 0),
      accountCreations: Number(cur.account_creations || 0),
      searches: Number(cur.searches || 0),
      leads: Number(cur.leads || 0),
      revenue,
      prevRevenue,
      avgOrderValue: ordersCount > 0 ? Number((revenue / ordersCount).toFixed(2)) : 0,
      conversionRate: visitors > 0 ? Number(((ordersCount / visitors) * 100).toFixed(2)) : 0,
      bounceRate: totalSessions > 0 ? Number(((bouncedSessions / totalSessions) * 100).toFixed(1)) : 0,
      pagesPerSession: totalSessions > 0 ? Number((pageViews / totalSessions).toFixed(2)) : 0,
      realtime: {
        active5m: Number(rt.active_5m || 0),
        active30m: Number(rt.active_30m || 0),
        activePages: realtimePagesRes.rows.map((r) => ({
          pagePath: r.page_path,
          views: Number(r.views || 0),
          visitors: Number(r.visitors || 0)
        })),
        recentEvents: recentEventsRes.rows.map((r) => ({
          eventType: r.event_type,
          pagePath: r.page_path,
          deviceType: r.device_type,
          utmSource: r.utm_source,
          searchQuery: r.search_query,
          productTitle: r.product_title,
          createdAt: r.created_at
        }))
      },
      dailyTrend,
      funnel: {
        visitors,
        productViews: Number(cur.product_views || 0),
        cartAdds: Number(cur.cart_adds || 0),
        checkoutsStarted: Number(cur.checkouts_started || 0),
        purchases: Math.max(ordersCount, Number(cur.tracked_purchases || 0))
      },
      trafficSources: sourcesRes.rows.map((r) => ({
        source: r.source,
        medium: r.medium,
        visitors: Number(r.visitors || 0),
        pageViews: Number(r.page_views || 0)
      })),
      campaigns: campaignsRes.rows.map((r) => ({
        campaign: r.campaign,
        source: r.source,
        visitors: Number(r.visitors || 0),
        events: Number(r.events || 0)
      })),
      devices: devicesRes.rows.map((r) => ({
        device: r.device,
        visitors: Number(r.visitors || 0),
        percentage: Math.round((Number(r.visitors || 0) / totalDeviceVisitors) * 100)
      })),
      browsers: browsersRes.rows.map((r) => ({
        browser: r.browser,
        visitors: Number(r.visitors || 0),
        percentage: Math.round((Number(r.visitors || 0) / totalBrowserVisitors) * 100)
      })),
      topPages: topPagesRes.rows.map((r) => ({
        pagePath: r.page_path,
        views: Number(r.views || 0),
        visitors: Number(r.visitors || 0)
      })),
      topProducts: topProductsRes.rows.map((r) => ({
        id: r.id,
        handle: r.handle,
        title: r.title,
        primaryImage: r.primary_image,
        views: Number(r.views || 0),
        cartAdds: Number(r.cart_adds || 0)
      })),
      topSearches: topSearchesRes.rows.map((r) => ({
        query: r.query,
        count: Number(r.count || 0)
      }))
    }
  });
}));

app.get('/api/admin/orders', validate({ query: pageQuery }), route(async (req, res) => {
  const { page, limit } = req.validated.query;
  const count = await query('SELECT COUNT(*)::int AS total FROM orders');
  const total = count.rows[0].total;
  const orders = await getOrders('', [], { page, limit });
  res.json({ success: true, orders, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

app.patch('/api/admin/orders/:orderId', validate({ params: orderIdParams, body: orderStatusBody }), route(async (req, res) => {
  const { orderStatus, trackingNumber, courier } = req.validated.body;
  const updated = await inTransaction(async (client) => {
    const current = await client.query(
      'SELECT id,order_ref,customer_name,customer_email,order_status,payment_status,payment_method FROM orders WHERE order_ref=$1 FOR UPDATE',
      [normalizeOrderReference(req.validated.params.orderId)]
    );
    if (!current.rowCount) return null;
    const row = current.rows[0];
    if (orderStatus) {
      assertOrderStatusTransition(row.order_status, orderStatus, row.payment_status);
    }
    await client.query(
      `UPDATE orders
       SET order_status=COALESCE($2,order_status),
           tracking_number=COALESCE($3,tracking_number),
           courier=COALESCE($4,courier)
       WHERE id=$1`,
      [row.id, orderStatus || null, trackingNumber || null, courier || null]
    );
    if (orderStatus === 'Cancelled' && row.order_status !== 'Cancelled') {
      await restoreStock(client, row.id);
    }
    return {
      orderRef: row.order_ref,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      statusChanged: Boolean(orderStatus && row.order_status !== orderStatus),
      trackingUpdated: Boolean((trackingNumber || courier) && ['Dispatched', 'Shipped'].includes(orderStatus || row.order_status))
    };
  });
  if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
  await recordAdminAudit({
    adminId: req.user?.id,
    action: 'order.status_updated',
    targetType: 'order',
    targetId: updated.orderRef,
    details: { orderStatus, trackingNumber, courier },
    ip: req.ip
  });

  const order = await getOrder(req.validated.params.orderId);
  let emailResult = { sent: false };
  if (updated.statusChanged || updated.trackingUpdated) {
    const tracking = await query('SELECT tracking_token FROM orders WHERE order_ref=$1', [updated.orderRef]);
    emailResult = await sendOrderStatusUpdateEmail({
      orderRef: updated.orderRef,
      customerName: updated.customerName,
      customerEmail: updated.customerEmail,
      orderStatus: order.orderStatus,
      trackingNumber: order.trackingNumber,
      courier: order.courier,
      trackingToken: tracking.rows[0]?.tracking_token
    });
  }
  res.json({ success: true, message: 'Order status updated', order, emailSent: Boolean(emailResult?.sent) });
}));

app.post('/api/admin/products', validate({ body: productCreateBody }), route(async (req, res) => {
  const productId = await inTransaction((client) => createProduct(client, req.validated.body));
  await invalidateCatalogCache();
  const product = (await getProducts('AND p.id=$1', [productId]))[0];
  await recordAdminAudit({
    adminId: req.user?.id,
    action: 'product.created',
    targetType: 'product',
    targetId: productId,
    details: { handle: product.handle, isActive: product.isActive },
    ip: req.ip
  });
  res.status(201).json({ success: true, message: 'Product added successfully', product });
}));

app.post('/api/admin/products/bulk-stock', validate({ body: bulkStockUpdateBody }), route(async (req, res) => {
  const { items } = req.validated.body;
  let updatedCount = 0;
  let skippedCount = 0;
  const visibilityChanges = [];

  await inTransaction(async (client) => {
    for (const entry of items) {
      let productRow = null;
      if (entry.id != null) {
        const byId = await client.query(
          'SELECT id, stock, price, compare_at_price, is_active, handle FROM products WHERE id::text = $1 OR external_id = $1 FOR UPDATE',
          [String(entry.id)]
        );
        productRow = byId.rows[0] || null;
      }
      if (!productRow && entry.handle) {
        const byHandle = await client.query(
          'SELECT id, stock, price, compare_at_price, is_active, handle FROM products WHERE handle = $1 FOR UPDATE',
          [entry.handle]
        );
        productRow = byHandle.rows[0] || null;
      }
      if (!productRow) {
        skippedCount += 1;
        continue;
      }

      const productId = productRow.id;
      const availText = (entry.availability || '').trim().toLowerCase();
      let targetStock = entry.stock !== undefined ? Math.max(0, Number(entry.stock) || 0) : Number(productRow.stock || 0);
      if (['out of stock', 'out_of_stock', 'out', 'unavailable', 'no', 'false', '0'].includes(availText)) {
        targetStock = 0;
      } else if (['in stock', 'in_stock', 'available', 'yes', 'true'].includes(availText) && entry.stock === undefined && targetStock <= 0) {
        targetStock = 10;
      }

      const variants = await client.query('SELECT id FROM variants WHERE product_id = $1 ORDER BY id FOR UPDATE', [productId]);
      if (variants.rowCount > 0) {
        const base = Math.floor(targetStock / variants.rowCount);
        const rem = targetStock % variants.rowCount;
        for (let idx = 0; idx < variants.rows.length; idx += 1) {
          await client.query('UPDATE variants SET stock = $2 WHERE id = $1', [
            variants.rows[idx].id,
            base + (idx < rem ? 1 : 0)
          ]);
        }
        await syncProductStock(client, productId);
      } else {
        await client.query('UPDATE products SET stock = $2, updated_at = NOW() WHERE id = $1', [productId, targetStock]);
      }

      const nextPrice = entry.price !== undefined ? Number(entry.price) : Number(productRow.price);
      const nextCompare = entry.compareAtPrice === undefined
        ? (productRow.compare_at_price != null ? Number(productRow.compare_at_price) : null)
        : entry.compareAtPrice;
      const nextDiscount = nextCompare != null && nextCompare > nextPrice
        ? Math.round(((nextCompare - nextPrice) / nextCompare) * 100)
        : 0;

      await client.query(
        `UPDATE products
         SET price = $2,
             compare_at_price = $3,
             discount_percent = $4,
             is_active = COALESCE($5, is_active),
             updated_at = NOW()
         WHERE id = $1`,
        [productId, nextPrice, nextCompare, nextDiscount, entry.isActive ?? null]
      );
      if (entry.isActive !== undefined && entry.isActive !== productRow.is_active) {
        visibilityChanges.push({ id: productId, handle: productRow.handle, from: productRow.is_active, to: entry.isActive });
      }
      if (variants.rowCount > 0 && (entry.price !== undefined || entry.compareAtPrice !== undefined)) {
        await client.query('UPDATE variants SET price = $2, compare_at_price = $3 WHERE product_id = $1', [
          productId,
          nextPrice,
          nextCompare
        ]);
      }

      updatedCount += 1;
    }
  });

  await invalidateCatalogCache();
  for (const change of visibilityChanges) {
    await recordAdminAudit({
      adminId: req.user?.id,
      action: 'product.visibility_changed',
      targetType: 'product',
      targetId: change.id,
      details: { handle: change.handle, from: change.from, to: change.to, source: 'bulk_stock_upload' },
      ip: req.ip
    });
  }
  res.json({
    success: true,
    updatedCount,
    skippedCount,
    message: `Updated ${updatedCount} product(s)${skippedCount ? ` (${skippedCount} skipped)` : ''}.`
  });
}));

app.put('/api/admin/products/:id', validate({ params: productIdParams, body: productUpdateBody }), route(async (req, res) => {
  const productResult = await query(
    'SELECT id FROM products WHERE external_id=$1 OR id::text=$1 LIMIT 1', [req.validated.params.id]
  );
  if (!productResult.rowCount) return res.status(404).json({ success: false, message: 'Product not found' });
  const productId = productResult.rows[0].id;
  const fields = req.validated.body;
  let previousIsActive = null;
  await inTransaction(async (client) => {
    const locked = await client.query('SELECT id FROM products WHERE id=$1 FOR UPDATE', [productId]);
    if (!locked.rowCount) throw Object.assign(new Error('Product not found'), { status: 404 });
    const runQuery = (text, values) => client.query(text, values);
    const existing = (await getProducts('AND p.id=$1', [productId], '', null, runQuery, true))[0];
    if (!existing) throw Object.assign(new Error('Product not found'), { status: 404 });
    previousIsActive = existing.isActive;
    const updated = {
      title: fields.title ?? existing.title,
      description: sanitizeProductHtml(fields.description ?? existing.description),
      price: fields.price ?? existing.price,
      compareAtPrice: fields.compareAtPrice === undefined ? existing.compareAtPrice : fields.compareAtPrice,
      stock: fields.stock ?? existing.stock,
      category: fields.category ?? existing.category,
      subcategory: fields.subcategory ?? existing.subcategory,
      collectionSlug: fields.collectionSlug ?? existing.collectionSlug,
      images: fields.images ?? existing.images,
      sizes: fields.sizes ?? existing.sizes,
      colors: fields.colors ?? existing.colors,
      isBestSeller: fields.isBestSeller ?? existing.isBestSeller,
      isNewArrival: fields.isNewArrival ?? existing.isNewArrival,
      isActive: fields.isActive ?? existing.isActive
    };
    const price = Number(updated.price);
    const compareAtPrice = updated.compareAtPrice == null ? null : Number(updated.compareAtPrice);
    const discount = compareAtPrice > price ? Math.round((compareAtPrice - price) / compareAtPrice * 100) : 0;
    const categoryName = updated.category || existing.category;
    const parentSlug = categorySlug(categoryName);
    const category = await client.query(
      `INSERT INTO categories (name,slug) VALUES ($1,$2)
       ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
      [categoryName, parentSlug]
    );
    const categoryId = (await client.query(
      `INSERT INTO categories (parent_id,name,slug) VALUES ($1,$2,$3)
       ON CONFLICT (slug) DO UPDATE SET parent_id=EXCLUDED.parent_id,name=EXCLUDED.name RETURNING id`,
      [category.rows[0].id, updated.subcategory || 'Uncategorized',
        `${parentSlug}-${slugify(updated.subcategory || 'Uncategorized')}`]
    )).rows[0].id;
    await client.query(
      `UPDATE products SET title=$2,raw_title=$3,description=$4,price=$5,stock=$6,compare_at_price=$7,
        discount_percent=$8,images=$9,sizes=$10,colors=$11,primary_image=$12,hover_image=$13,is_best_seller=$14,
        is_new_arrival=$15,category_id=$16,subcategory=$17,collection_slug=$18,is_active=$19,updated_at=NOW()
       WHERE id=$1`,
      [productId, updated.title, updated.title, updated.description || '',
        price, Number(updated.stock) || 0, compareAtPrice, discount, updated.images || [], updated.sizes || [], updated.colors || [],
        updated.images?.[0] || '', updated.images?.[1] || updated.images?.[0] || '', Boolean(updated.isBestSeller),
        Boolean(updated.isNewArrival), categoryId, updated.subcategory || '', updated.collectionSlug || '', Boolean(updated.isActive)]
    );
    if (!Array.isArray(fields.variants)) {
      await client.query('UPDATE variants SET price=$2,compare_at_price=$3 WHERE product_id=$1', [productId, price, compareAtPrice]);
      if (fields.stock !== undefined) {
        const variants = await client.query('SELECT id FROM variants WHERE product_id=$1 ORDER BY id FOR UPDATE', [productId]);
        if (!variants.rowCount) throw Object.assign(new Error('Cannot set stock for a product without variants.'), { status: 409 });
        assertTopLevelStockAllowed(fields.stock, variants.rowCount);
        await client.query('UPDATE variants SET stock=$2 WHERE id=$1', [variants.rows[0].id, updated.stock]);
      }
    }
    if (Array.isArray(fields.variants)) {
      assertTopLevelStockAllowed(fields.stock, fields.variants.length);
      await replaceProductVariants(client, productId, fields.variants, {
        price, compareAtPrice, defaultStock: fields.stock
      });
    }
    await syncProductStock(client, productId);
  });
  await invalidateCatalogCache();
  if (fields.isActive !== undefined && fields.isActive !== previousIsActive) {
    await recordAdminAudit({
      adminId: req.user?.id,
      action: 'product.visibility_changed',
      targetType: 'product',
      targetId: productId,
      details: { from: previousIsActive, to: fields.isActive, source: 'product_update' },
      ip: req.ip
    });
  }
  const product = (await getProducts('AND p.id=$1', [productId]))[0];
  res.json({ success: true, message: 'Product updated successfully', product });
}));

app.post('/api/admin/orders/:orderId/refund',
  validate({ params: orderIdParams, body: refundBody }), route(async (req, res) => {
  const result = await issueOrderRefund(req.validated.params.orderId, req.validated.body);
  if (result.error) {
    return res.status(result.error.status).json({ success: false, message: result.error.message });
  }
  await recordAdminAudit({
    adminId: req.user?.id,
    action: 'order.refund_issued',
    targetType: 'order',
    targetId: req.validated.params.orderId,
    details: {
      refundId: result.refundId,
      amount: req.validated.body?.amount,
      fullyRefunded: result.fullyRefunded,
      duplicate: result.duplicate
    },
    ip: req.ip
  });
  return res.json({
    success: true,
    message: result.duplicate
      ? 'This refund was already processed.'
      : result.fullyRefunded ? 'Full refund initiated successfully.' : 'Partial refund initiated successfully.',
    refundId: result.refundId,
    amount: result.amount,
    fullyRefunded: result.fullyRefunded
  });
}));

app.delete('/api/admin/orders/:orderId', validate({ params: orderIdParams }), route(async (req, res) => {
  const normalizedRef = normalizeOrderReference(req.validated.params.orderId);
  const deleted = await inTransaction(async (client) => {
    const current = await client.query(
      'SELECT id, order_ref, order_status, inventory_released FROM orders WHERE order_ref=$1 FOR UPDATE',
      [normalizedRef]
    );
    if (!current.rowCount) return null;
    const row = current.rows[0];
    if (!row.inventory_released && !['Delivered', 'Dispatched', 'Shipped'].includes(row.order_status)) {
      await restoreOrderReservation(client, row.id);
    }
    await client.query('DELETE FROM orders WHERE id=$1', [row.id]);
    return row;
  });
  if (!deleted) return res.status(404).json({ success: false, message: 'Order not found.' });
  await invalidateCatalogCache();
  await recordAdminAudit({
    adminId: req.user?.id,
    action: 'order.deleted',
    targetType: 'order',
    targetId: deleted.order_ref,
    details: { orderStatus: deleted.order_status },
    ip: req.ip
  });
  return res.json({ success: true, message: `Order ${deleted.order_ref} deleted.` });
}));

app.delete('/api/admin/products/:id', route(async (req, res) => {
  const externalMatch = await query(
    'SELECT id,handle,title FROM products WHERE external_id=$1 LIMIT 1',
    [req.params.id]
  );
  const existing = externalMatch.rows[0] || (await query(
    'SELECT id,handle,title FROM products WHERE id::text=$1 LIMIT 1',
    [req.params.id]
  )).rows[0];
  if (!existing) return res.status(404).json({ success: false, message: 'Product not found' });

  const result = await query(
    'DELETE FROM products WHERE id=$1 RETURNING id,handle,title',
    [existing.id]
  );
  if (!result.rowCount) return res.status(404).json({ success: false, message: 'Product not found' });
  await invalidateCatalogCache();
  await recordAdminAudit({
    adminId: req.user?.id,
    action: 'product.deleted',
    targetType: 'product',
    targetId: result.rows[0].id,
    details: { handle: result.rows[0].handle, title: result.rows[0].title, source: 'admin_product_delete' },
    ip: req.ip
  });
  res.json({ success: true, message: 'Product permanently deleted.' });
}));

app.post('/api/admin/cache/clear', async (_req, res) => {
  appCache.clear();
  const clearedRedis = await invalidateRedisPrefix('');
  res.json({ success: true, clearedRedis, message: 'Server & Redis cache cleared.' });
});

app.get('/api/health', route(async (_req, res) => {
  const checks = { database: 'error', redis: 'error' };
  try {
    await query('SELECT 1');
    checks.database = 'ok';
  } catch (error) {
    logger.error('health_check_failed', { dependency: 'database', error });
  }
  try {
    const redis = getRedisClient();
    if (redis && await redis.ping() === 'PONG') checks.redis = 'ok';
    else logger.error('health_check_failed', { dependency: 'redis' });
  } catch (error) {
    logger.error('health_check_failed', { dependency: 'redis', error });
  }
  const health = getHealthStatus(checks);
  res.status(health.status === 'ok' ? 200 : 503).json(health);
}));

app.get('/api/health/redis', route(async (_req, res) => {
  const redis = getRedisClient();
  if (!redis) {
    return res.json({ success: true, configured: false, ok: false, backend: 'none' });
  }
  const pong = await redis.ping();
  res.json({ success: true, configured: true, ok: pong === 'PONG', backend: redis.kind });
}));

app.get('/api/admin/inquiries', validate({ query: pageQuery }), route(async (req, res) => {
  const { page, limit } = req.validated.query;
  const count = await query('SELECT COUNT(*)::int AS total FROM inquiries');
  const total = count.rows[0].total;
  const { rows } = await query(
    'SELECT * FROM inquiries ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, (page - 1) * limit]
  );
  res.json({ success: true, inquiries: rows.map((row) => ({
    id: row.public_id, type: row.type, name: row.name, email: row.email, phone: row.phone,
    orderRef: row.order_ref, subject: row.subject, message: row.message, garmentType: row.garment_type,
    details: row.details, status: row.status, createdAt: row.created_at
  }  )), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

app.get('/api/admin/subscribers', validate({ query: pageQuery }), route(async (req, res) => {
  const { page, limit } = req.validated.query;
  const count = await query('SELECT COUNT(*)::int AS total FROM subscribers WHERE is_active=TRUE');
  const total = count.rows[0].total;
  const { rows } = await query(
    `SELECT id,email,coupon_code AS "couponCode",created_at AS "createdAt"
     FROM subscribers WHERE is_active=TRUE ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, (page - 1) * limit]
  );
  res.json({ success: true, subscribers: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

app.get('/api/admin/reviews', validate({ query: pageQuery }), route(async (req, res) => {
  const { page, limit } = req.validated.query;
  const count = await query('SELECT COUNT(*)::int AS total FROM reviews');
  const total = count.rows[0].total;
  const { rows } = await query(
    `SELECT r.id, r.reviewer_name AS "reviewerName", r.reviewer_email AS "reviewerEmail",
            r.rating, r.title, r.body, r.status, r.created_at AS "createdAt",
            p.title AS "productTitle", p.handle AS "productHandle"
     FROM reviews r
     LEFT JOIN products p ON p.id = r.product_id
     ORDER BY r.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, (page - 1) * limit]
  );
  res.json({ success: true, reviews: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

app.patch('/api/admin/reviews/:id', validate({ params: productIdParams, body: reviewStatusBody }), route(async (req, res) => {
  const { rows } = await query(
    `UPDATE reviews SET status = $2 WHERE id = $1
     RETURNING id, status`,
    [req.validated.params.id, req.validated.body.status]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Review not found.' });
  res.json({ success: true, review: rows[0] });
}));

app.delete('/api/admin/reviews/:id', validate({ params: productIdParams }), route(async (req, res) => {
  const { rowCount } = await query('DELETE FROM reviews WHERE id = $1', [req.validated.params.id]);
  if (!rowCount) return res.status(404).json({ success: false, message: 'Review not found.' });
  res.json({ success: true, message: 'Review deleted.' });
}));

app.use((error, _req, res, _next) => {
  console.error('API request failed:', error);
  const isStripeError = typeof error?.type === 'string' && error.type.startsWith('Stripe');
  const status = error.status || error.statusCode || 500;
  const message = status < 500 || isStripeError
    ? error.message
    : process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message;
  res.status(status).json({ success: false, message });
});

export default app;

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  if (process.env.NODE_ENV === 'production') validateProductionEnvironment();
  pool.query('SELECT 1').then(() => {
    app.listen(PORT, () => console.log(`Sasta Bazaar API listening on http://localhost:${PORT}`));
  }).catch((error) => {
    console.error('Unable to connect to PostgreSQL:', error);
    process.exitCode = 1;
  });
}

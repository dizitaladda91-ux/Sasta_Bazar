import heroImages from '../data/heroImages.json';
import categoryImages from '../data/categoryImages.json';

const preloadedUrls = new Set();
const inFlightUrls = new Set();

const STATIC_PRELOAD_IMAGES = [
  '/logo.png',
  '/Banner%20(2).png',
  '/kids-editorial.jpg',
  '/hijabs/chiffon-hijab.jpg',
  '/hijabs/cotton-silk-hijab.jpg',
  '/hijabs/double-stitched-hijab.jpg',
  '/hijabs/jersey-hijab.jpg',
  '/Gemini_Generated_Image%20(6).png',
  '/Gemini_Generated_Image%20(5).png',
  '/Gemini_Generated_Image%20(4).png',
  '/Gemini_Generated_Image%20(3).png',
  '/Gemini_Generated_Image%20(2).png',
  '/Gemini_Generated_Image%20(7).png',
  '/Gemini_Generated_Image%20(1).png',
  '/Gemini_Generated_Image.png',
  '/rail/lehenga-black.jpg',
  '/rail/lehenga-green.jpg',
  '/rail/hijab-red.jpg',
  '/rail/hijab-blush.jpg',
  ...(Array.isArray(heroImages) ? heroImages : []),
  ...Object.values(categoryImages?.categories || {}),
  ...Object.values(categoryImages?.signatures || {})
].filter(Boolean);

function normalizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return '';
  return trimmed;
}

export function preloadImage(url) {
  if (typeof window === 'undefined') return Promise.resolve();
  const normalized = normalizeImageUrl(url);
  if (!normalized || preloadedUrls.has(normalized) || inFlightUrls.has(normalized)) {
    return Promise.resolve();
  }

  inFlightUrls.add(normalized);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = 'async';
    const done = () => {
      inFlightUrls.delete(normalized);
      preloadedUrls.add(normalized);
      resolve();
    };
    img.onload = done;
    img.onerror = () => {
      inFlightUrls.delete(normalized);
      resolve();
    };
    img.src = normalized;
  });
}

export function preloadImages(urls, { concurrency = 6 } = {}) {
  if (typeof window === 'undefined' || !Array.isArray(urls) || urls.length === 0) {
    return Promise.resolve();
  }

  const queue = [];
  for (const rawUrl of urls) {
    const normalized = normalizeImageUrl(rawUrl);
    if (normalized && !preloadedUrls.has(normalized) && !inFlightUrls.has(normalized) && !queue.includes(normalized)) {
      queue.push(normalized);
    }
  }

  if (queue.length === 0) return Promise.resolve();

  let cursor = 0;
  const workerCount = Math.min(Math.max(1, concurrency), queue.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < queue.length) {
      const nextUrl = queue[cursor++];
      await preloadImage(nextUrl);
    }
  });

  return Promise.all(workers);
}

let corePreloaded = false;

export function preloadCoreStorefrontImages() {
  if (typeof window === 'undefined' || corePreloaded) return;
  corePreloaded = true;

  // Immediately preload hero banners & logo
  preloadImages([...(Array.isArray(heroImages) ? heroImages : []), '/logo.png', '/Banner%20(2).png'], {
    concurrency: 6
  });

  // Preload remaining static storefront & rail images without blocking initial render
  const schedule = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 200));
  schedule(() => {
    preloadImages(STATIC_PRELOAD_IMAGES, { concurrency: 6 });
  });
}

export function preloadProductImages(products, { limit = 80 } = {}) {
  if (typeof window === 'undefined' || !Array.isArray(products) || products.length === 0) return;

  const urls = [];
  for (const product of products.slice(0, limit)) {
    if (!product) continue;
    if (product.primaryImage) urls.push(product.primaryImage);
    if (product.hoverImage) urls.push(product.hoverImage);
    if (Array.isArray(product.images)) {
      for (const img of product.images.slice(0, 3)) {
        if (img) urls.push(img);
      }
    }
  }

  const schedule = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 150));
  schedule(() => {
    preloadImages(urls, { concurrency: 6 });
  });
}

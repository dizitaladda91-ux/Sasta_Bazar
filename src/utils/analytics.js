import { ENV } from '../config/env';

const VISITOR_KEY = 'sb_analytics_visitor';
const SESSION_KEY = 'sb_analytics_session';
const UTM_KEY = 'sb_analytics_utm';
const CURRENCY = ENV.currencyCode || 'GBP';

export function getAnalyticsVisitorId() {
  if (typeof window === 'undefined') return '';
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = window.crypto?.randomUUID?.();
      if (!id) return '';
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

function getAnalyticsSessionId() {
  if (typeof window === 'undefined') return '';
  try {
    let sid = window.sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return '';
  }
}

function getDeviceInfo() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { deviceType: 'Unknown', browser: 'Unknown' };
  }
  const ua = navigator.userAgent || '';
  const deviceType = /iPad|Tablet|PlayBook|Silk/i.test(ua)
    ? 'Tablet'
    : /Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
      ? 'Mobile'
      : 'Desktop';
  let browser = 'Other';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome|Chromium/i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  return { deviceType, browser };
}

function getAttributionContext() {
  if (typeof window === 'undefined') {
    return { referrer: '', utmSource: '', utmMedium: '', utmCampaign: '' };
  }
  let stored = {};
  try {
    const raw = window.sessionStorage.getItem(UTM_KEY);
    if (raw) stored = JSON.parse(raw) || {};
  } catch {
    stored = {};
  }

  try {
    const params = new URLSearchParams(window.location.search);
    let utmSource = params.get('utm_source') || '';
    let utmMedium = params.get('utm_medium') || '';
    const utmCampaign = params.get('utm_campaign') || '';
    if (!utmSource && params.get('fbclid')) {
      utmSource = 'facebook';
      utmMedium = utmMedium || 'paid_social';
    } else if (!utmSource && params.get('gclid')) {
      utmSource = 'google';
      utmMedium = utmMedium || 'cpc';
    } else if (!utmSource && params.get('ttclid')) {
      utmSource = 'tiktok';
      utmMedium = utmMedium || 'paid_social';
    }
    let referrer = '';
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.hostname !== window.location.hostname) {
          referrer = document.referrer.slice(0, 300);
        }
      } catch {
        // Ignore invalid referrer
      }
    }
    const merged = {
      referrer: referrer || stored.referrer || '',
      utmSource: utmSource || stored.utmSource || '',
      utmMedium: utmMedium || stored.utmMedium || '',
      utmCampaign: utmCampaign || stored.utmCampaign || ''
    };
    window.sessionStorage.setItem(UTM_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return {
      referrer: stored.referrer || '',
      utmSource: stored.utmSource || '',
      utmMedium: stored.utmMedium || '',
      utmCampaign: stored.utmCampaign || ''
    };
  }
}

export async function trackAnalyticsEvent(eventType, { pagePath = '', productHandle = '', searchQuery = '' } = {}) {
  const visitorId = getAnalyticsVisitorId();
  if (!visitorId) return;
  const sessionId = getAnalyticsSessionId();
  const { deviceType, browser } = getDeviceInfo();
  const { referrer, utmSource, utmMedium, utmCampaign } = getAttributionContext();
  try {
    await fetch(`${(process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '')}/analytics/events`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        visitorId,
        sessionId,
        pagePath,
        productHandle,
        referrer,
        utmSource,
        utmMedium,
        utmCampaign,
        deviceType,
        browser,
        searchQuery
      })
    });
  } catch {
    // Analytics must not interrupt shopping when the API is unavailable.
  }
}

function pushDataLayer(payload) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

function fireMetaPixel(eventName, params = {}, options = undefined) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  try {
    if (options) {
      window.fbq('track', eventName, params, options);
    } else {
      window.fbq('track', eventName, params);
    }
  } catch {
    // Never block storefront interactions on pixel errors.
  }
}

function fireGtag(eventName, params = {}) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', eventName, params);
  } catch {
    // Never block storefront interactions on gtag errors.
  }
}

function fireTikTokPixel(eventName, params = {}) {
  if (typeof window === 'undefined' || typeof window.ttq?.track !== 'function') return;
  try {
    window.ttq.track(eventName, params);
  } catch {
    // Never block storefront interactions on pixel errors.
  }
}

function formatGaItem(item, quantityOverride) {
  return {
    item_id: String(item.id || item.handle || ''),
    item_name: item.title || '',
    item_category: item.category || item.subcategory || '',
    price: Number(item.price || 0),
    quantity: Number(quantityOverride ?? item.quantity ?? 1)
  };
}

let initialMetaPageViewHandled = false;

export function trackPageView(pagePath = '/') {
  if (typeof window === 'undefined') return;
  trackAnalyticsEvent('page_view', { pagePath });
  if (initialMetaPageViewHandled) {
    fireMetaPixel('PageView');
  } else {
    // Initial PageView is fired by the Meta Pixel base snippet
    initialMetaPageViewHandled = true;
  }
  fireGtag('page_view', {
    page_path: pagePath,
    page_location: window.location.href,
    page_title: document.title
  });
  pushDataLayer({
    event: 'page_view',
    page_path: pagePath,
    page_location: window.location.href
  });
}

export function trackViewContent(product) {
  if (typeof window === 'undefined' || !product) return;
  const value = Number(product.price || 0);
  const contentId = String(product.id || product.handle || '');
  const pagePath = window.location.pathname;

  trackAnalyticsEvent('product_view', {
    pagePath,
    productHandle: product.handle || ''
  });

  fireMetaPixel('ViewContent', {
    content_ids: contentId ? [contentId] : [],
    content_name: product.title || '',
    content_category: product.category || product.subcategory || '',
    content_type: 'product',
    value,
    currency: CURRENCY
  });

  const item = formatGaItem(product, 1);
  fireGtag('view_item', {
    currency: CURRENCY,
    value,
    items: [item]
  });

  fireTikTokPixel('ViewContent', {
    content_id: contentId,
    content_name: product.title || '',
    content_type: 'product',
    value,
    currency: CURRENCY
  });

  pushDataLayer({
    event: 'view_item',
    ecommerce: {
      currency: CURRENCY,
      value,
      items: [item]
    }
  });
}

export function trackPageContentView({
  contentName = 'SASTA BAZAAR',
  contentCategory = 'Storefront',
  contentType = 'product_group',
  contentIds = [],
  value = 0,
  products = []
} = {}) {
  if (typeof window === 'undefined') return;
  const resolvedIds = contentIds.length > 0
    ? contentIds.slice(0, 20)
    : products.slice(0, 20).map((item) => String(item.id || item.handle || '')).filter(Boolean);

  fireMetaPixel('ViewContent', {
    content_name: contentName,
    content_category: contentCategory,
    content_type: contentType,
    ...(resolvedIds.length ? { content_ids: resolvedIds } : {}),
    ...(Number(value) > 0 ? { value: Number(value) } : {}),
    currency: CURRENCY
  });

  fireTikTokPixel('ViewContent', {
    content_name: contentName,
    content_type: contentType,
    ...(resolvedIds.length ? { content_id: resolvedIds[0] } : {}),
    ...(Number(value) > 0 ? { value: Number(value) } : {}),
    currency: CURRENCY
  });

  if (products.length > 0) {
    const items = products.slice(0, 10).map((p) => formatGaItem(p, 1));
    fireGtag('view_item_list', {
      item_list_name: contentName,
      items
    });
    pushDataLayer({
      event: 'view_item_list',
      ecommerce: {
        item_list_name: contentName,
        items
      }
    });
  }
}

export function trackAddToCart(product, quantity = 1, { size = null, color = null } = {}) {
  if (typeof window === 'undefined' || !product) return;
  const qty = Math.max(1, Number(quantity || 1));
  const unitPrice = Number(product.price || 0);
  const value = Number((unitPrice * qty).toFixed(2));
  const contentId = String(product.id || product.handle || '');

  trackAnalyticsEvent('add_to_cart', {
    pagePath: window.location.pathname,
    productHandle: product.handle || ''
  });

  fireMetaPixel('AddToCart', {
    content_ids: contentId ? [contentId] : [],
    content_name: product.title || '',
    content_category: product.category || product.subcategory || '',
    content_type: 'product',
    contents: [{ id: contentId, quantity: qty, item_price: unitPrice }],
    num_items: qty,
    value,
    currency: CURRENCY
  });

  const gaItem = {
    ...formatGaItem(product, qty),
    ...(size || color ? { item_variant: [size, color].filter(Boolean).join(' / ') } : {})
  };
  fireGtag('add_to_cart', {
    currency: CURRENCY,
    value,
    items: [gaItem]
  });

  fireTikTokPixel('AddToCart', {
    content_id: contentId,
    content_name: product.title || '',
    content_type: 'product',
    quantity: qty,
    value,
    currency: CURRENCY
  });

  pushDataLayer({
    event: 'add_to_cart',
    ecommerce: {
      currency: CURRENCY,
      value,
      items: [gaItem]
    }
  });
}

export function trackAddToWishlist(product) {
  if (typeof window === 'undefined' || !product) return;
  const value = Number(product.price || 0);
  const contentId = String(product.id || product.handle || '');

  fireMetaPixel('AddToWishlist', {
    content_ids: contentId ? [contentId] : [],
    content_name: product.title || '',
    content_category: product.category || product.subcategory || '',
    content_type: 'product',
    value,
    currency: CURRENCY
  });

  const gaItem = formatGaItem(product, 1);
  fireGtag('add_to_wishlist', {
    currency: CURRENCY,
    value,
    items: [gaItem]
  });

  pushDataLayer({
    event: 'add_to_wishlist',
    ecommerce: {
      currency: CURRENCY,
      value,
      items: [gaItem]
    }
  });
}

export function trackInitiateCheckout(cartItems = [], totalValue = 0) {
  if (typeof window === 'undefined' || !Array.isArray(cartItems) || cartItems.length === 0) return;
  trackAnalyticsEvent('begin_checkout', { pagePath: window.location.pathname });
  const value = Number(Number(totalValue || 0).toFixed(2));
  const numItems = cartItems.reduce((sum, item) => sum + Math.max(1, Number(item.quantity || 1)), 0);
  const contentIds = cartItems.map((item) => String(item.id || item.handle || '')).filter(Boolean);
  const contents = cartItems.map((item) => ({
    id: String(item.id || item.handle || ''),
    quantity: Math.max(1, Number(item.quantity || 1)),
    item_price: Number(item.price || 0)
  }));
  const gaItems = cartItems.map((item) => formatGaItem(item));

  fireMetaPixel('InitiateCheckout', {
    content_ids: contentIds,
    contents,
    content_type: 'product',
    num_items: numItems,
    value,
    currency: CURRENCY
  });

  fireGtag('begin_checkout', {
    currency: CURRENCY,
    value,
    items: gaItems
  });

  fireTikTokPixel('InitiateCheckout', {
    content_type: 'product',
    quantity: numItems,
    value,
    currency: CURRENCY
  });

  pushDataLayer({
    event: 'begin_checkout',
    ecommerce: {
      currency: CURRENCY,
      value,
      items: gaItems
    }
  });
}

export function trackAddPaymentInfo(cartItems = [], totalValue = 0) {
  if (typeof window === 'undefined' || !Array.isArray(cartItems) || cartItems.length === 0) return;
  const value = Number(Number(totalValue || 0).toFixed(2));
  const contentIds = cartItems.map((item) => String(item.id || item.handle || '')).filter(Boolean);
  const gaItems = cartItems.map((item) => formatGaItem(item));

  fireMetaPixel('AddPaymentInfo', {
    content_ids: contentIds,
    content_type: 'product',
    value,
    currency: CURRENCY
  });

  fireGtag('add_payment_info', {
    currency: CURRENCY,
    value,
    items: gaItems
  });

  pushDataLayer({
    event: 'add_payment_info',
    ecommerce: {
      currency: CURRENCY,
      value,
      items: gaItems
    }
  });
}

export function trackPurchase({ orderId = '', total = 0, items = [], currency = CURRENCY } = {}) {
  if (typeof window === 'undefined' || !orderId) return;

  // Deduplicate Purchase conversion across refreshes of the /success page
  const dedupeKey = `sb_tracked_purchase_${orderId}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey)) return;
    window.sessionStorage.setItem(dedupeKey, '1');
  } catch {
    // Ignore storage failures in private browsing.
  }

  trackAnalyticsEvent('purchase', { pagePath: window.location.pathname });

  const value = Number(Number(total || 0).toFixed(2));
  const normalizedItems = Array.isArray(items) ? items : [];
  const numItems = normalizedItems.reduce((sum, item) => sum + Math.max(1, Number(item.quantity || 1)), 0);
  const contentIds = normalizedItems.map((item) => String(item.productId || item.id || item.handle || '')).filter(Boolean);
  const contents = normalizedItems.map((item) => ({
    id: String(item.productId || item.id || item.handle || ''),
    quantity: Math.max(1, Number(item.quantity || 1)),
    item_price: Number(item.price || 0)
  }));
  const gaItems = normalizedItems.map((item) => ({
    item_id: String(item.productId || item.id || item.handle || ''),
    item_name: item.title || '',
    price: Number(item.price || 0),
    quantity: Math.max(1, Number(item.quantity || 1))
  }));

  fireMetaPixel(
    'Purchase',
    {
      value,
      currency,
      content_ids: contentIds,
      contents,
      content_type: 'product',
      num_items: numItems
    },
    { eventID: String(orderId) }
  );

  fireGtag('purchase', {
    transaction_id: String(orderId),
    value,
    currency,
    items: gaItems
  });

  fireTikTokPixel('CompletePayment', {
    content_type: 'product',
    quantity: numItems,
    value,
    currency
  });

  pushDataLayer({
    event: 'purchase',
    ecommerce: {
      transaction_id: String(orderId),
      value,
      currency,
      items: gaItems
    }
  });
}

export function trackSearch(searchTerm = '') {
  if (typeof window === 'undefined') return;
  const query = String(searchTerm || '').trim();
  if (!query) return;

  trackAnalyticsEvent('search', { pagePath: window.location.pathname, searchQuery: query });
  fireMetaPixel('Search', { search_string: query });
  fireGtag('search', { search_term: query });
  fireTikTokPixel('Search', { query });
  pushDataLayer({ event: 'search', search_term: query });
}

export function trackLead(source = 'newsletter') {
  if (typeof window === 'undefined') return;
  trackAnalyticsEvent('lead', { pagePath: window.location.pathname });
  fireMetaPixel('Lead', { content_name: source });
  fireGtag('generate_lead', { lead_source: source });
  fireTikTokPixel('SubmitForm', { content_name: source });
  pushDataLayer({ event: 'generate_lead', lead_source: source });
}

export function trackCompleteRegistration(method = 'email') {
  if (typeof window === 'undefined') return;
  trackAnalyticsEvent('account_created', { pagePath: '/register' });
  fireMetaPixel('CompleteRegistration', { status: true, method });
  fireGtag('sign_up', { method });
  fireTikTokPixel('CompleteRegistration', { method });
  pushDataLayer({ event: 'sign_up', method });
}

export function trackLogin(method = 'email') {
  if (typeof window === 'undefined') return;
  fireGtag('login', { method });
  pushDataLayer({ event: 'login', method });
}

export function trackSelectItem(product, listName = 'Storefront') {
  if (typeof window === 'undefined' || !product) return;
  const item = formatGaItem(product, 1);
  fireGtag('select_item', {
    item_list_name: listName,
    items: [item]
  });
  pushDataLayer({
    event: 'select_item',
    ecommerce: { item_list_name: listName, items: [item] }
  });
}

export function trackViewItemList(products = [], listName = 'Collection') {
  if (typeof window === 'undefined' || !Array.isArray(products) || products.length === 0) return;
  const items = products.slice(0, 12).map((p, idx) => ({ ...formatGaItem(p, 1), index: idx }));
  fireGtag('view_item_list', {
    item_list_name: listName,
    items
  });
  pushDataLayer({
    event: 'view_item_list',
    ecommerce: { item_list_name: listName, items }
  });
}

export function trackRemoveFromCart(item) {
  if (typeof window === 'undefined' || !item) return;
  const qty = Math.max(1, Number(item.quantity || 1));
  const value = Number((Number(item.price || 0) * qty).toFixed(2));
  const gaItem = formatGaItem(item, qty);
  fireGtag('remove_from_cart', {
    currency: CURRENCY,
    value,
    items: [gaItem]
  });
  pushDataLayer({
    event: 'remove_from_cart',
    ecommerce: { currency: CURRENCY, value, items: [gaItem] }
  });
}

export function trackViewCart(cartItems = [], totalValue = 0) {
  if (typeof window === 'undefined' || !Array.isArray(cartItems) || cartItems.length === 0) return;
  const value = Number(Number(totalValue || 0).toFixed(2));
  const gaItems = cartItems.map((item) => formatGaItem(item));
  fireGtag('view_cart', {
    currency: CURRENCY,
    value,
    items: gaItems
  });
  pushDataLayer({
    event: 'view_cart',
    ecommerce: { currency: CURRENCY, value, items: gaItems }
  });
}

export function trackShare(product) {
  if (typeof window === 'undefined' || !product) return;
  const itemId = String(product.id || product.handle || '');
  fireGtag('share', {
    method: 'web_share',
    content_type: 'product',
    item_id: itemId
  });
  pushDataLayer({
    event: 'share',
    content_type: 'product',
    item_id: itemId
  });
}

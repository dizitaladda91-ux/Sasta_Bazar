import { withCategoryImages, withContentImages, withOrderImages, withProductImages } from '../data/imageCatalog';
import { getAnalyticsVisitorId, trackCompleteRegistration } from '../utils/analytics';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '');

const AUTH_FORM_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/2fa/verify-login',
  '/auth/verify-login-otp',
  '/auth/session',
  '/auth/password'
]);

async function request(path, options) {
  const response = await fetch(`${API_BASE}${path}`, { credentials: 'include', cache: 'no-store', ...options });
  const data = await response.json();
  if (!response.ok || data.success === false) {
    // Safety net: on unexpected 401 responses, notify AuthContext to clear state and redirect to /login.
    if (response.status === 401 && typeof window !== 'undefined' && !AUTH_FORM_PATHS.has(path)) {
      window.dispatchEvent(new CustomEvent('sb:unauthorized'));
      const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
      if (pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    const error = new Error(data.message || 'The server could not complete this request.');
    error.status = response.status;
    throw error;
  }
  return data;
}

const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export function notifyCatalogChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('sb:catalog-changed'));
  try {
    window.localStorage.setItem('sb:catalog-updated', String(Date.now()));
  } catch {
    // Same-tab listeners still refresh if browser storage is unavailable.
  }
}

export const api = {
  async getContent(key) {
    const content = (await request(`/storefront/content/${encodeURIComponent(key)}`)).content;
    return withContentImages(key, content);
  },
  async getCategories() { return withCategoryImages((await request('/categories')).categories); },
  async getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return (await request(`/products${query ? `?${query}` : ''}`)).products.map(withProductImages);
  },
  async getProductColors(params = {}) {
    const query = new URLSearchParams(params).toString();
    return (await request(`/products/colors${query ? `?${query}` : ''}`)).colors;
  },
  async getProduct(handle) { return withProductImages((await request(`/products/${encodeURIComponent(handle)}`)).product); },
  async getProductReviews(handle) { return request(`/products/${encodeURIComponent(handle)}/reviews`); },
  async submitProductReview(handle, payload) { return request(`/products/${encodeURIComponent(handle)}/reviews`, json('POST', payload)); },
  async getFeaturedReviews() { return request('/reviews/featured'); },
  async getCart() { return request('/cart'); },
  async addCartItem(item) { return request('/cart/items', json('POST', item)); },
  async updateCartItem(itemKey, quantity) { return request(`/cart/items/${encodeURIComponent(itemKey)}`, json('PATCH', { quantity })); },
  async removeCartItem(itemKey) { return request(`/cart/items/${encodeURIComponent(itemKey)}`, { method: 'DELETE' }); },
  async clearServerCart() { return request('/cart', { method: 'DELETE' }); },
  async mergeCart() { return request('/cart/merge', { method: 'POST' }); },
  async createPaymentIntent(payload) {
    return request('/checkout/create-payment-intent', json('POST', payload));
  },
  async createCheckoutSession(payload) {
    return request('/checkout/create-checkout-session', json('POST', payload));
  },
  async validateCoupon(payload) {
    return request('/coupons/validate', json('POST', payload));
  },
  async trackOrder(orderId, token) {
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    const result = await request(`/orders/${encodeURIComponent(orderId)}${query}`);
    return { ...result, order: withOrderImages(result.order) };
  },
  async submitContact(payload) { return request('/contact', json('POST', payload)); },
  async submitCustomization(payload) { return request('/customization', json('POST', payload)); },
  async subscribeNewsletter(email) { return request('/newsletter', json('POST', { email })); },
  async verifyNewsletter(token) { return request('/newsletter/verify', json('POST', { token })); },
  async getAdminStats() { return request('/admin/stats'); },
  async getAdminAnalytics(days = 30) { return request(`/admin/analytics?days=${encodeURIComponent(days)}`); },
  async getAdminProducts() { return request('/admin/products'); },
  async getAdminOrders(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/orders${query ? `?${query}` : ''}`);
  },
  async getAdminInquiries(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/inquiries${query ? `?${query}` : ''}`);
  },
  async getAdminSubscribers(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/subscribers${query ? `?${query}` : ''}`);
  },
  async getAdminReviews(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/reviews${query ? `?${query}` : ''}`);
  },
  async updateAdminReviewStatus(id, status) {
    return request(`/admin/reviews/${encodeURIComponent(id)}`, json('PATCH', { status }));
  },
  async deleteAdminReview(id) {
    return request(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  async updateOrderStatus(orderId, payload) { return request(`/admin/orders/${encodeURIComponent(orderId)}`, json('PATCH', payload)); },
  async deleteOrder(orderId) { return request(`/admin/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' }); },
  async refundOrder(orderId, payload = {}) {
    return request(`/admin/orders/${encodeURIComponent(orderId)}/refund`, json('POST', payload));
  },
  async createProduct(payload) { return request('/admin/products', json('POST', payload)); },
  async uploadAdminImage(payload) { return request('/admin/blog/upload', json('POST', payload)); },
  async updateProduct(id, payload) { return request(`/admin/products/${encodeURIComponent(id)}`, json('PUT', payload)); },
  async bulkUpdateProductStock(items) { return request('/admin/products/bulk-stock', json('POST', { items })); },
  async deleteProduct(id) {
    const result = await request(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    notifyCatalogChanged();
    return result;
  },
  async register(payload) {
    const result = await request('/auth/register', json('POST', payload));
    trackCompleteRegistration('email');
    return result;
  },
  async login(payload) { return request('/auth/login', json('POST', payload)); },
  async forgotPassword(email) { return request('/auth/forgot-password', json('POST', { email })); },
  async resetPassword(payload) { return request('/auth/reset-password', json('POST', payload)); },
  async changePassword(payload) { return request('/auth/password', json('PUT', payload)); },
  async verifyEmail(token) { return request('/auth/verify-email', json('POST', { token })); },
  async resendVerification() { return request('/auth/resend-verification', { method: 'POST' }); },
  async verify2faLogin(payload) { return request('/auth/2fa/verify-login', json('POST', payload)); },
  async verifyEmailLoginOtp(payload) { return request('/auth/verify-login-otp', json('POST', payload)); },
  async setup2fa() { return request('/auth/2fa/setup', { method: 'POST' }); },
  async enable2fa(payload) { return request('/auth/2fa/enable', json('POST', payload)); },
  async disable2fa(payload) { return request('/auth/2fa/disable', json('POST', payload)); },
  async getSession() { return request('/auth/session'); },
  async getMe() { return request('/auth/me'); },
  async logout() { return request('/auth/logout', { method: 'POST' }); },
  async getUserOrders() {
    const result = await request('/auth/orders');
    return { ...result, orders: (result.orders || []).map(withOrderImages) };
  },
  async updateProfile(payload) { return request('/auth/profile', json('PUT', payload)); },
  async getAddresses() { return request('/auth/addresses'); },
  async createAddress(payload) { return request('/auth/addresses', json('POST', payload)); },
  async updateAddress(id, payload) { return request(`/auth/addresses/${encodeURIComponent(id)}`, json('PUT', payload)); },
  async setDefaultAddress(id) { return request(`/auth/addresses/${encodeURIComponent(id)}/default`, { method: 'PATCH' }); },
  async deleteAddress(id) { return request(`/auth/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  async getSessions() { return request('/auth/sessions'); },
  async logoutAllDevices() { return request('/auth/logout-all', { method: 'POST' }); }
};

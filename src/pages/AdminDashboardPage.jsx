import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ShoppingBag,
  Users,
  DollarSign,
  Plus,
  Trash2,
  RefreshCw,
  ExternalLink,
  Search,
  FileText,
  Eye,
  Download,
  Upload,
  X,
  MessageSquare,
  Truck
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportProductsToExcel, parseProductsExcelFile } from '../utils/productExcel';
import { InlineSpinner } from '../components/common/LoadingStates';
import HoldToConfirmButton from '../components/common/HoldToConfirmButton';
import AdminAnalyticsPanel from '../components/admin/AdminAnalyticsPanel';

const COURIER_OPTIONS = [
  'Royal Mail Tracked 48',
  'Royal Mail Tracked 24',
  'Evri Standard',
  'DPD Next Day',
  'DHL Express',
  'Other'
];

const PRODUCT_SUBCATEGORIES = {
  'Ladies Collection': ['Casual Everyday Wear Suits', 'Salwar Kameez / Suit Sets', 'Sharara & Gharara Suits', 'Lehenga Choli', 'Dresses'],
  'Kids Collection': ['Kids Sharara', 'Kids Salwar Suit', 'Kids Dresses', 'Kids Lehnga'],
  'Unstitched Suits': ['Cotton Unstitched', 'Festive Unstitched'],
  Scarves: ['Double Stitched', 'Jersey', 'Cotton Silk', 'Chiffon']
};

async function prepareProductImage(file) {
  if (typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const compressed = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
    return compressed && compressed.size < file.size ? compressed : file;
  } catch {
    return file;
  }
}

export default function AdminDashboardPage() {
  const { user, initializing, login, verifyEmailOtp, verify2fa } = useAuth();
  const [adminLoginForm, setAdminLoginForm] = useState({ email: '', password: '' });
  const [adminLoginError, setAdminLoginError] = useState('');
  const [adminLoginSubmitting, setAdminLoginSubmitting] = useState(false);
  const [adminEmailOtpChallenge, setAdminEmailOtpChallenge] = useState('');
  const [adminTwoFaChallenge, setAdminTwoFaChallenge] = useState('');
  const [adminOtpCode, setAdminOtpCode] = useState('');
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'products' | 'inquiries' | 'subscribers'
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalSales: 0,
    currency: '£',
    pendingOrders: 0,
    totalSubscribers: 0,
    totalInquiries: 0
  });
  const [analytics, setAnalytics] = useState({ visitors: 0, productViews: 0, cartAdds: 0, accountCreations: 0 });
  const [analyticsDays, setAnalyticsDays] = useState(30);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [orders, setOrders] = useState([]);
  const [orderPage, setOrderPage] = useState(1);
  const [orderPages, setOrderPages] = useState(1);
  const [orderTotal, setOrderTotal] = useState(0);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [productSubcategoryFilter, setProductSubcategoryFilter] = useState('All');
  const [productPage, setProductPage] = useState(1);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryStockFilter, setInventoryStockFilter] = useState('all'); // 'all' | 'in' | 'low' | 'out'
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('All');
  const [variantStockDrafts, setVariantStockDrafts] = useState({});
  const [savingInventoryId, setSavingInventoryId] = useState(null);

  const [inquiries, setInquiries] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState(null);
  const [notification, setNotification] = useState('');
  const [accessDenied, setAccessDenied] = useState(false);

  // Modals
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [dispatchModal, setDispatchModal] = useState(null); // { orderId, courier, trackingNumber }

  // Add Product Form State
  const [newProduct, setNewProduct] = useState({
    title: '',
    category: 'Ladies Collection',
    subcategory: 'Casual Everyday Wear Suits',
    price: '',
    compareAtPrice: '',
    stock: '0',
    sizes: 'S, M, L, XL, XXL',
    images: '/product-placeholder.svg',
    description: ''
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadingProductImage, setUploadingProductImage] = useState(false);

  useEffect(() => {
    document.title = 'Store Admin Dashboard | SASTA BAZAAR';
    window.scrollTo(0, 0);
    if (!initializing && user?.role === 'admin') fetchAdminData();
    else if (!initializing) setAccessDenied(true);
  }, [initializing, user]);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3500);
  };

  const fetchAdminData = async (page = orderPage) => {
    setLoading(true);
    try {
      const [statsRes, ordersRes, productsRes, inquiriesRes, subscribersRes, reviewsRes, analyticsRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminOrders({ page, limit: 20 }),
        api.getAdminProducts(),
        api.getAdminInquiries({ page: 1, limit: 50 }).catch(() => ({ inquiries: [] })),
        api.getAdminSubscribers({ page: 1, limit: 100 }).catch(() => ({ subscribers: [] })),
        api.getAdminReviews({ page: 1, limit: 50 }).catch(() => ({ reviews: [] })),
        api.getAdminAnalytics(analyticsDays).catch(() => null)
      ]);
      if (statsRes.success) setStats(statsRes.stats);
      if (ordersRes.success) {
        setOrders(ordersRes.orders);
        setOrderPage(ordersRes.page);
        setOrderPages(ordersRes.pages);
        setOrderTotal(ordersRes.total);
      }
      setProducts(productsRes.products || []);
      if (inquiriesRes?.inquiries) setInquiries(inquiriesRes.inquiries);
      if (subscribersRes?.subscribers) setSubscribers(subscribersRes.subscribers);
      if (reviewsRes?.reviews) setReviews(reviewsRes.reviews);
      if (analyticsRes?.analytics) setAnalytics(analyticsRes.analytics);
    } catch (error) {
      if (error.status === 401 || error.status === 403) setAccessDenied(true);
      else showToast(error.message || 'Could not load admin data.');
    } finally {
      setLoading(false);
    }
  };

  const refreshAnalytics = async (days = analyticsDays) => {
    setAnalyticsDays(days);
    setAnalyticsLoading(true);
    try {
      const res = await api.getAdminAnalytics(days);
      if (res?.analytics) setAnalytics(res.analytics);
    } catch {
      // Keep existing analytics state if refresh fails.
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    if (!dispatchModal) return;
    try {
      const res = await api.updateOrderStatus(dispatchModal.orderId, {
        orderStatus: 'Dispatched',
        trackingNumber: dispatchModal.trackingNumber.trim(),
        courier: dispatchModal.courier.trim() || 'Royal Mail Tracked 48'
      });
      showToast(
        `Order ${dispatchModal.orderId} marked as Dispatched${res?.emailSent ? ' — email notification sent to customer' : ''}`
      );
      setDispatchModal(null);
      await fetchAdminData();
    } catch (error) {
      showToast(error.message || 'Could not dispatch order.');
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await api.updateOrderStatus(orderId, { orderStatus: newStatus });
      showToast(
        `Order ${orderId} marked as ${newStatus}${res?.emailSent ? ' — email notification sent to customer' : ''}`
      );
      await fetchAdminData();
      if (selectedOrder?.orderId === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, orderStatus: newStatus } : null));
      }
    } catch (error) {
      showToast(error.message || 'Could not update order status.');
    }
  };

  const handleCancelOrder = async (orderId) => {
    await handleUpdateStatus(orderId, 'Cancelled');
  };

  const handleDeleteOrder = async (orderId) => {
    try {
      const res = await api.deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.orderId !== orderId));
      setOrderTotal((prev) => Math.max(0, Number(prev || 0) - 1));
      if (selectedOrder?.orderId === orderId) setSelectedOrder(null);
      showToast(res.message || `Order ${orderId} deleted.`);
      fetchAdminData(orderPage);
    } catch (error) {
      showToast(error.message || 'Could not delete order.');
    }
  };

  const handleExportOrdersCsv = () => {
    const header = ['Order ID', 'Date', 'Customer Name', 'Email', 'Phone', 'City', 'Postcode', 'Payment Method', 'Payment Status', 'Order Status', 'Total (GBP)', 'Courier', 'Tracking'];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredOrders.map((o) => [
      o.orderId,
      o.createdAt ? new Date(o.createdAt).toISOString() : '',
      o.customer?.name,
      o.customer?.email,
      o.customer?.phone,
      o.customer?.city,
      o.customer?.postcode,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      Number(o.total || 0).toFixed(2),
      o.courier || '',
      o.trackingNumber || ''
    ].map(escapeCsv).join(','));
    const csv = [header.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sasta-bazaar-orders-page-${orderPage}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        ...newProduct,
        isActive: true,
        collectionSlug: newProduct.category === 'Kids Collection'
          ? 'kids-collection'
          : newProduct.category === 'Unstitched Suits'
            ? 'unstitched-suits'
            : newProduct.category === 'Scarves'
              ? 'scarves'
              : ({
                  'Salwar Kameez / Suit Sets': 'salwar-kameez-suit-sets',
                  'Sharara & Gharara Suits': 'sharara-gharara-suits',
                  'Lehenga Choli': 'lehenga-choli',
                  Dresses: 'dresses'
                }[newProduct.subcategory] || 'casual-wear'),
        price: parseFloat(newProduct.price),
        compareAtPrice: newProduct.compareAtPrice ? parseFloat(newProduct.compareAtPrice) : null,
        stock: parseInt(newProduct.stock, 10) || 0,
        sizes: newProduct.sizes.split(',').map((s) => s.trim()).filter(Boolean),
        images: [newProduct.images]
      };
      const res = await api.createProduct(payload);
      if (res.success) {
        showToast('Product created successfully!');
        setShowAddModal(false);
        setNewProduct({
          title: '',
          category: 'Ladies Collection',
          subcategory: 'Casual Everyday Wear Suits',
          price: '',
          compareAtPrice: '',
          stock: '0',
          sizes: 'S, M, L, XL, XXL',
          images: '/product-placeholder.svg',
          description: ''
        });
        fetchAdminData();
      }
    } catch (error) {
      showToast(error.message || 'Could not create product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Permanently delete this product and its variants? Existing order history will be kept.')) return;
    setDeletingProductId(id);
    try {
      await api.deleteProduct(id);
      showToast('Product deleted');
      await fetchAdminData();
    } catch (error) {
      showToast(error.message || 'Could not delete product.');
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleBulkDeleteProducts = async () => {
    const selected = filteredProducts.filter((product) => selectedProductIds.includes(product.id));
    if (!selected.length) return;
    if (!window.confirm(`Permanently delete ${selected.length} selected product(s) and their variants? Existing order history will be kept.`)) return;
    setBulkUploading(true);
    try {
      for (const product of selected) await api.deleteProduct(product.id);
      setSelectedProductIds([]);
      showToast(`Deleted ${selected.length} product(s).`);
      await fetchAdminData();
    } catch (error) {
      showToast(error.message || 'Could not delete all selected products.');
      await fetchAdminData();
    } finally { setBulkUploading(false); }
  };

  const handleStockSave = async (product) => {
    const stock = Number(stockDrafts[product.id] ?? product.stock);
    if (!Number.isInteger(stock) || stock < 0) return showToast('Stock must be a whole number of zero or more.');
    try {
      let payload;
      if (Array.isArray(product.variants) && product.variants.length > 1) {
        const base = Math.floor(stock / product.variants.length);
        const rem = stock % product.variants.length;
        payload = {
          variants: product.variants.map((v, idx) => ({
            id: v.id,
            ...(v.externalId != null ? { externalId: v.externalId } : {}),
            title: v.title || v.size || v.color || `Variant ${idx + 1}`,
            ...(v.size ? { size: v.size } : {}),
            ...(v.color ? { color: v.color } : {}),
            stock: base + (idx < rem ? 1 : 0)
          }))
        };
      } else {
        payload = { stock };
      }
      const result = await api.updateProduct(product.id, payload);
      if (result.success) {
        setProducts((current) => current.map((item) => (item.id === product.id ? result.product : item)));
        showToast('Stock quantity updated.');
      }
    } catch (error) {
      showToast(error.message || 'Could not update stock.');
    }
  };

  const handleVariantStockSave = async (product) => {
    setSavingInventoryId(product.id);
    try {
      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
      let payload;
      if (hasVariants) {
        const nextVariants = product.variants.map((variant) => {
          const draftKey = `${product.id}:${variant.id}`;
          const nextStock = Number(variantStockDrafts[draftKey] ?? variant.stock ?? 0);
          if (!Number.isInteger(nextStock) || nextStock < 0) {
            throw new Error(`Invalid stock value for ${variant.title || variant.size || variant.color || 'variant'}.`);
          }
          return {
            id: variant.id,
            externalId: variant.externalId || undefined,
            title: variant.title || '',
            size: variant.size || null,
            color: variant.color || null,
            price: variant.price,
            compareAtPrice: variant.compareAtPrice ?? null,
            available: nextStock > 0,
            stock: nextStock
          };
        });
        payload = { variants: nextVariants };
      } else {
        const nextStock = Number(stockDrafts[product.id] ?? product.stock ?? 0);
        if (!Number.isInteger(nextStock) || nextStock < 0) {
          throw new Error('Stock must be a whole number of zero or more.');
        }
        payload = { stock: nextStock };
      }

      const result = await api.updateProduct(product.id, payload);
      if (result.success && result.product) {
        setProducts((current) => current.map((item) => (item.id === product.id ? result.product : item)));
        setVariantStockDrafts((prev) => {
          const next = { ...prev };
          (product.variants || []).forEach((v) => { delete next[`${product.id}:${v.id}`]; });
          return next;
        });
        setStockDrafts((prev) => {
          const next = { ...prev };
          delete next[product.id];
          return next;
        });
        showToast(`Inventory updated for "${product.title.slice(0, 32)}"`);
      }
    } catch (error) {
      showToast(error.message || 'Could not update inventory.');
    } finally {
      setSavingInventoryId(null);
    }
  };

  const adjustVariantDraft = (productId, variantId, currentStock, delta) => {
    const key = `${productId}:${variantId}`;
    setVariantStockDrafts((prev) => {
      const base = Number(prev[key] ?? currentStock ?? 0);
      return { ...prev, [key]: Math.max(0, base + delta) };
    });
  };

  const inventorySummary = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    products.forEach((p) => {
      const s = Number(p.stock ?? 0);
      if (s <= 0) outOfStock += 1;
      else if (s <= 5) lowStock += 1;
      else inStock += 1;
    });
    return { total: products.length, inStock, lowStock, outOfStock };
  }, [products]);

  const filteredInventoryProducts = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return products.filter((p) => {
      const s = Number(p.stock ?? 0);
      if (inventoryStockFilter === 'out' && s > 0) return false;
      if (inventoryStockFilter === 'low' && (s <= 0 || s > 5)) return false;
      if (inventoryStockFilter === 'in' && s <= 5) return false;
      if (inventoryCategoryFilter !== 'All' && getProductGroup(p) !== inventoryCategoryFilter) return false;
      if (!q) return true;
      return (
        p.title?.toLowerCase().includes(q) ||
        p.handle?.toLowerCase().includes(q) ||
        p.subcategory?.toLowerCase().includes(q)
      );
    });
  }, [products, inventorySearch, inventoryStockFilter, inventoryCategoryFilter]);

  const handleRefund = async (orderId, remainingAmount) => {
    const amountInput = window.prompt(
      `Enter a refund amount in GBP, or leave blank to refund the full remaining £${remainingAmount.toFixed(2)}:`
    );
    if (amountInput === null) return;
    const amount = amountInput.trim() ? Number(amountInput) : undefined;
    if (amount !== undefined && (!Number.isFinite(amount) || amount <= 0 || amount > remainingAmount)) {
      showToast('Enter a valid amount up to the remaining refund balance.');
      return;
    }
    const confirmation = amount === undefined
      ? `Refund the remaining £${remainingAmount.toFixed(2)} for order ${orderId}?`
      : `Refund £${amount.toFixed(2)} for order ${orderId}?`;
    if (!window.confirm(confirmation)) return;
    try {
      await api.refundOrder(orderId, { requestId: crypto.randomUUID(), ...(amount === undefined ? {} : { amount }) });
      showToast(`Refund initiated for ${orderId}`);
      await fetchAdminData();
    } catch (error) {
      showToast(error.message || 'Could not refund this order.');
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.orderStatus !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderId?.toLowerCase().includes(q) ||
        o.customer?.name?.toLowerCase().includes(q) ||
        o.customer?.email?.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const getProductGroup = (p) => {
    const category = String(p.category || '').trim().toLowerCase();
    const collection = String(p.collectionSlug || '').trim().toLowerCase();
    if (category.includes('kid') || collection.includes('kid')) return 'Kids';
    if (category.includes('scarf') || category.includes('hijab') || collection.includes('scarf') || collection.includes('hijab')) return 'Scarves';
    if (category.includes('unstitched') || collection.includes('unstitched')) return 'Unstitched';
    return "Women's";
  };

  const availableProductSubcategories = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => {
      if (productCategoryFilter !== 'All' && getProductGroup(p) !== productCategoryFilter) return;
      const sub = p.subcategory || p.category || 'Uncategorized';
      counts.set(sub, (counts.get(sub) || 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [products, productCategoryFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCategoryFilter !== 'All' && getProductGroup(p) !== productCategoryFilter) return false;
      const sub = p.subcategory || p.category || 'Uncategorized';
      if (productSubcategoryFilter !== 'All' && sub !== productSubcategoryFilter) return false;
      return !q || p.title?.toLowerCase().includes(q) || p.handle?.toLowerCase().includes(q) || p.subcategory?.toLowerCase().includes(q);
    });
  }, [products, productSearch, productCategoryFilter, productSubcategoryFilter]);

  const PRODUCTS_PER_PAGE = 24;
  const productTotalPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
  const paginatedProducts = useMemo(() => {
    const start = (productPage - 1) * PRODUCTS_PER_PAGE;
    return filteredProducts.slice(start, start + PRODUCTS_PER_PAGE);
  }, [filteredProducts, productPage]);

  useEffect(() => {
    setProductPage(1);
  }, [productSearch, productCategoryFilter, productSubcategoryFilter]);

  if (initializing) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-sasta-muted">Checking administrator access...</div>;
  }

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminLoginError('');
    setAdminLoginSubmitting(true);
    try {
      let res;
      if (adminTwoFaChallenge) {
        res = await verify2fa(adminTwoFaChallenge, adminOtpCode.trim());
      } else if (adminEmailOtpChallenge) {
        res = await verifyEmailOtp(adminEmailOtpChallenge, adminOtpCode.trim());
      } else {
        res = await login(adminLoginForm.email.trim(), adminLoginForm.password);
      }

      if (res?.requiresEmailOtp && res.challengeId) {
        setAdminEmailOtpChallenge(res.challengeId);
        setAdminOtpCode('');
        return;
      }
      if (res?.requires2fa && res.challengeToken) {
        setAdminTwoFaChallenge(res.challengeToken);
        setAdminEmailOtpChallenge('');
        setAdminOtpCode('');
        return;
      }
      if (!res?.success) {
        setAdminLoginError(res?.message || 'Invalid admin email or password.');
        return;
      }
      if (res.user?.role !== 'admin') {
        setAdminLoginError('This account does not have administrator access.');
        return;
      }
      setAccessDenied(false);
      setAdminEmailOtpChallenge('');
      setAdminTwoFaChallenge('');
      setAdminOtpCode('');
    } finally {
      setAdminLoginSubmitting(false);
    }
  };

  if (accessDenied || user?.role !== 'admin') {
    const needsCode = Boolean(adminTwoFaChallenge || adminEmailOtpChallenge);
    return (
      <div className="min-h-screen grid place-items-center bg-sasta-yellow-cream/60 px-4">
        <form onSubmit={handleAdminLogin} className="w-full max-w-md rounded-2xl border border-sasta-border bg-white p-7 shadow-card space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sasta-gold-dark">Sasta Bazaar Store</p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-sasta-navy">Admin Portal Sign In</h1>
            <p className="mt-1 text-xs text-sasta-body">
              {user && user.role !== 'admin'
                ? `Signed in as ${user.email} (customer). Please sign in with an administrator account.`
                : 'Sign in with your administrator email and password.'}
            </p>
          </div>

          {adminLoginError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {adminLoginError}
            </div>
          )}

          {needsCode ? (
            <div>
              <label className="block text-xs font-semibold text-sasta-heading mb-1">
                {adminTwoFaChallenge ? '2FA Authenticator / Backup Code' : 'Email Verification Code'}
              </label>
              <input
                type="text"
                required
                value={adminOtpCode}
                onChange={(e) => setAdminOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-lg border border-sasta-border px-3 py-2 text-sm tracking-widest focus:border-sasta-gold focus:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-sasta-heading mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={adminLoginForm.email}
                  onChange={(e) => setAdminLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="admin@sastabazaarclothing.com"
                  className="w-full rounded-lg border border-sasta-border px-3 py-2 text-sm focus:border-sasta-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-sasta-heading mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={adminLoginForm.password}
                  onChange={(e) => setAdminLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-sasta-border px-3 py-2 text-sm focus:border-sasta-gold focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={adminLoginSubmitting}
            className="w-full rounded-full bg-sasta-gold py-2.5 text-xs font-bold uppercase tracking-wider text-sasta-heading hover:bg-sasta-gold-hover disabled:opacity-60"
          >
            {adminLoginSubmitting ? 'Signing in...' : needsCode ? 'Verify Code' : 'Sign In to Admin Portal'}
          </button>

          {needsCode && (
            <button
              type="button"
              onClick={() => {
                setAdminTwoFaChallenge('');
                setAdminEmailOtpChallenge('');
                setAdminOtpCode('');
                setAdminLoginError('');
              }}
              className="w-full text-xs text-sasta-muted hover:text-sasta-heading"
            >
              &larr; Back to Email &amp; Password
            </button>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="bg-neutral-50 min-h-screen py-8 sm:py-12 text-sasta-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-sasta-border">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="SASTA BAZAAR" className="h-12 w-auto object-contain" />
            <div>
              <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block">
                Independent Store Controller
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-sasta-navy">
                Sasta Bazaar &bull; Store Admin
              </h1>
              <p className="text-xs text-sasta-muted mt-0.5">
                Manage orders, invoices, tracking, inventory, inquiries &amp; leads.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => fetchAdminData()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 bg-white border border-sasta-border text-xs font-semibold px-3 py-2 rounded-md hover:bg-neutral-100 disabled:opacity-60"
            >
              {loading ? <InlineSpinner className="h-3.5 w-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
              <span>{loading ? 'Loading…' : 'Refresh'}</span>
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-md shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {notification && (
          <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-md animate-fade-in text-center">
            {notification}
          </div>
        )}

        {/* Analytics Top Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-sasta-muted">
              <span className="text-xs font-semibold uppercase">Total Revenue</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-sasta-navy">
              £{stats.totalSales?.toFixed(2)}
            </div>
            <span className="text-[11px] text-emerald-600 font-medium">All-time collected</span>
          </div>

          <div className="bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-sasta-muted">
              <span className="text-xs font-semibold uppercase">Total Orders</span>
              <ShoppingBag className="w-4 h-4 text-sasta-gold-dark" />
            </div>
            <div className="text-2xl font-bold text-sasta-navy">{stats.totalOrders}</div>
            <span className="text-[11px] text-amber-700 font-medium">{stats.pendingOrders} Processing</span>
          </div>

          <div className="bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-sasta-muted">
              <span className="text-xs font-semibold uppercase">Live Catalog</span>
              <Package className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-sasta-navy">{stats.totalProducts}</div>
            <span className="text-[11px] text-sasta-muted">Ethnic garments</span>
          </div>

          <div className="bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-sasta-muted">
              <span className="text-xs font-semibold uppercase">Leads &amp; Inquiries</span>
              <Users className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-sasta-navy">
              {stats.totalSubscribers} / {stats.totalInquiries || inquiries.length}
            </div>
            <span className="text-[11px] text-purple-600 font-medium">Subscribers / Inquiries</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-sasta-border gap-6 text-xs font-bold uppercase tracking-wider">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'analytics' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Analytics ({analyticsDays === 1 ? '24h' : `${analyticsDays}d`})
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'orders' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Orders ({orderTotal})
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'products' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'inventory' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Inventory ({inventorySummary.lowStock + inventorySummary.outOfStock} alerts)
          </button>
          <button
            onClick={() => setActiveTab('inquiries')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'inquiries' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Inquiries ({inquiries.length})
          </button>
          <button
            onClick={() => setActiveTab('subscribers')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'subscribers' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Subscribers ({subscribers.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'reviews' ? 'border-sasta-navy text-sasta-navy' : 'border-transparent text-sasta-muted hover:text-sasta-heading'
            }`}
          >
            Reviews ({reviews.length})
          </button>
        </div>

        {activeTab === 'analytics' && (
          <AdminAnalyticsPanel
            analytics={analytics}
            periodDays={analyticsDays}
            onChangePeriod={(days) => refreshAnalytics(days)}
            onRefresh={() => refreshAnalytics(analyticsDays)}
            loading={analyticsLoading}
          />
        )}

        {/* TAB 1: ORDERS TABLE */}
        {activeTab === 'orders' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-lg border border-sasta-border">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-3.5 h-3.5 text-sasta-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search Order ID, customer name or email..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-sasta-border rounded-md focus:border-sasta-gold outline-none"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="text-xs border border-sasta-border rounded-md px-3 py-1.5 bg-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Awaiting Payment">Awaiting Payment</option>
                  <option value="Processing">Processing</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setSelectedProductIds(selectedProductIds.length === filteredProducts.length ? [] : filteredProducts.map((product) => product.id))} className="rounded-md border border-sasta-border px-3 py-1.5 text-xs font-semibold">
                  {selectedProductIds.length === filteredProducts.length && filteredProducts.length ? 'Clear selection' : 'Select filtered'}
                </button>
                {selectedProductIds.length > 0 && <button type="button" onClick={handleBulkDeleteProducts} disabled={bulkUploading} className="inline-flex items-center gap-1 rounded-md bg-rose-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Delete selected ({selectedProductIds.length})</button>}
                <button
                  type="button"
                  onClick={() => fetchAdminData(orderPage)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 border border-sasta-border bg-white hover:bg-neutral-50 px-3 py-1.5 rounded-md text-xs font-semibold disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh Orders</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportOrdersCsv}
                  className="inline-flex items-center gap-1.5 border border-sasta-border bg-sasta-yellow-cream/60 hover:bg-sasta-yellow-light px-3 py-1.5 rounded-md text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-sasta-border rounded-lg overflow-x-auto shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-sasta-yellow-cream/60 border-b border-sasta-border font-serif text-[11px] uppercase tracking-wider text-sasta-heading">
                  <tr>
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Items &amp; Payment</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Courier &amp; Tracking</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sasta-border/60">
                  {filteredOrders.map((o) => (
                    <tr key={o.orderId} className="hover:bg-neutral-50">
                      <td className="py-3 px-4 font-bold text-sasta-navy">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="hover:underline text-sasta-gold-dark font-extrabold flex items-center gap-1"
                        >
                          <span>{o.orderId}</span>
                        </button>
                        {o.createdAt && (
                          <div className="text-[10px] font-normal text-sasta-muted mt-0.5">
                            {new Date(o.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <strong>{o.customer.name}</strong>
                        <div className="text-[11px] text-sasta-muted">{o.customer.email}</div>
                        <div className="text-[10px] text-sasta-muted">
                          {o.customer.city} {o.customer.postcode ? `• ${o.customer.postcode}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{o.items?.length || 0} item(s)</div>
                        <div className="text-[10px] text-sasta-muted">
                          {o.paymentMethod || 'Stripe'} •{' '}
                          <span className={o.paymentStatus === 'Paid' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                            {o.paymentStatus}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-sasta-heading">
                        £{o.total?.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 space-y-1.5">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          o.orderStatus === 'Delivered'
                            ? 'bg-emerald-100 text-emerald-800'
                            : o.orderStatus === 'Dispatched' || o.orderStatus === 'Shipped'
                            ? 'bg-blue-100 text-blue-800'
                            : o.orderStatus === 'Cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {o.orderStatus}
                        </span>
                        {!['Delivered', 'Cancelled'].includes(o.orderStatus) && (
                          <select
                            aria-label={`Update status for ${o.orderId}`}
                            value={o.orderStatus}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              if (nextStatus === o.orderStatus) return;
                              if (nextStatus === 'Dispatched') {
                                setDispatchModal({
                                  orderId: o.orderId,
                                  courier: o.courier || 'Royal Mail Tracked 48',
                                  trackingNumber: o.trackingNumber || ''
                                });
                              } else if (nextStatus === 'Cancelled') {
                                handleCancelOrder(o.orderId);
                              } else {
                                handleUpdateStatus(o.orderId, nextStatus);
                              }
                            }}
                            className="block w-full min-w-[125px] text-[11px] font-semibold border border-sasta-border rounded px-2 py-1 bg-white text-sasta-heading focus:border-sasta-gold outline-none"
                          >
                            <option value={o.orderStatus}>{o.orderStatus}</option>
                            {o.orderStatus === 'Awaiting Payment' && (
                              <option value="Processing">Mark Processing</option>
                            )}
                            {o.orderStatus === 'Processing' && (
                              <option value="Dispatched">Mark Dispatched</option>
                            )}
                            {(o.orderStatus === 'Dispatched' || o.orderStatus === 'Shipped') && (
                              <option value="Delivered">Mark Delivered</option>
                            )}
                            <option value="Cancelled">Cancel Order</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[11px]">
                        <div>{o.courier || 'Pending'}</div>
                        <span className="font-mono text-sasta-muted">{o.trackingNumber || 'Not assigned'}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="inline-flex items-center gap-1 border border-sasta-border bg-white hover:bg-neutral-100 text-sasta-heading text-[10px] font-bold px-2 py-1 rounded"
                            title="View Order Details"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View</span>
                          </button>
                          <a
                            href={`/api/orders/${encodeURIComponent(o.orderId)}/invoice`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 border border-sasta-border bg-sasta-yellow-cream hover:bg-sasta-yellow-light text-sasta-heading text-[10px] font-bold px-2 py-1 rounded"
                            title="Print / Download Invoice"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Invoice</span>
                          </a>
                          {o.orderStatus === 'Processing' && (
                            <button
                              type="button"
                              onClick={() => setDispatchModal({
                                orderId: o.orderId,
                                courier: o.courier || 'Royal Mail Tracked 48',
                                trackingNumber: o.trackingNumber || ''
                              })}
                              className="bg-sasta-navy hover:bg-sasta-navy-light text-white text-[10px] font-bold px-2.5 py-1 rounded shadow-2xs"
                            >
                              Dispatch
                            </button>
                          )}
                          {(o.orderStatus === 'Dispatched' || o.orderStatus === 'Shipped') && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(o.orderId, 'Delivered')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-1 rounded shadow-2xs"
                            >
                              Delivered
                            </button>
                          )}
                          {['Awaiting Payment', 'Processing', 'Dispatched', 'Shipped'].includes(o.orderStatus) && (
                            <HoldToConfirmButton
                              onConfirm={() => handleCancelOrder(o.orderId)}
                              holdingLabel="Holding..."
                              confirmedLabel="Cancelled"
                              title="Hold to Cancel Order"
                              fillClassName="bg-rose-500/25"
                              className="border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-1 rounded"
                            >
                              Cancel
                            </HoldToConfirmButton>
                          )}
                          {o.paymentStatus === 'Paid' && (
                            <button
                              type="button"
                              onClick={() => handleRefund(o.orderId, Math.max(0, o.total - (o.refundedAmount || 0)))}
                              className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-2.5 py-1 rounded shadow-2xs"
                            >
                              Refund
                            </button>
                          )}
                          <HoldToConfirmButton
                            onConfirm={() => handleDeleteOrder(o.orderId)}
                            holdingLabel="Deleting..."
                            confirmedLabel="Deleted"
                            title="Hold to Delete Order"
                            fillClassName="bg-red-500/25"
                            className="inline-flex items-center gap-1 border border-red-300 bg-white hover:bg-red-50 text-red-700 text-[10px] font-bold px-2 py-1 rounded"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hold to Delete</span>
                          </HoldToConfirmButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-sasta-muted">
                        No orders match your current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="flex items-center justify-between gap-3 border-t border-sasta-border px-4 py-3 text-xs">
                <span className="text-sasta-muted">{orderTotal} total orders &middot; Page {orderPage} of {orderPages}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={loading || orderPage <= 1}
                    onClick={() => fetchAdminData(orderPage - 1)}
                    className="rounded border border-sasta-border px-3 py-1.5 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={loading || orderPage >= orderPages}
                    onClick={() => fetchAdminData(orderPage + 1)}
                    className="rounded border border-sasta-border px-3 py-1.5 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS MANAGER */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-lg border border-sasta-border">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className="w-3.5 h-3.5 text-sasta-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products by title, handle, or subcategory..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-sasta-border rounded-md focus:border-sasta-gold outline-none"
                  />
                </div>
                <select
                  value={productCategoryFilter}
                  onChange={(e) => {
                    setProductCategoryFilter(e.target.value);
                    setProductSubcategoryFilter('All');
                  }}
                  className="text-xs border border-sasta-border rounded-md px-3 py-1.5 bg-white font-semibold"
                >
                  <option value="All">All Categories ({products.length})</option>
                  <option value="Women's">Women&apos;s</option>
                  <option value="Kids">Kids</option>
                  <option value="Scarves">Scarves / Hijabs</option>
                  <option value="Unstitched">Unstitched</option>
                </select>
                <select
                  value={productSubcategoryFilter}
                  onChange={(e) => setProductSubcategoryFilter(e.target.value)}
                  className="text-xs border border-sasta-border rounded-md px-3 py-1.5 bg-white font-semibold"
                >
                  <option value="All">All Subcategories</option>
                  {availableProductSubcategories.map(([sub, count]) => (
                    <option key={sub} value={sub}>
                      {sub} ({count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sasta-gold px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-sasta-heading hover:bg-sasta-gold-hover"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportProductsToExcel(filteredProducts)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-sasta-border bg-sasta-yellow-cream px-3 py-1.5 text-xs font-semibold text-sasta-heading hover:bg-sasta-yellow-light"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Excel</span>
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-sasta-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-sasta-navy-light">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{bulkUploading ? 'Updating…' : 'Upload Stock Excel'}</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    disabled={bulkUploading}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setBulkUploading(true);
                      try {
                        const items = await parseProductsExcelFile(file);
                        const res = await api.bulkUpdateProductStock(items);
                        showToast(res.message || `Updated ${res.updatedCount} products!`);
                        await fetchAdminData();
                      } catch (err) {
                        showToast(err.message || 'Could not process Excel file.');
                      } finally {
                        setBulkUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {paginatedProducts.map((p) => {
                const groupLabel = getProductGroup(p);
                return (
                <div key={p.id} className="bg-white rounded-lg border border-sasta-border p-3 flex flex-col justify-between shadow-2xs">
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={selectedProductIds.includes(p.id)} onChange={(event) => setSelectedProductIds((ids) => event.target.checked ? [...new Set([...ids, p.id])] : ids.filter((id) => id !== p.id))} />Select</label>
                  <div className="space-y-2">
                    <img
                      src={p.primaryImage || p.images?.[0] || '/product-placeholder.svg'}
                      alt={p.title}
                      onError={(e) => { e.currentTarget.src = '/product-placeholder.svg'; }}
                      className="w-full aspect-[3/4] object-cover rounded bg-neutral-100"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        groupLabel === 'Kids'
                          ? 'bg-purple-100 text-purple-800'
                          : groupLabel === 'Scarves'
                          ? 'bg-emerald-100 text-emerald-800'
                          : groupLabel === 'Unstitched'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-sasta-yellow-soft text-sasta-heading'
                      }`}>
                        {groupLabel}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sasta-gold-dark truncate">
                        {p.subcategory || p.category}
                      </span>
                      {p.isActive === false && (
                        <span className="text-[10px] font-bold uppercase rounded-full bg-rose-100 px-2 py-0.5 text-rose-700">Inactive</span>
                      )}
                    </div>
                    <h4 className="font-medium text-xs text-sasta-heading line-clamp-2" title={p.title}>
                      {p.title}
                    </h4>
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-sm text-sasta-navy">£{p.price.toFixed(2)}</span>
                      {p.compareAtPrice && (
                        <span className="text-xs text-sasta-muted line-through">£{p.compareAtPrice.toFixed(2)}</span>
                      )}
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                      <span>Stock</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={stockDrafts[p.id] ?? p.stock}
                        onChange={(event) => setStockDrafts({ ...stockDrafts, [p.id]: event.target.value })}
                        className="w-20 border border-sasta-border rounded px-2 py-1"
                      />
                      <button onClick={() => handleStockSave(p)} className="text-sasta-gold-dark font-semibold">Save</button>
                    </label>
                  </div>

                  <div className="pt-3 border-t border-sasta-border/60 flex items-center justify-between text-xs mt-3">
                    <button
                      type="button"
                      onClick={async () => {
                        const willHide = p.isActive !== false;
                        if (willHide && !window.confirm(`Hide “${p.title}” from the live store?`)) return;
                        try {
                          await api.updateProduct(p.id, { isActive: !willHide });
                          showToast(willHide ? 'Product hidden from the live store.' : 'Product restored to the live store.');
                          await fetchAdminData();
                        } catch (error) {
                          showToast(error.message || 'Could not update product visibility.');
                        }
                      }}
                      className={`font-semibold ${p.isActive === false ? 'text-emerald-700 hover:text-emerald-800' : 'text-amber-700 hover:text-amber-800'}`}
                    >
                      {p.isActive === false ? 'Restore' : 'Hide'}
                    </button>
                    <Link to={`/product/${p.handle}`} target="_blank" className="text-sasta-gold-dark font-semibold hover:underline">
                      View Live &rarr;
                    </Link>
                    <button
                      onClick={() => handleDeleteProduct(p.id)}
                      disabled={deletingProductId === p.id}
                      className="inline-flex items-center gap-1.5 text-rose-700 hover:text-rose-800 disabled:opacity-50"
                      title="Delete Product"
                    >
                      {deletingProductId === p.id ? <InlineSpinner className="h-4 w-4" /> : <Trash2 className="w-4 h-4" />}
                      <span>{deletingProductId === p.id ? 'Deleting...' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>

            {productTotalPages > 1 && (
              <div className="flex items-center justify-between gap-3 bg-white border border-sasta-border rounded-lg px-4 py-3 text-xs">
                <span className="text-sasta-muted">{filteredProducts.length} products &middot; Page {productPage} of {productTotalPages}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={productPage <= 1}
                    onClick={() => setProductPage((p) => p - 1)}
                    className="rounded border border-sasta-border px-3 py-1.5 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={productPage >= productTotalPages}
                    onClick={() => setProductPage((p) => p + 1)}
                    className="rounded border border-sasta-border px-3 py-1.5 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2B: INVENTORY MANAGER */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            {/* Inventory Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setInventoryStockFilter('all')}
                className={`text-left rounded-lg border p-3.5 transition-colors ${
                  inventoryStockFilter === 'all' ? 'border-sasta-navy bg-sasta-yellow-cream/40' : 'border-sasta-border bg-white hover:border-sasta-gold'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-sasta-muted block">Total Products</span>
                <strong className="text-xl font-bold text-sasta-heading">{inventorySummary.total}</strong>
              </button>
              <button
                type="button"
                onClick={() => setInventoryStockFilter('in')}
                className={`text-left rounded-lg border p-3.5 transition-colors ${
                  inventoryStockFilter === 'in' ? 'border-emerald-600 bg-emerald-50/70' : 'border-sasta-border bg-white hover:border-emerald-400'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">Healthy Stock (&gt;5)</span>
                <strong className="text-xl font-bold text-emerald-800">{inventorySummary.inStock}</strong>
              </button>
              <button
                type="button"
                onClick={() => setInventoryStockFilter('low')}
                className={`text-left rounded-lg border p-3.5 transition-colors ${
                  inventoryStockFilter === 'low' ? 'border-amber-600 bg-amber-50/80' : 'border-sasta-border bg-white hover:border-amber-400'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">Low Stock (1–5)</span>
                <strong className="text-xl font-bold text-amber-800">{inventorySummary.lowStock}</strong>
              </button>
              <button
                type="button"
                onClick={() => setInventoryStockFilter('out')}
                className={`text-left rounded-lg border p-3.5 transition-colors ${
                  inventoryStockFilter === 'out' ? 'border-red-600 bg-red-50/80' : 'border-sasta-border bg-white hover:border-red-400'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 block">Out of Stock (0)</span>
                <strong className="text-xl font-bold text-red-700">{inventorySummary.outOfStock}</strong>
              </button>
            </div>

            {/* Search & Filters Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-lg border border-sasta-border">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className="w-3.5 h-3.5 text-sasta-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Search inventory by title, handle, or subcategory..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-sasta-border rounded-md focus:border-sasta-gold outline-none"
                  />
                </div>
                <select
                  value={inventoryCategoryFilter}
                  onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                  className="text-xs border border-sasta-border rounded-md px-3 py-1.5 bg-white font-semibold"
                >
                  <option value="All">All Categories</option>
                  <option value="Women's">Women&apos;s</option>
                  <option value="Kids">Kids</option>
                  <option value="Scarves">Scarves / Hijabs</option>
                  <option value="Unstitched">Unstitched</option>
                </select>
                <select
                  value={inventoryStockFilter}
                  onChange={(e) => setInventoryStockFilter(e.target.value)}
                  className="text-xs border border-sasta-border rounded-md px-3 py-1.5 bg-white font-semibold"
                >
                  <option value="all">All Stock Levels</option>
                  <option value="in">Healthy Stock (&gt;5)</option>
                  <option value="low">Low Stock (1–5)</option>
                  <option value="out">Out of Stock (0)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => exportProductsToExcel(products)}
                className="inline-flex items-center gap-1.5 bg-white border border-sasta-border hover:border-sasta-gold text-sasta-heading text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-md shadow-2xs shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Stock Sheet</span>
              </button>
            </div>

            {/* Inventory Table */}
            <div className="bg-white border border-sasta-border rounded-lg overflow-x-auto shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-sasta-yellow-cream/60 border-b border-sasta-border font-serif text-[11px] uppercase tracking-wider text-sasta-heading">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Total Stock</th>
                    <th className="py-3 px-4">Size / Shade Stock Controls</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sasta-border/60">
                  {filteredInventoryProducts.slice(0, 60).map((p) => {
                    const totalStock = Number(p.stock ?? 0);
                    const badgeClass = totalStock <= 0
                      ? 'bg-red-100 text-red-700'
                      : totalStock <= 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700';
                    const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;
                    const isSaving = savingInventoryId === p.id;

                    return (
                      <tr key={p.id} className="hover:bg-neutral-50/70 align-top">
                        <td className="py-3 px-4 max-w-xs">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.primaryImage || p.images?.[0] || '/product-placeholder.svg'}
                              alt={p.title}
                              onError={(e) => { e.currentTarget.src = '/product-placeholder.svg'; }}
                              className="w-11 h-14 object-cover rounded border border-sasta-border bg-neutral-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-sasta-heading line-clamp-2">{p.title}</p>
                              <span className="text-[10px] text-sasta-muted block truncate">{p.subcategory || p.category} • £{Number(p.price || 0).toFixed(2)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${badgeClass}`}>
                            {totalStock <= 0 ? 'Out of Stock (0)' : `${totalStock} units`}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {hasVariants ? (
                            <div className="flex flex-wrap gap-2">
                              {p.variants.map((v) => {
                                const draftKey = `${p.id}:${v.id}`;
                                const val = variantStockDrafts[draftKey] ?? v.stock ?? 0;
                                const label = v.size || v.color || v.title || 'Default';
                                return (
                                  <div key={v.id} className="inline-flex items-center gap-1 rounded border border-sasta-border bg-sasta-yellow-cream/30 px-2 py-1">
                                    <span className="text-[10px] font-bold text-sasta-navy mr-1">{label}:</span>
                                    <button
                                      type="button"
                                      onClick={() => adjustVariantDraft(p.id, v.id, v.stock, -1)}
                                      className="w-5 h-5 rounded bg-white border border-sasta-border text-sasta-heading font-bold hover:bg-neutral-100"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      min="0"
                                      value={val}
                                      onChange={(e) => setVariantStockDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))}
                                      className="w-12 text-center border border-sasta-border rounded py-0.5 text-xs font-bold bg-white"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => adjustVariantDraft(p.id, v.id, v.stock, 1)}
                                      className="w-5 h-5 rounded bg-white border border-sasta-border text-sasta-heading font-bold hover:bg-neutral-100"
                                    >
                                      +
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <input
                              type="number"
                              min="0"
                              value={stockDrafts[p.id] ?? p.stock ?? 0}
                              onChange={(e) => setStockDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                              className="w-20 border border-sasta-border rounded px-2 py-1 text-xs font-bold"
                            />
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleVariantStockSave(p)}
                            className="bg-sasta-navy hover:bg-sasta-navy-light text-white text-[11px] font-bold uppercase tracking-wider px-3.5 py-2 rounded shadow-2xs disabled:opacity-50"
                          >
                            <span className="inline-flex items-center gap-1.5">{isSaving && <InlineSpinner className="h-3.5 w-3.5" />}{isSaving ? 'Saving...' : 'Update Stock'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredInventoryProducts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-sasta-muted">
                        No products match this inventory filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="bg-white border border-sasta-border rounded-lg overflow-x-auto shadow-2xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-sasta-yellow-cream/60 border-b border-sasta-border font-serif text-[11px] uppercase tracking-wider text-sasta-heading">
                <tr>
                  <th className="py-3 px-4">ID / Type</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Subject / Details</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sasta-border/60">
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-4 font-mono font-bold text-sasta-navy">
                      <div>{inq.id}</div>
                      <span className="text-[10px] uppercase text-sasta-gold-dark">{inq.type}</span>
                    </td>
                    <td className="py-3 px-4">
                      <strong>{inq.name}</strong>
                      <div className="text-[11px] text-sasta-muted">{inq.email}</div>
                      {inq.phone && <div className="text-[10px] text-sasta-muted">{inq.phone}</div>}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-semibold text-sasta-heading">{inq.subject || inq.garmentType || 'Inquiry'}</div>
                      <p className="text-[11px] text-sasta-body mt-0.5 whitespace-pre-wrap">{inq.message || inq.details}</p>
                      {inq.orderRef && <div className="text-[10px] text-sasta-gold-dark mt-0.5">Order: {inq.orderRef}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                        {inq.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-sasta-muted">
                      {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString('en-GB') : '-'}
                    </td>
                  </tr>
                ))}
                {inquiries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sasta-muted">
                      <MessageSquare className="w-5 h-5 mx-auto mb-1 opacity-50" />
                      No inquiries received yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: SUBSCRIBERS */}
        {activeTab === 'subscribers' && (
          <div className="bg-white border border-sasta-border rounded-lg overflow-x-auto shadow-2xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-sasta-yellow-cream/60 border-b border-sasta-border font-serif text-[11px] uppercase tracking-wider text-sasta-heading">
                <tr>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Subscribed On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sasta-border/60">
                {subscribers.map((sub) => (
                  <tr key={sub.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-4 font-medium text-sasta-heading">{sub.email}</td>
                    <td className="py-3 px-4 font-mono text-sasta-gold-dark font-bold">{sub.couponCode || 'Pending verification'}</td>
                    <td className="py-3 px-4 text-sasta-muted">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('en-GB') : '-'}
                    </td>
                  </tr>
                ))}
                {subscribers.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-sasta-muted">No newsletter subscribers yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 5: REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="bg-white border border-sasta-border rounded-lg overflow-x-auto shadow-2xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-sasta-yellow-cream/60 border-b border-sasta-border font-serif text-[11px] uppercase tracking-wider text-sasta-heading">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Reviewer</th>
                  <th className="py-3 px-4">Rating &amp; Review</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sasta-border/60">
                {reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-4 max-w-[180px]">
                      {rev.productHandle ? (
                        <Link to={`/product/${rev.productHandle}`} target="_blank" className="font-semibold text-sasta-gold-dark hover:underline line-clamp-2">
                          {rev.productTitle}
                        </Link>
                      ) : (
                        <span className="text-sasta-muted">{rev.productTitle || 'Store Product'}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <strong>{rev.reviewerName}</strong>
                      {rev.reviewerEmail && <div className="text-[11px] text-sasta-muted">{rev.reviewerEmail}</div>}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-bold text-sasta-gold-dark">{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</div>
                      {rev.title && <div className="font-semibold text-sasta-heading">{rev.title}</div>}
                      <p className="text-[11px] text-sasta-body mt-0.5">{rev.body}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        rev.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rev.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {rev.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      {rev.status !== 'published' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updateAdminReviewStatus(rev.id, 'published');
                            showToast('Review published');
                            fetchAdminData();
                          }}
                          className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-1 rounded"
                        >
                          Publish
                        </button>
                      )}
                      {rev.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updateAdminReviewStatus(rev.id, 'rejected');
                            showToast('Review hidden');
                            fetchAdminData();
                          }}
                          className="border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-bold px-2 py-1 rounded"
                        >
                          Hide
                        </button>
                      )}
                      <HoldToConfirmButton
                        onConfirm={async () => {
                          await api.deleteAdminReview(rev.id);
                          showToast('Review deleted');
                          fetchAdminData();
                        }}
                        holdingLabel="Holding..."
                        confirmedLabel="Deleted"
                        title="Hold to Delete Review"
                        fillClassName="bg-rose-500/25"
                        className="border border-rose-300 bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-1 rounded"
                      >
                        Hold to Delete
                      </HoldToConfirmButton>
                    </td>
                  </tr>
                ))}
                {reviews.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sasta-muted">No customer reviews submitted yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ORDER DETAILS MODAL */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
            <div className="bg-white rounded-xl border border-sasta-border max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-start justify-between border-b border-sasta-border pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-sasta-gold-dark">Order Details</span>
                  <h3 className="font-serif text-xl font-bold text-sasta-navy">{selectedOrder.orderId}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/orders/${encodeURIComponent(selectedOrder.orderId)}/invoice`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading text-xs font-bold px-3.5 py-1.5 rounded-full"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Print / PDF Invoice</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="p-1 text-sasta-muted hover:text-sasta-heading"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-sasta-yellow-cream/40 border border-sasta-border space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-sasta-gold-dark">Customer &amp; Shipping</p>
                  <p className="font-bold text-sasta-heading">{selectedOrder.customer?.name}</p>
                  <p>{selectedOrder.customer?.email}</p>
                  <p>{selectedOrder.customer?.phone || 'No phone provided'}</p>
                  <p className="pt-1 text-sasta-body">
                    {selectedOrder.customer?.address}, {selectedOrder.customer?.city} {selectedOrder.customer?.postcode}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-sasta-yellow-cream/40 border border-sasta-border space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-sasta-gold-dark">Payment &amp; Fulfillment</p>
                  <p>Order Status: <strong>{selectedOrder.orderStatus}</strong></p>
                  <p>Payment: <strong>{selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})</strong></p>
                  <p>Courier: <strong>{selectedOrder.courier || 'Pending'}</strong></p>
                  <p>Tracking: <strong className="font-mono">{selectedOrder.trackingNumber || 'Not assigned'}</strong></p>
                  {selectedOrder.refundedAmount > 0 && (
                    <p className="text-red-600 font-semibold">Refunded: £{Number(selectedOrder.refundedAmount).toFixed(2)}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wider text-[10px] text-sasta-gold-dark">Ordered Items</p>
                <div className="divide-y divide-sasta-border/60 border border-sasta-border rounded-lg">
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div key={idx} className="p-3 flex items-center gap-3 text-xs">
                      <img
                        src={item.image || '/product-placeholder.svg'}
                        alt={item.title}
                        onError={(e) => { e.currentTarget.src = '/product-placeholder.svg'; }}
                        className="w-12 h-14 object-cover rounded border border-sasta-border bg-neutral-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sasta-heading truncate">{item.title}</p>
                        <p className="text-[11px] text-sasta-muted">
                          {[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`, `Qty: ${item.quantity}`].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                      <div className="font-bold text-sasta-navy">
                        £{(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-sasta-border pt-3 text-xs space-y-1 max-w-xs ml-auto">
                <div className="flex justify-between">
                  <span className="text-sasta-muted">Subtotal:</span>
                  <span>£{Number(selectedOrder.subtotal || 0).toFixed(2)}</span>
                </div>
                {Number(selectedOrder.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({selectedOrder.promoCode || 'PROMO'}):</span>
                    <span>-£{Number(selectedOrder.discountAmount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sasta-muted">Shipping:</span>
                  <span>{Number(selectedOrder.shippingCost || 0) > 0 ? `£${Number(selectedOrder.shippingCost).toFixed(2)}` : 'Free'}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-sasta-navy border-t border-sasta-border pt-1.5">
                  <span>Total:</span>
                  <span>£{Number(selectedOrder.total || 0).toFixed(2)}</span>
                </div>
              </div>

              <div className="border-t border-sasta-border pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-sasta-muted">
                  Every status update automatically sends an email notification to <strong>{selectedOrder.customer?.email}</strong>.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedOrder.orderStatus === 'Awaiting Payment' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(selectedOrder.orderId, 'Processing')}
                      className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3.5 py-2 rounded"
                    >
                      Mark Processing
                    </button>
                  )}
                  {selectedOrder.orderStatus === 'Processing' && (
                    <button
                      type="button"
                      onClick={() => setDispatchModal({
                        orderId: selectedOrder.orderId,
                        courier: selectedOrder.courier || 'Royal Mail Tracked 48',
                        trackingNumber: selectedOrder.trackingNumber || ''
                      })}
                      className="bg-sasta-navy hover:bg-sasta-navy-light text-white text-xs font-bold px-3.5 py-2 rounded"
                    >
                      Dispatch Order
                    </button>
                  )}
                  {(selectedOrder.orderStatus === 'Dispatched' || selectedOrder.orderStatus === 'Shipped') && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(selectedOrder.orderId, 'Delivered')}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded"
                    >
                      Mark Delivered
                    </button>
                  )}
                  {['Awaiting Payment', 'Processing', 'Dispatched', 'Shipped'].includes(selectedOrder.orderStatus) && (
                    <HoldToConfirmButton
                      onConfirm={() => handleCancelOrder(selectedOrder.orderId)}
                      holdingLabel="Cancelling..."
                      confirmedLabel="Cancelled"
                      title="Hold to Cancel Order"
                      fillClassName="bg-rose-500/25"
                      className="border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold px-3.5 py-2 rounded"
                    >
                      Hold to Cancel Order
                    </HoldToConfirmButton>
                  )}
                  <HoldToConfirmButton
                    onConfirm={() => handleDeleteOrder(selectedOrder.orderId)}
                    holdingLabel="Deleting..."
                    confirmedLabel="Deleted"
                    title="Hold to Delete Order"
                    fillClassName="bg-red-500/25"
                    className="inline-flex items-center gap-1 border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3.5 py-2 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hold to Delete Order</span>
                  </HoldToConfirmButton>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DISPATCH ORDER MODAL (REAL COURIER & TRACKING) */}
        {dispatchModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
            <form onSubmit={handleDispatchSubmit} className="bg-white rounded-xl border border-sasta-border max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-sasta-border pb-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-sasta-gold-dark" />
                  <h3 className="font-serif text-lg font-bold text-sasta-heading">
                    Dispatch {dispatchModal.orderId}
                  </h3>
                </div>
                <button type="button" onClick={() => setDispatchModal(null)} className="text-sasta-muted hover:text-sasta-heading">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Courier Service *</label>
                  <select
                    value={dispatchModal.courier}
                    onChange={(e) => setDispatchModal((prev) => ({ ...prev, courier: e.target.value }))}
                    className="w-full border border-sasta-border rounded p-2 bg-white"
                  >
                    {COURIER_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tracking Number *</label>
                  <input
                    type="text"
                    required
                    value={dispatchModal.trackingNumber}
                    onChange={(e) => setDispatchModal((prev) => ({ ...prev, trackingNumber: e.target.value }))}
                    placeholder="Enter courier tracking number"
                    className="w-full border border-sasta-border rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-sasta-border">
                <button
                  type="button"
                  onClick={() => setDispatchModal(null)}
                  className="px-4 py-2 border border-sasta-border rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sasta-navy hover:bg-sasta-navy-light text-white font-bold text-xs rounded"
                >
                  Confirm Dispatch
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ADD PRODUCT MODAL */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
            <div className="bg-white rounded-xl border border-sasta-border max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center pb-3 border-b border-sasta-border">
                <h3 className="font-serif font-bold text-lg text-sasta-heading">
                  Add New Ethnic Garment
                </h3>
                <button onClick={() => setShowAddModal(false)} className="text-sasta-muted hover:text-sasta-heading font-bold text-lg">
                  &times;
                </button>
              </div>

              <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={newProduct.title}
                    onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
                    placeholder="e.g. SB56 Crimson Red Embroidered Suit"
                    className="w-full border border-sasta-border rounded p-2 focus:border-sasta-gold outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Selling Price (£) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                      placeholder="9.99"
                      className="w-full border border-sasta-border rounded p-2 focus:border-sasta-gold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Compare Regular Price (£)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newProduct.compareAtPrice}
                      onChange={(e) => setNewProduct({ ...newProduct, compareAtPrice: e.target.value })}
                      placeholder="19.99"
                      className="w-full border border-sasta-border rounded p-2 focus:border-sasta-gold outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Stock quantity *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                    className="w-full border border-sasta-border rounded p-2 focus:border-sasta-gold outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Category</label>
                    <select
                      value={newProduct.category}
                      onChange={(e) => {
                        const category = e.target.value;
                        setNewProduct({ ...newProduct, category, subcategory: PRODUCT_SUBCATEGORIES[category]?.[0] || '' });
                      }}
                      className="w-full border border-sasta-border rounded p-2"
                    >
                      <option>Ladies Collection</option>
                      <option>Kids Collection</option>
                      <option>Unstitched Suits</option>
                      <option>Scarves</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Subcategory</label>
                    <select
                      value={newProduct.subcategory}
                      onChange={(e) => setNewProduct({ ...newProduct, subcategory: e.target.value })}
                      className="w-full border border-sasta-border rounded p-2"
                    >
                      {(PRODUCT_SUBCATEGORIES[newProduct.category] || []).map((subcategory) => <option key={subcategory}>{subcategory}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Product Image *</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newProduct.images}
                      onChange={(e) => setNewProduct({ ...newProduct, images: e.target.value })}
                      placeholder="Paste image URL or upload photo"
                      className="flex-1 min-w-[180px] border border-sasta-border rounded p-2 font-mono text-[11px]"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-sasta-yellow-cream hover:bg-sasta-yellow-light border border-sasta-border px-3 py-2 text-xs font-semibold text-sasta-heading">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingProductImage ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="hidden"
                        disabled={uploadingProductImage}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingProductImage(true);
                          try {
                            const imageFile = await prepareProductImage(file);
                            const dataBase64 = await new Promise((resolve, reject) => {
                              const reader = new FileReader();
                              reader.onload = () => resolve(String(reader.result || ''));
                              reader.onerror = reject;
                              reader.readAsDataURL(imageFile);
                            });
                            const res = await api.uploadAdminImage({
                              filename: imageFile === file ? file.name : `${file.name.replace(/\.[^.]+$/, '')}.webp`,
                              mimeType: imageFile === file ? (file.type === 'image/jpg' ? 'image/jpeg' : (file.type || 'image/jpeg')) : 'image/webp',
                              dataBase64
                            });
                            setNewProduct((prev) => ({ ...prev, images: res.url }));
                            showToast('Photo uploaded successfully!');
                          } catch (err) {
                            showToast(err.message || 'Could not upload photo.');
                          } finally {
                            setUploadingProductImage(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                  {newProduct.images && newProduct.images !== '/product-placeholder.svg' && (
                    <div className="mt-2 flex items-center gap-2">
                      <img
                        src={newProduct.images}
                        alt="Uploaded product preview"
                        onError={(e) => { e.currentTarget.src = '/product-placeholder.svg'; }}
                        className="h-16 w-14 rounded border border-sasta-border object-cover bg-neutral-100"
                      />
                      <span className="text-[11px] text-emerald-700 font-semibold">Photo ready</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1">Sizes (comma-separated)</label>
                  <input
                    type="text"
                    value={newProduct.sizes}
                    onChange={(e) => setNewProduct({ ...newProduct, sizes: e.target.value })}
                    className="w-full border border-sasta-border rounded p-2"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-sasta-border">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-sasta-border rounded hover:bg-neutral-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="px-5 py-2 bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading font-bold rounded shadow-xs disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="inline-flex items-center gap-2">{savingProduct && <InlineSpinner className="h-4 w-4" />}{savingProduct ? 'Adding...' : 'Save Product'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

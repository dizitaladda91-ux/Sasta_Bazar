import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Edit3,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User
} from 'lucide-react';
import { api } from '../../services/api';
import PhoneInput from '../common/PhoneInput';

const NAV_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'My orders', icon: Package },
  { id: 'addresses', label: 'Saved addresses', icon: MapPin },
  { id: 'profile', label: 'Profile details', icon: User },
  { id: 'security', label: 'Login & security', icon: Shield }
];

const ORDER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'on_the_way', label: 'On the way' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' }
];

const PROGRESS_STEPS = ['Ordered', 'Packed', 'Dispatched', 'Delivered'];

function getOrderStepIndex(orderStatus) {
  if (orderStatus === 'Delivered') return 3;
  if (orderStatus === 'Dispatched' || orderStatus === 'Shipped') return 2;
  if (orderStatus === 'Processing') return 1;
  return 0;
}

function getStatusBadgeClass(status) {
  if (status === 'Delivered') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'Dispatched' || status === 'Shipped') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (status === 'Cancelled') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

function OrderProgressBar({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
        This order has been cancelled.
      </div>
    );
  }
  const activeStep = getOrderStepIndex(status);
  return (
    <div className="mt-4 pt-3 border-t border-[#EDE3B8]/60">
      <div className="grid grid-cols-4 gap-2">
        {PROGRESS_STEPS.map((step, idx) => {
          const completed = idx <= activeStep;
          return (
            <div key={step} className="flex flex-col items-center text-center">
              <div className="flex items-center w-full mb-1.5">
                <div className={`h-1 flex-1 rounded-l ${idx === 0 ? 'bg-transparent' : idx <= activeStep ? 'bg-[#c9981a]' : 'bg-neutral-200'}`} />
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                    completed ? 'bg-[#1b2340] text-white' : 'bg-neutral-200 text-neutral-500'
                  }`}
                >
                  {completed ? <Check className="w-3 h-3" /> : idx + 1}
                </div>
                <div className={`h-1 flex-1 rounded-r ${idx === PROGRESS_STEPS.length - 1 ? 'bg-transparent' : idx < activeStep ? 'bg-[#c9981a]' : 'bg-neutral-200'}`} />
              </div>
              <span className={`text-[11px] font-medium ${completed ? 'text-[#1b2340]' : 'text-neutral-400'}`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderCard({ order }) {
  return (
    <article className="rounded-xl border border-[#EDE3B8] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EDE3B8]/70 text-xs">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
          <div>
            <span className="text-neutral-500 block">Order placed</span>
            <span className="font-semibold text-[#1b2340]">
              {order.createdAt
                ? new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                : '-'}
            </span>
          </div>
          <div>
            <span className="text-neutral-500 block">Total</span>
            <span className="font-bold text-[#1b2340]">£{Number(order.total || 0).toFixed(2)}</span>
          </div>
          <div>
            <span className="text-neutral-500 block">Ship to</span>
            <span className="font-semibold text-[#1b2340]">
              {order.customer?.name || 'Customer'}{order.customer?.city ? `, ${order.customer.city}` : ''}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-1">
          <span className="text-neutral-500">
            Order <span className="font-mono font-semibold text-[#1b2340]">{order.orderId}</span>
          </span>
          <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${getStatusBadgeClass(order.orderStatus)}`}>
            {order.orderStatus}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="space-y-2.5">
        {(order.items || []).map((item, idx) => (
          <div key={idx} className="flex items-center gap-3 text-xs">
            <img
              src={item.image || '/product-placeholder.svg'}
              alt={item.title}
              onError={(e) => { e.currentTarget.src = '/product-placeholder.svg'; }}
              className="w-12 h-14 object-cover rounded-lg border border-[#EDE3B8] bg-neutral-100 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[#1b2340] truncate">{item.title}</p>
              <p className="text-neutral-500">
                {[item.size && `Size: ${item.size}`, item.color && `Shade: ${item.color}`, `Qty: ${item.quantity}`]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>
            <span className="font-bold text-[#1b2340]">£{Number(item.price || 0).toFixed(2)}</span>
          </div>
        ))}
      </div>

      {/* Tracking + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#EDE3B8]/60 text-xs">
        <div className="text-neutral-600">
          <span className="font-medium text-[#1b2340]">{order.courier || 'Royal Mail Tracked 48'}</span>
          {order.trackingNumber ? (
            <span className="ml-2 font-mono text-[#1b2340] bg-[#FFFDF5] border border-[#EDE3B8] px-2 py-0.5 rounded">
              {order.trackingNumber}
            </span>
          ) : (
            <span className="ml-2 text-neutral-400">Tracking assigned on dispatch</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/track-order?id=${encodeURIComponent(order.orderId)}&email=${encodeURIComponent(order.customer?.email || '')}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b2340] hover:bg-[#263159] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Track parcel</span>
          </Link>
          <a
            href={`/api/orders/${encodeURIComponent(order.orderId)}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EDE3B8] bg-[#FFFDF5] hover:bg-[#FFF8DC] px-3.5 py-2 text-xs font-semibold text-[#1b2340] transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#c9981a]" />
            <span>View invoice</span>
          </a>
        </div>
      </div>

      <OrderProgressBar status={order.orderStatus} />
    </article>
  );
}

const EMPTY_ADDRESS_FORM = {
  id: null,
  label: 'Home',
  recipientName: '',
  phone: '',
  street: '',
  city: 'London',
  region: '',
  postalCode: '',
  country: 'United Kingdom',
  isDefault: false
};

export default function AccountPortal({ user, logout, updateProfile, refreshUser }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderFilter, setOrderFilter] = useState('all');

  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressForm, setAddressForm] = useState(null);
  const [addressStatus, setAddressStatus] = useState({ type: '', message: '' });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || ''
  });
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
  const [verifyMsg, setVerifyMsg] = useState('');

  const [twoFaSetup, setTwoFaSetup] = useState(null);
  const [twoFaVerifyCode, setTwoFaVerifyCode] = useState('');
  const [twoFaBackupCodes, setTwoFaBackupCodes] = useState([]);
  const [twoFaDisablePassword, setTwoFaDisablePassword] = useState('');
  const [twoFaMessage, setTwoFaMessage] = useState('');

  const [activeDevicesCount, setActiveDevicesCount] = useState(1);
  const [deviceMsg, setDeviceMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || ''
    });
  }, [user]);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await api.getUserOrders();
      setOrders(res.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const loadAddresses = useCallback(async () => {
    setLoadingAddresses(true);
    try {
      const res = await api.getAddresses();
      setAddresses(res.addresses || []);
    } catch {
      setAddresses([]);
    } finally {
      setLoadingAddresses(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      const res = await api.getSessions();
      if (typeof res.activeSessions === 'number') setActiveDevicesCount(res.activeSessions);
    } catch {
      // Keep default 1
    }
  }, []);

  useEffect(() => {
    loadOrders();
    loadAddresses();
    loadSessions();
  }, [loadOrders, loadAddresses, loadSessions]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    if (orderFilter === 'on_the_way') {
      return orders.filter((o) => ['Awaiting Payment', 'Processing', 'Dispatched', 'Shipped'].includes(o.orderStatus));
    }
    if (orderFilter === 'delivered') return orders.filter((o) => o.orderStatus === 'Delivered');
    if (orderFilter === 'cancelled') return orders.filter((o) => o.orderStatus === 'Cancelled');
    return orders;
  }, [orders, orderFilter]);

  const firstName = (user?.name || 'Customer').split(' ')[0];

  const handleCopyPromo = async () => {
    try {
      await navigator.clipboard.writeText('WELCOME10');
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileStatus({ type: '', message: '' });
    try {
      const res = await updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim()
      });
      if (res.success) {
        setProfileStatus({ type: 'success', message: 'Profile details updated successfully.' });
      } else {
        setProfileStatus({ type: 'error', message: res.message || 'Could not update profile.' });
      }
    } catch (err) {
      setProfileStatus({ type: 'error', message: err.message || 'Could not update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addressForm) return;
    setAddressStatus({ type: '', message: '' });
    const payload = {
      label: addressForm.label.trim() || 'Home',
      recipientName: addressForm.recipientName.trim(),
      phone: addressForm.phone.trim(),
      street: addressForm.street.trim(),
      city: addressForm.city.trim(),
      region: addressForm.region.trim(),
      postalCode: addressForm.postalCode.trim(),
      country: addressForm.country.trim() || 'United Kingdom',
      isDefault: Boolean(addressForm.isDefault)
    };
    try {
      if (addressForm.id) {
        await api.updateAddress(addressForm.id, payload);
        setAddressStatus({ type: 'success', message: 'Address updated successfully.' });
      } else {
        await api.createAddress(payload);
        setAddressStatus({ type: 'success', message: 'New address saved.' });
      }
      setAddressForm(null);
      await loadAddresses();
    } catch (err) {
      setAddressStatus({ type: 'error', message: err.message || 'Could not save address.' });
    }
  };

  return (
    <div className="bg-[#FFFDF5] min-h-screen py-6 sm:py-10 font-sans text-[#1b2340]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Greeting Header (no raw email/internal IDs exposed) */}
        <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-7 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#1b2340] text-white flex items-center justify-center font-bold text-lg shrink-0">
              {firstName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1b2340]">
                Welcome back, {firstName}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                Manage your orders, delivery addresses, profile details, and account security.
              </p>
            </div>
          </div>

          <Link
            to="/shop"
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg bg-[#c9981a] hover:bg-[#b58714] px-4 py-2.5 text-xs font-bold text-white transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue shopping</span>
          </Link>
        </div>

        {/* Main Sidebar + Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar (Horizontal scroll on mobile) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24">
            <nav
              aria-label="Account sections"
              role="tablist"
              className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 rounded-2xl border border-[#EDE3B8] bg-white p-2.5 shadow-2xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9981a] ${
                      selected
                        ? 'bg-[#1b2340] text-white shadow-2xs'
                        : 'text-[#1b2340]/80 hover:bg-[#FFF8DC]/70 hover:text-[#1b2340]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-[#c9981a]' : 'text-neutral-500'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors text-left lg:mt-2 lg:border-t lg:border-[#EDE3B8]/70 lg:pt-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign out</span>
              </button>
            </nav>
          </aside>

          {/* Right Content Panel */}
          <main className="lg:col-span-9 space-y-6">
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-[#EDE3B8] bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between text-neutral-500 mb-2">
                      <span className="text-xs font-semibold">Total orders</span>
                      <Package className="w-4 h-4 text-[#c9981a]" />
                    </div>
                    <p className="text-2xl font-bold text-[#1b2340]">{orders.length}</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="mt-2 text-xs font-semibold text-[#c9981a] hover:underline"
                    >
                      View all orders &rarr;
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#EDE3B8] bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between text-neutral-500 mb-2">
                      <span className="text-xs font-semibold">Welcome promo code</span>
                      <Sparkles className="w-4 h-4 text-[#c9981a]" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[#1b2340] bg-[#FFF8DC] border border-[#EDE3B8] px-2.5 py-0.5 rounded">
                        WELCOME10
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPromo}
                        className="inline-flex items-center gap-1 rounded-md border border-[#EDE3B8] px-2 py-1 text-[11px] font-semibold text-[#1b2340] hover:bg-[#FFFDF5]"
                      >
                        {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-neutral-500">10% off your first order at checkout</p>
                  </div>

                  <div className="rounded-xl border border-[#EDE3B8] bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between text-neutral-500 mb-2">
                      <span className="text-xs font-semibold">Store origin</span>
                      <MapPin className="w-4 h-4 text-[#c9981a]" />
                    </div>
                    <p className="text-base font-bold text-[#1b2340]">London, United Kingdom</p>
                    <p className="mt-2 text-xs text-neutral-500">Tracked Royal Mail delivery in GBP (£)</p>
                  </div>
                </div>

                {/* Recent Orders */}
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EDE3B8]/70 pb-3">
                    <h2 className="text-base sm:text-lg font-bold text-[#1b2340]">Recent orders</h2>
                    {orders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-semibold text-[#c9981a] hover:underline"
                      >
                        See all ({orders.length})
                      </button>
                    )}
                  </div>

                  {loadingOrders ? (
                    <p className="py-8 text-center text-xs text-neutral-500">Loading your orders...</p>
                  ) : orders.length > 0 ? (
                    <div className="space-y-4">
                      {orders.slice(0, 3).map((order) => (
                        <OrderCard key={order.orderId} order={order} />
                      ))}
                    </div>
                  ) : (
                    <div className="py-10 text-center space-y-3">
                      <ShoppingBag className="w-10 h-10 text-[#c9981a]/70 mx-auto" />
                      <p className="text-base font-bold text-[#1b2340]">No orders yet</p>
                      <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                        Explore our latest suits, lehengas, kids ethnic wear, and double-stitched hijabs.
                      </p>
                      <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1b2340] hover:bg-[#263159] px-5 py-2.5 text-xs font-bold text-white transition-colors"
                      >
                        Start shopping
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: MY ORDERS */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#1b2340]">My orders</h2>
                  <div className="flex flex-wrap gap-2">
                    {ORDER_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOrderFilter(f.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors border ${
                          orderFilter === f.id
                            ? 'bg-[#1b2340] text-white border-[#1b2340]'
                            : 'bg-[#FFFDF5] text-[#1b2340] border-[#EDE3B8] hover:bg-[#FFF8DC]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loadingOrders ? (
                  <div className="rounded-2xl border border-[#EDE3B8] bg-white p-10 text-center text-xs text-neutral-500">
                    Loading your orders...
                  </div>
                ) : filteredOrders.length > 0 ? (
                  <div className="space-y-4">
                    {filteredOrders.map((order) => (
                      <OrderCard key={order.orderId} order={order} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#EDE3B8] bg-white p-10 text-center space-y-3">
                    <Package className="w-10 h-10 text-[#c9981a]/70 mx-auto" />
                    <p className="text-base font-bold text-[#1b2340]">
                      {orders.length === 0 ? 'No orders yet' : 'No orders match this filter'}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {orders.length === 0
                        ? 'Your order history and Royal Mail tracking will appear here after your first purchase.'
                        : 'Try selecting All to view your other orders.'}
                    </p>
                    {orders.length === 0 ? (
                      <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#c9981a] hover:bg-[#b58714] px-5 py-2.5 text-xs font-bold text-white transition-colors"
                      >
                        Start shopping
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOrderFilter('all')}
                        className="inline-flex items-center rounded-lg border border-[#EDE3B8] px-4 py-2 text-xs font-semibold text-[#1b2340]"
                      >
                        Show all orders
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: SAVED ADDRESSES */}
            {activeTab === 'addresses' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#1b2340]">Saved addresses</h2>
                    <p className="text-xs text-neutral-500">Add or edit delivery addresses for faster checkout.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddressStatus({ type: '', message: '' });
                      setAddressForm({ ...EMPTY_ADDRESS_FORM, recipientName: user?.name || '', phone: user?.phone || '' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b2340] hover:bg-[#263159] px-4 py-2 text-xs font-bold text-white"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add new address</span>
                  </button>
                </div>

                {addressStatus.message && (
                  <div
                    className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                      addressStatus.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {addressStatus.message}
                  </div>
                )}

                {addressForm && (
                  <form onSubmit={handleSaveAddress} className="rounded-2xl border border-[#c9981a]/50 bg-white p-5 sm:p-6 shadow-xs space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b border-[#EDE3B8] pb-3">
                      <h3 className="text-base font-bold text-[#1b2340]">
                        {addressForm.id ? 'Edit address' : 'Add a new address'}
                      </h3>
                      <button type="button" onClick={() => setAddressForm(null)} className="text-neutral-500 hover:text-[#1b2340]">
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Address label</label>
                        <select
                          value={addressForm.label}
                          onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))}
                          className="w-full rounded-lg border border-[#EDE3B8] bg-white px-3 py-2"
                        >
                          <option value="Home">Home</option>
                          <option value="Work">Work</option>
                          <option value="Family">Family</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Recipient full name *</label>
                        <input
                          type="text"
                          required
                          value={addressForm.recipientName}
                          onChange={(e) => setAddressForm((p) => ({ ...p, recipientName: e.target.value }))}
                          className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">UK Phone number</label>
                        <PhoneInput
                          value={addressForm.phone}
                          onChange={(phone) => setAddressForm((p) => ({ ...p, phone }))}
                          placeholder="e.g. 7700 900123"
                          inputClassName="py-2 text-xs"
                          selectClassName="py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Country *</label>
                        <select
                          required
                          value="United Kingdom"
                          onChange={() => setAddressForm((p) => ({ ...p, country: 'United Kingdom' }))}
                          className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2 bg-white"
                        >
                          <option value="United Kingdom">United Kingdom (UK Delivery Only)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Street address *</label>
                      <input
                        type="text"
                        required
                        value={addressForm.street}
                        onChange={(e) => setAddressForm((p) => ({ ...p, street: e.target.value }))}
                        placeholder="House / flat number, street name"
                        className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">City / Town *</label>
                        <input
                          type="text"
                          required
                          value={addressForm.city}
                          onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))}
                          placeholder="e.g. London, Birmingham"
                          className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">County</label>
                        <input
                          type="text"
                          value={addressForm.region}
                          onChange={(e) => setAddressForm((p) => ({ ...p, region: e.target.value }))}
                          placeholder="e.g. Greater London"
                          className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">UK Postcode *</label>
                        <input
                          type="text"
                          required
                          value={addressForm.postalCode}
                          onChange={(e) => setAddressForm((p) => ({ ...p, postalCode: e.target.value }))}
                          placeholder="e.g. E1 6AN"
                          className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2 uppercase"
                        />
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) => setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))}
                      />
                      <span>Set as default delivery address</span>
                    </label>

                    <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE3B8]">
                      <button type="button" onClick={() => setAddressForm(null)} className="rounded-lg border border-[#EDE3B8] px-4 py-2 font-semibold">
                        Cancel
                      </button>
                      <button type="submit" className="rounded-lg bg-[#c9981a] hover:bg-[#b58714] px-5 py-2 font-bold text-white">
                        Save address
                      </button>
                    </div>
                  </form>
                )}

                {loadingAddresses ? (
                  <div className="rounded-2xl border border-[#EDE3B8] bg-white p-8 text-center text-xs text-neutral-500">
                    Loading saved addresses...
                  </div>
                ) : addresses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="rounded-2xl border border-[#EDE3B8] bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4 text-xs">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-sm text-[#1b2340]">
                              <Home className="w-4 h-4 text-[#c9981a]" />
                              {addr.label || 'Home'}
                            </span>
                            {addr.isDefault && (
                              <span className="rounded-full bg-[#FFF8DC] border border-[#c9981a]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#1b2340]">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-[#1b2340]">{addr.recipientName || user?.name}</p>
                          <p className="text-neutral-600">{addr.street || 'No street added yet'}</p>
                          <p className="text-neutral-600">
                            {[addr.city, addr.region, addr.postalCode].filter(Boolean).join(', ')}
                          </p>
                          <p className="text-neutral-600">{addr.country}</p>
                          {addr.phone && <p className="text-neutral-500 pt-1">Phone: {addr.phone}</p>}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#EDE3B8]/70">
                          <button
                            type="button"
                            onClick={() => setAddressForm({ ...addr })}
                            className="inline-flex items-center gap-1 font-semibold text-[#1b2340] hover:text-[#c9981a]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={async () => {
                                await api.setDefaultAddress(addr.id);
                                await loadAddresses();
                                setAddressStatus({ type: 'success', message: 'Default address updated.' });
                              }}
                              className="font-semibold text-[#c9981a] hover:underline"
                            >
                              Set as default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm('Remove this address?')) return;
                              await api.deleteAddress(addr.id);
                              await loadAddresses();
                              setAddressStatus({ type: 'success', message: 'Address removed.' });
                            }}
                            className="ml-auto inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#EDE3B8] bg-white p-10 text-center space-y-3">
                    <MapPin className="w-10 h-10 text-[#c9981a]/70 mx-auto" />
                    <p className="text-base font-bold text-[#1b2340]">No saved addresses yet</p>
                    <p className="text-xs text-neutral-500">Add a delivery address for faster checkout.</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: PROFILE DETAILS */}
            {activeTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-6 shadow-2xs space-y-4 max-w-2xl">
                <div className="border-b border-[#EDE3B8]/70 pb-3">
                  <h2 className="text-lg font-bold text-[#1b2340]">Profile details</h2>
                  <p className="text-xs text-neutral-500">Update your personal information used for orders and delivery updates.</p>
                </div>

                {profileStatus.message && (
                  <p
                    className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                      profileStatus.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {profileStatus.message}
                  </p>
                )}

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">Full name *</label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Email address *</label>
                    <input
                      type="email"
                      required
                      value={profileForm.email}
                      onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Phone number</label>
                    <PhoneInput
                      value={profileForm.phone}
                      onChange={(phone) => setProfileForm((p) => ({ ...p, phone }))}
                      inputClassName="py-2.5 text-sm"
                      selectClassName="py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-lg bg-[#1b2340] hover:bg-[#263159] px-6 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save changes'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 5: LOGIN & SECURITY */}
            {activeTab === 'security' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Change Password */}
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                  <h2 className="text-base font-bold text-[#1b2340]">Change password</h2>
                  {passwordStatus.message && (
                    <p
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        passwordStatus.type === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {passwordStatus.message}
                    </p>
                  )}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setPasswordStatus({ type: '', message: '' });
                      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                        setPasswordStatus({ type: 'error', message: 'New passwords do not match.' });
                        return;
                      }
                      try {
                        const res = await api.changePassword({
                          currentPassword: passwordForm.currentPassword,
                          newPassword: passwordForm.newPassword
                        });
                        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                        setPasswordStatus({ type: 'success', message: res.message || 'Password updated.' });
                      } catch (err) {
                        setPasswordStatus({ type: 'error', message: err.message });
                      }
                    }}
                    className="space-y-3 text-xs"
                  >
                    <input
                      type="password"
                      required
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      placeholder="Current password"
                      className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2.5"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                      placeholder="New password (minimum 8 characters)"
                      className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2.5"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      placeholder="Confirm new password"
                      className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2.5"
                    />
                    <button type="submit" className="w-full rounded-lg bg-[#1b2340] hover:bg-[#263159] py-2.5 text-xs font-bold text-white">
                      Update password
                    </button>
                  </form>
                </div>

                {/* Two-Factor Authentication */}
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-6 shadow-2xs space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#1b2340]">Two-factor authentication</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${user.twoFactorEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>
                      {user.twoFactorEnabled ? 'Enabled' : 'Off'}
                    </span>
                  </div>

                  {twoFaMessage && <p className="rounded-lg bg-[#FFF8DC] border border-[#EDE3B8] px-3 py-2 text-[#1b2340]">{twoFaMessage}</p>}

                  {twoFaBackupCodes.length > 0 && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-1.5">
                      <p className="font-bold text-amber-900">Save your backup codes</p>
                      <div className="grid grid-cols-2 gap-1 font-mono text-[11px]">
                        {twoFaBackupCodes.map((code) => (
                          <span key={code} className="bg-white px-2 py-0.5 rounded border border-amber-200">{code}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {user.twoFactorEnabled ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setTwoFaMessage('');
                        try {
                          await api.disable2fa({ password: twoFaDisablePassword });
                          setTwoFaDisablePassword('');
                          setTwoFaBackupCodes([]);
                          await refreshUser();
                          setTwoFaMessage('Two-factor authentication disabled.');
                        } catch (err) {
                          setTwoFaMessage(err.message);
                        }
                      }}
                      className="space-y-2.5"
                    >
                      <p className="text-neutral-600">Your account is protected with an Authenticator app.</p>
                      <input
                        type="password"
                        required
                        value={twoFaDisablePassword}
                        onChange={(e) => setTwoFaDisablePassword(e.target.value)}
                        placeholder="Enter password to turn off 2FA"
                        className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2"
                      />
                      <button type="submit" className="w-full rounded-lg border border-rose-200 bg-rose-50 py-2 font-bold text-rose-700 hover:bg-rose-100">
                        Turn off 2FA
                      </button>
                    </form>
                  ) : twoFaSetup ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setTwoFaMessage('');
                        try {
                          const res = await api.enable2fa({ secret: twoFaSetup.secret, code: twoFaVerifyCode });
                          setTwoFaBackupCodes(res.backupCodes || []);
                          setTwoFaSetup(null);
                          setTwoFaVerifyCode('');
                          await refreshUser();
                          setTwoFaMessage('Two-factor authentication enabled.');
                        } catch (err) {
                          setTwoFaMessage(err.message);
                        }
                      }}
                      className="space-y-2.5"
                    >
                      <p className="text-neutral-600">Add this setup key in Google Authenticator or Authy:</p>
                      <div className="rounded-lg bg-[#FFFDF5] border border-[#EDE3B8] p-2.5 font-mono text-[11px] break-all select-all">
                        {twoFaSetup.secret}
                      </div>
                      <a href={twoFaSetup.otpauthUri} className="inline-block font-semibold text-[#c9981a] hover:underline">
                        Open in Authenticator app &rarr;
                      </a>
                      <input
                        type="text"
                        required
                        value={twoFaVerifyCode}
                        onChange={(e) => setTwoFaVerifyCode(e.target.value)}
                        placeholder="Enter 6-digit code"
                        className="w-full rounded-lg border border-[#EDE3B8] px-3 py-2 tracking-widest"
                      />
                      <div className="flex gap-2">
                        <button type="submit" className="flex-1 rounded-lg bg-[#1b2340] py-2 font-bold text-white">
                          Verify &amp; enable
                        </button>
                        <button type="button" onClick={() => setTwoFaSetup(null)} className="rounded-lg border border-[#EDE3B8] px-3 py-2">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-neutral-600">Add an extra layer of security using Google Authenticator or Authy.</p>
                      <button
                        type="button"
                        onClick={async () => {
                          setTwoFaMessage('');
                          try {
                            setTwoFaSetup(await api.setup2fa());
                          } catch (err) {
                            setTwoFaMessage(err.message);
                          }
                        }}
                        className="w-full rounded-lg bg-[#c9981a] hover:bg-[#b58714] py-2.5 font-bold text-white"
                      >
                        Enable 2FA
                      </button>
                    </div>
                  )}
                </div>

                {/* Email Verification */}
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-6 shadow-2xs space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#1b2340]">Email verification</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${user.emailVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                      {user.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <p className="text-neutral-600">
                    {user.emailVerified
                      ? 'Your email address is verified for order updates and account recovery.'
                      : 'Verify your email address to receive order updates and secure password resets.'}
                  </p>
                  {!user.emailVerified && (
                    <button
                      type="button"
                      onClick={async () => {
                        setVerifyMsg('');
                        try {
                          const res = await api.resendVerification();
                          setVerifyMsg(res.message || 'Verification email sent.');
                        } catch (err) {
                          setVerifyMsg(err.message);
                        }
                      }}
                      className="rounded-lg border border-[#EDE3B8] bg-[#FFFDF5] hover:bg-[#FFF8DC] px-4 py-2 font-semibold text-[#1b2340]"
                    >
                      Resend verification email
                    </button>
                  )}
                  {verifyMsg && <p className="text-[#1b2340] font-medium">{verifyMsg}</p>}
                </div>

                {/* Signed-in Devices */}
                <div className="rounded-2xl border border-[#EDE3B8] bg-white p-5 sm:p-6 shadow-2xs space-y-3 text-xs">
                  <h2 className="text-base font-bold text-[#1b2340]">Signed-in devices</h2>
                  <p className="text-neutral-600">
                    Active sessions on your account: <strong className="text-[#1b2340]">{activeDevicesCount}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm('Sign out from all devices? You will need to sign in again.')) return;
                      try {
                        await api.logoutAllDevices();
                        setDeviceMsg('Signed out from all devices.');
                        await logout();
                      } catch (err) {
                        setDeviceMsg(err.message || 'Could not sign out all devices.');
                      }
                    }}
                    className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2 font-bold text-rose-700"
                  >
                    Sign out of all devices
                  </button>
                  {deviceMsg && <p className="text-neutral-600">{deviceMsg}</p>}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

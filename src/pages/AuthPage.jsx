import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  MapPin,
  Sparkles,
  ShieldCheck,
  Truck,
  Heart,
  Tag,
  ArrowRight,
  LogOut,
  Package,
  Clock,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import SEO from '../components/common/SEO';
import PhoneInput from '../components/common/PhoneInput';
import AccountPortal from '../components/account/AccountPortal';
import { InlineSpinner } from '../components/common/LoadingStates';

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, login, verify2fa, verifyEmailOtp, refreshUser, register, logout, updateProfile } = useAuth();

  // Mode: 'login' or 'register'
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);

  // Sync mode with URL
  useEffect(() => {
    const qMode = searchParams.get('mode');
    if (qMode === 'register') setMode('register');
    else if (qMode === 'login') setMode('login');
  }, [searchParams]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setSearchParams({ mode: newMode });
    setError('');
    setSuccessMsg('');
  };

  // Form Fields
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    rememberMe: true,
    newsletter: true,
    agreeTerms: true
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const registrationRequestInFlight = useRef(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [twoFactorChallenge, setTwoFactorChallenge] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [emailOtpChallenge, setEmailOtpChallenge] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [twoFaSetup, setTwoFaSetup] = useState(null); // { secret, otpauthUri }
  const [twoFaVerifyCode, setTwoFaVerifyCode] = useState('');
  const [twoFaBackupCodes, setTwoFaBackupCodes] = useState([]);
  const [twoFaDisablePassword, setTwoFaDisablePassword] = useState('');
  const [twoFaMessage, setTwoFaMessage] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState('');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
  const [verifyResendMsg, setVerifyResendMsg] = useState('');

  // Customer Dashboard State (when logged in)
  const [userOrders, setUserOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [addressData, setAddressData] = useState({
    street: '',
    city: 'London',
    postalCode: '',
    country: 'United Kingdom'
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fetch orders if logged in
  useEffect(() => {
    if (isAuthenticated && user?.email) {
      setAddressData(user.address || {
        street: '',
        city: 'London',
        postalCode: '',
        country: 'United Kingdom'
      });
      fetchUserOrders();
    }
  }, [isAuthenticated, user]);

  const fetchUserOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await api.getUserOrders();
      if (res.success && res.orders) {
        setUserOrders(res.orders);
      }
    } catch (e) {
      console.error('Error fetching user orders', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError('');
  };

  // Handle Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (emailOtpChallenge) {
      if (!/^\d{6}$/.test(emailOtpCode.trim())) {
        setError('Enter the 6-digit code sent to your email.');
        return;
      }
      setLoading(true);
      const res = await verifyEmailOtp(emailOtpChallenge, emailOtpCode.trim());
      setLoading(false);
      if (res.success) {
        setEmailOtpChallenge('');
        setEmailOtpCode('');
        setSuccessMsg('Signed in successfully! Welcome back.');
      } else if (res.requires2fa && res.challengeToken) {
        setEmailOtpChallenge('');
        setEmailOtpCode('');
        setTwoFactorChallenge(res.challengeToken);
        setTwoFactorCode('');
        setSuccessMsg(res.message || 'Enter your authenticator code to finish signing in.');
      } else setError(res.message || 'Invalid email code.');
      return;
    }

    if (twoFactorChallenge) {
      if (!twoFactorCode.trim()) {
        setError('Please enter your 6-digit authenticator code or backup code.');
        return;
      }
      setLoading(true);
      const res = await verify2fa(twoFactorChallenge, twoFactorCode.trim());
      setLoading(false);
      if (res.success) {
        setTwoFactorChallenge('');
        setTwoFactorCode('');
        setSuccessMsg('Signed in successfully! Welcome back.');
      } else {
        setError(res.message || 'Invalid 2FA code.');
      }
      return;
    }

    if (!formData.email.trim() || !formData.password) {
      setError('Please provide your email address and password.');
      return;
    }

    setLoading(true);
    const res = await login(formData.email.trim(), formData.password);
    setLoading(false);

    if (res.requires2fa && res.challengeToken) {
      setTwoFactorChallenge(res.challengeToken);
      setTwoFactorCode('');
      setSuccessMsg(res.message || 'Enter your 6-digit authenticator code.');
    } else if (res.requiresEmailOtp && res.challengeId) {
      setEmailOtpChallenge(res.challengeId);
      setEmailOtpCode('');
      setSuccessMsg(res.message || 'A sign-in code has been sent to your email.');
    } else if (res.success) {
      setSuccessMsg('Signed in successfully! Welcome back.');
    } else {
      setError(res.message || 'Invalid credentials. Please verify your email and password.');
    }
  };

  // Handle Registration Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (registrationRequestInFlight.current) return;
    setError('');

    if (!formData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!formData.email.trim() || !formData.email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (!formData.agreeTerms) {
      setError('Please agree to the Terms & Conditions to proceed.');
      return;
    }

    registrationRequestInFlight.current = true;
    setLoading(true);
    let res;
    try {
      res = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        newsletter: formData.newsletter
      });
    } finally {
      registrationRequestInFlight.current = false;
      setLoading(false);
    }

    if (res.success) {
      setSuccessMsg('Account created successfully. Verify your email to activate your account and receive your unique discount code if you joined the mailing list.');
    } else {
      setError(res.message || 'Registration failed. An account may already exist with this email.');
    }
  };

  // Save Address handler
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const res = await updateProfile({ address: addressData });
    if (res.success) {
      setIsEditingAddress(false);
    }
  };

  // ==========================================
  // VIEW: LOGGED IN CUSTOMER DASHBOARD
  // ==========================================
  if (isAuthenticated && user) {
    return (
      <>
        <SEO
          title={`My Account | ${user.name} | SASTA BAZAAR UK`}
          description="Manage your Sasta Bazaar customer account, track recent UK ethnic wear orders, view saved delivery addresses and access VIP promo discounts."
          keywords="sasta bazaar account, customer profile, ethnic clothes orders uk, my orders"
          canonical="/account"
        />
        <AccountPortal
          user={user}
          logout={logout}
          updateProfile={updateProfile}
          refreshUser={refreshUser}
        />
      </>
    );
  }

  // ==========================================
  // VIEW: SPLIT-SCREEN LOGIN & REGISTRATION
  // ==========================================
  return (
    <div className="min-h-screen bg-white">
      <SEO
        title={mode === 'register' ? 'Create Account | Get 10% Off | SASTA BAZAAR UK' : 'Sign In | Customer Account | SASTA BAZAAR UK'}
        description="Sign in or register for Sasta Bazaar - Everyday Luxury. London-based ladies and kids ethnic fashion store."
        keywords="sasta bazaar login, create account, pakistani suits uk sign in, ladies ethnic wear london login, modest fashion registration"
        canonical={mode === 'register' ? '/register' : '/login'}
      />

      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* ========================================================= */}
        {/* LEFT SIDE: BRAND SHOWCASE & LOCATION HERITAGE (LONDON, UK) */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 bg-sasta-yellow-light border-b lg:border-b-0 lg:border-r border-sasta-border p-6 sm:p-10 lg:p-14 flex flex-col justify-between animate-slide-left">
          <div className="space-y-6 sm:space-y-8">
            {/* Brand Logo & Title */}
            <div className="space-y-4">
              <Link to="/" className="inline-block group">
                <img
                  src="/logo.png"
                  alt="SASTA BAZAAR - Everyday Luxury"
                  className="h-20 sm:h-24 md:h-28 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                />
              </Link>

              <div>
                <span className="text-[10px] font-bold tracking-[0.25em] text-sasta-gold-dark uppercase block mb-1">
                  Everyday Luxury &bull; Ethnic Fashion
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-sasta-heading leading-tight">
                  SASTA BAZAAR
                </h2>
                <p className="text-xs sm:text-sm text-sasta-body mt-1">
                  Ladies &amp; Kids South Asian Ethnic Fashion
                </p>
              </div>
            </div>

            {/* UK Origin & Location Badge */}
            <div className="bg-white p-4 rounded-xl border border-sasta-border shadow-2xs space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">🇬🇧</span>
                <div>
                  <h3 className="font-serif text-sm font-bold text-sasta-navy">
                    Proudly Based in London, United Kingdom
                  </h3>
                  <p className="text-[11px] text-sasta-muted">
                    Fast tracked Royal Mail dispatch throughout the UK
                  </p>
                </div>
              </div>
              <p className="text-xs text-sasta-body leading-relaxed pt-1 border-t border-sasta-border/60">
                Operating directly from London, we bring you high-grade Pakistani and Indian ethnic garments without the expensive boutique markups. All transactions are securely processed in <strong>British Pounds (GBP £)</strong>.
              </p>
            </div>

            {/* Exclusive VIP Perks */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-sasta-muted">
                Member Benefits &amp; Privileges
              </h4>

              <div className="space-y-2.5 text-xs text-sasta-heading">
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-sasta-yellow-cream border border-sasta-gold flex items-center justify-center shrink-0 mt-0.5">
                    <Tag className="w-3 h-3 text-sasta-gold-dark" />
                  </div>
                  <div>
                    <span className="font-bold text-sasta-navy">10% Off First Order:</span>
                    <span className="text-sasta-body ml-1">
                      Receive a unique single-use 10% code after verifying your email.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-sasta-yellow-cream border border-sasta-gold flex items-center justify-center shrink-0 mt-0.5">
                    <Truck className="w-3 h-3 text-sasta-gold-dark" />
                  </div>
                  <div>
                    <span className="font-bold text-sasta-navy">Live Royal Mail Tracking:</span>
                    <span className="text-sasta-body ml-1">
                      Monitor delivery progress from our depot straight to your doorstep.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-sasta-yellow-cream border border-sasta-gold flex items-center justify-center shrink-0 mt-0.5">
                    <Heart className="w-3 h-3 text-sasta-gold-dark" />
                  </div>
                  <div>
                    <span className="font-bold text-sasta-navy">Saved Wishlist &amp; Fast Checkout:</span>
                    <span className="text-sasta-body ml-1">
                      Store favorite suits and enjoy seamless 1-click checkout.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Testimonial */}
            <div className="bg-sasta-yellow-cream/60 border border-sasta-border p-4 rounded-xl text-xs space-y-2">
              <div className="flex text-amber-500 gap-0.5 text-xs">
                {'★'.repeat(5)}
              </div>
              <p className="italic text-sasta-heading font-serif text-[12px] leading-relaxed">
                &ldquo;Finding ready-to-wear stitched Pakistani suits in the UK with this kind of fabric quality at £9.99 &ndash; £25 is impossible elsewhere. Dispatched from London and arrived in 48 hours!&rdquo;
              </p>
              <div className="flex items-center justify-between text-[11px] text-sasta-muted pt-1">
                <span className="font-bold text-sasta-navy">&mdash; Ayesha K.</span>
                <span className="text-emerald-700 font-semibold">Verified UK Buyer &bull; Birmingham</span>
              </div>
            </div>
          </div>

          {/* Bottom Trust Guarantee */}
          <div className="pt-6 border-t border-sasta-border/80 text-[11px] text-sasta-muted flex items-center justify-between gap-4">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-sasta-gold-dark" />
              <span>100% Genuine Fabrics</span>
            </span>
            <span>&bull;</span>
            <span>Free UK Delivery on all orders</span>
            <span>&bull;</span>
            <span>14-Day Returns</span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT SIDE: INTERACTIVE LOGIN & REGISTRATION FORMS */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-16 flex flex-col justify-center max-w-xl mx-auto w-full animate-slide-right">
          {/* Form Switcher Tabs */}
          <div className="flex border-b border-sasta-border mb-8">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`pb-3.5 text-sm sm:text-base font-bold uppercase tracking-wider flex-1 text-center transition-all border-b-2 ${
                mode === 'login'
                  ? 'border-sasta-navy text-sasta-navy'
                  : 'border-transparent text-sasta-muted hover:text-sasta-heading'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`pb-3.5 text-sm sm:text-base font-bold uppercase tracking-wider flex-1 text-center transition-all border-b-2 ${
                mode === 'register'
                  ? 'border-sasta-navy text-sasta-navy'
                  : 'border-transparent text-sasta-muted hover:text-sasta-heading'
              }`}
            >
              Create Account
              <span className="ml-1.5 hidden sm:inline-block bg-sasta-gold text-sasta-heading text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                10% OFF
              </span>
            </button>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Alert */}
          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg space-y-2 animate-fade-in">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            </div>
          )}

          {/* --------------------------------------------------------- */}
          {/* MODE 1: SIGN IN FORM */}
          {/* --------------------------------------------------------- */}
          {mode === 'login' ? (
            <form key="login-form" onSubmit={handleLoginSubmit} className="space-y-5 animate-slide-right">
              <div>
                <h3 className="font-serif text-2xl font-bold text-sasta-heading">
                  Welcome to Your Account
                </h3>
                <p className="text-xs text-sasta-muted mt-1">
                  Access your orders, saved sizes, and member privileges.
                </p>
              </div>

              {emailOtpChallenge ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">Email verification code</label>
                    <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={emailOtpCode} onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Enter 6-digit email code" className="w-full px-3.5 py-3 border border-sasta-border rounded-lg text-sm tracking-widest bg-white focus:outline-none focus:border-sasta-gold text-sasta-heading" />
                  </div>
                  <button type="button" onClick={() => { setEmailOtpChallenge(''); setEmailOtpCode(''); setError(''); setSuccessMsg(''); }} className="text-xs font-semibold text-sasta-gold-dark hover:underline">&larr; Back to Email &amp; Password</button>
                </div>
              ) : twoFactorChallenge ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                      Authenticator or Backup Code
                    </label>
                    <input
                      type="text"
                      required
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value)}
                      placeholder="Enter 6-digit code (e.g. 123456)"
                      className="w-full px-3.5 py-3 border border-sasta-border rounded-lg text-sm tracking-widest bg-white focus:outline-none focus:border-sasta-gold text-sasta-heading"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => { setTwoFactorChallenge(''); setTwoFactorCode(''); setError(''); setSuccessMsg(''); }}
                    className="text-xs font-semibold text-sasta-gold-dark hover:underline"
                  >
                    &larr; Back to Email &amp; Password
                  </button>
                </div>
              ) : (
                <>
              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sasta-muted">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="name@example.co.uk"
                    className="w-full pl-10 pr-3.5 py-3 border border-sasta-border rounded-lg text-sm bg-white focus:outline-none focus:border-sasta-gold transition-colors text-sasta-heading"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen((v) => !v);
                      setForgotEmail(formData.email || '');
                      setForgotStatus('');
                      setError('');
                    }}
                    className="text-[11px] font-semibold text-sasta-gold-dark hover:underline"
                  >
                    {forgotOpen ? 'Close reset' : 'Forgot password?'}
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sasta-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-3 border border-sasta-border rounded-lg text-sm bg-white focus:outline-none focus:border-sasta-gold transition-colors text-sasta-heading"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sasta-muted hover:text-sasta-heading"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleInputChange}
                    className="rounded border-sasta-border text-sasta-navy focus:ring-sasta-gold"
                  />
                  <span className="text-sasta-body">Keep me signed in</span>
                </label>
              </div>
                </>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading font-bold text-xs uppercase tracking-wider py-3.5 rounded-lg shadow-sm transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loading ? (
                  <><InlineSpinner /><span>{emailOtpChallenge || twoFactorChallenge ? 'Verifying…' : 'Signing In…'}</span></>
                ) : (
                  <>
                    <span>Sign In to Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {forgotOpen && (
                <div className="rounded-xl border border-sasta-border bg-sasta-yellow-cream/50 p-4 space-y-2.5 text-xs">
                  <p className="font-bold text-sasta-heading">Reset Your Password</p>
                  <p className="text-[11px] text-sasta-body">Enter your account email and we will send you a password reset link.</p>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="name@example.co.uk"
                      className="flex-1 rounded-lg border border-sasta-border bg-white px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!forgotEmail.trim()) return;
                        setForgotStatus('');
                        try {
                          const res = await api.forgotPassword(forgotEmail.trim());
                          setForgotStatus(res.message || 'Password reset link sent.');
                        } catch (err) {
                          setForgotStatus(err.message);
                        }
                      }}
                      className="rounded-lg bg-sasta-navy px-4 py-2 text-xs font-bold text-white hover:bg-sasta-navy-light"
                    >
                      Send Link
                    </button>
                  </div>
                  {forgotStatus && <p className="text-[11px] font-medium text-emerald-700">{forgotStatus}</p>}
                </div>
              )}

              {/* Switch to Register */}
              <div className="pt-4 text-center border-t border-sasta-border">
                <p className="text-xs text-sasta-body">
                  New to Sasta Bazaar?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-bold text-sasta-navy hover:text-sasta-gold-dark hover:underline ml-1"
                  >
                    Create an account &amp; get 10% off &rarr;
                  </button>
                </p>
              </div>
            </form>
          ) : (
            /* --------------------------------------------------------- */
            /* MODE 2: REGISTRATION FORM */
            /* --------------------------------------------------------- */
            <form key="register-form" onSubmit={handleRegisterSubmit} className="space-y-4 animate-slide-right">
              <div>
                <h3 className="font-serif text-2xl font-bold text-sasta-heading">
                  Create Your Luxury Account
                </h3>
                <p className="text-xs text-sasta-muted mt-1">
                  Enjoy 10% off your first order, track Royal Mail deliveries &amp; save favorites.
                </p>
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                  Full Name *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sasta-muted">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full pl-10 pr-3.5 py-2.5 border border-sasta-border rounded-lg text-sm bg-white focus:outline-none focus:border-sasta-gold transition-colors text-sasta-heading"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                  Email Address *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sasta-muted">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="name@example.co.uk"
                    className="w-full pl-10 pr-3.5 py-2.5 border border-sasta-border rounded-lg text-sm bg-white focus:outline-none focus:border-sasta-gold transition-colors text-sasta-heading"
                  />
                </div>
              </div>

              {/* Phone Number (Any Country) */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                    Phone Number
                  </label>
                  <span className="text-[10px] text-sasta-muted">For courier delivery updates</span>
                </div>
                <PhoneInput
                  value={formData.phone}
                  onChange={(phone) => {
                    setFormData((prev) => ({ ...prev, phone }));
                    setError('');
                  }}
                  placeholder="Enter mobile number"
                />
              </div>

              {/* Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                    Password *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-sasta-muted">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Min 6 chars"
                      className="w-full pl-9 pr-8 py-2.5 border border-sasta-border rounded-lg text-sm bg-white focus:outline-none focus:border-sasta-gold transition-colors text-sasta-heading"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-sasta-muted hover:text-sasta-heading"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-sasta-heading">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-sasta-muted">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      required
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Re-enter password"
                      className="w-full pl-9 pr-8 py-2.5 border border-sasta-border rounded-lg text-sm bg-white focus:outline-none focus:border-sasta-gold transition-colors text-sasta-heading"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-sasta-muted hover:text-sasta-heading"
                    >
                      {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="space-y-2 pt-2 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    name="newsletter"
                    checked={formData.newsletter}
                    onChange={handleInputChange}
                    className="mt-0.5 rounded border-sasta-border text-sasta-navy focus:ring-sasta-gold"
                  />
                  <span className="text-sasta-body">
                    🎁 Email me a unique 10% discount code after I verify my email, plus VIP ethnic drop previews.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    name="agreeTerms"
                    checked={formData.agreeTerms}
                    onChange={handleInputChange}
                    className="mt-0.5 rounded border-sasta-border text-sasta-navy focus:ring-sasta-gold"
                  />
                  <span className="text-sasta-body">
                    I agree to Sasta Bazaar{' '}
                    <Link to="/terms-of-service" className="text-sasta-navy underline font-medium">
                      Terms
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy-policy" className="text-sasta-navy underline font-medium">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-sasta-gold hover:bg-sasta-gold-hover text-sasta-heading font-bold text-xs uppercase tracking-wider py-3.5 rounded-lg shadow-sm transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 mt-2"
              >
                {loading ? (
                  <span>Creating Account...</span>
                ) : (
                  <>
                    <span>Create My Luxury Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Switch to Login */}
              <div className="pt-4 text-center border-t border-sasta-border">
                <p className="text-xs text-sasta-body">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-sasta-navy hover:text-sasta-gold-dark hover:underline ml-1"
                  >
                    Sign In here &rarr;
                  </button>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

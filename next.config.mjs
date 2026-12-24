import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const development = process.env.NODE_ENV === 'development';

// A nonce-based strict CSP is a later upgrade once Next.js can attach nonces to every inline script.
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js currently emits inline bootstrap scripts, and Stripe Elements requires inline script support.
  // Keep unsafe-inline until a nonce can be attached consistently across both routers and Stripe's iframe flow.
  `script-src 'self' https://js.stripe.com https://connect.facebook.net https://*.facebook.net https://*.facebook.com https://www.googletagmanager.com https://www.google-analytics.com https://googleads.g.doubleclick.net https://analytics.tiktok.com 'unsafe-inline'${development ? " 'unsafe-eval'" : ''}`,
  "connect-src 'self' https://api.stripe.com https://www.facebook.com https://*.facebook.com https://connect.facebook.net https://*.facebook.net https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://www.google.co.uk https://analytics.tiktok.com",
  'frame-src https://js.stripe.com https://hooks.stripe.com https://www.googletagmanager.com https://www.facebook.com https://*.facebook.com',
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://i.ibb.co https://*.ibb.co https://*.blob.vercel-storage.com https://res.cloudinary.com https://cdn.shopify.com https://*.supabase.co https://*.stripe.com https://www.facebook.com https://*.facebook.com https://www.google-analytics.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://www.google.co.uk https://analytics.tiktok.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'"
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: root,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ibb.co' },
      { protocol: 'https', hostname: '*.ibb.co' },
      { protocol: 'https', hostname: '*.blob.vercel-storage.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'cdn.shopify.com' },
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: '*.stripe.com' }
    ]
  },
  async headers() {
    const headers = [
      { key: 'Content-Security-Policy', value: contentSecurityPolicy },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
    ];
    if (process.env.NODE_ENV === 'production') {
      headers.push({
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains'
      });
    }
    return [{ source: '/(.*)', headers }];
  },
  async rewrites() {
    return [
      { source: '/webhook/stripe', destination: '/api/webhooks/stripe' }
    ];
  },
  webpack(config) {
    config.resolve.alias['react-router-dom'] = path.join(root, 'src/router/compat.js');
    return config;
  },
};

export default nextConfig;

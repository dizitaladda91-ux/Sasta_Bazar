const ALLOWED_HOSTS = [
  { protocol: 'https:', hostname: 'i.ibb.co' },
  { protocol: 'https:', hostname: '*.ibb.co' },
  { protocol: 'https:', hostname: '*.blob.vercel-storage.com' },
  { protocol: 'https:', hostname: 'res.cloudinary.com' },
  { protocol: 'https:', hostname: 'cdn.shopify.com' },
  { protocol: 'https:', hostname: '*.supabase.co' },
  { protocol: 'https:', hostname: '*.stripe.com' }
];

export function isAllowedImageHost(source) {
  const value = String(source || '').trim();
  if (!value || (value.startsWith('/') && !value.startsWith('//'))) return true;
  if (value.startsWith('//')) return false;
  let url;
  try { url = new URL(value); } catch { return false; }
  return ALLOWED_HOSTS.some(({ protocol, hostname }) => {
    if (url.protocol !== protocol) return false;
    return hostname.startsWith('*.')
      ? url.hostname.endsWith(hostname.slice(1)) && url.hostname !== hostname.slice(2)
      : url.hostname === hostname;
  });
}

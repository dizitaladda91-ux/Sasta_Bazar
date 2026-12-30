import { NextResponse } from 'next/server';

export function middleware(request) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('if-none-match');
  requestHeaders.delete('if-modified-since');

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/seo-portal', '/seo-portal/:path*', '/api/admin/:path*', '/api/seo/:path*', '/api/products', '/api/products/:path*']
};

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { query } from '../../../server/db.js';

export async function POST(request) {
  try {
    const providedSecret = request.headers.get('x-revalidate-secret');
    const configuredSecret = process.env.REVALIDATE_SECRET;
    let authorized = Boolean(configuredSecret && providedSecret && providedSecret === configuredSecret);

    if (!authorized) {
      const cookieStore = await cookies();
      const token = cookieStore.get('sb_token')?.value;
      if (!token || !process.env.JWT_SECRET) {
        return Response.json({ success: false, message: 'Unauthorized' }, { status: 401 });
      }
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (!payload || !payload.sub || payload.role !== 'admin') {
        return Response.json({ success: false, message: 'Forbidden' }, { status: 403 });
      }

      if (payload.jti) {
        const revoked = await query(
          'SELECT 1 FROM revoked_tokens WHERE jti = $1 AND expires_at > NOW() LIMIT 1',
          [payload.jti]
        ).catch(() => ({ rowCount: 0 }));
        if (revoked.rowCount > 0) {
          return Response.json({ success: false, message: 'Unauthorized' }, { status: 401 });
        }
      }

      const { rows } = await query(
        'SELECT role, tokens_valid_after FROM users WHERE id = $1 LIMIT 1',
        [payload.sub]
      );
      if (!rows.length || rows[0].role !== 'admin') {
        return Response.json({ success: false, message: 'Forbidden' }, { status: 403 });
      }
      if (rows[0].tokens_valid_after && payload.iat) {
        const validAfterSec = Math.floor(new Date(rows[0].tokens_valid_after).getTime() / 1000);
        if (payload.iat < validAfterSec) {
          return Response.json({ success: false, message: 'Unauthorized' }, { status: 401 });
        }
      }
      authorized = true;
    }

    const body = await request.json().catch(() => ({}));
    revalidatePath('/blog');
    revalidatePath('/sitemap.xml');
    revalidatePath('/blog/rss.xml');
    if (body.slug) {
      revalidatePath(`/blog/${body.slug}`);
    }
    if (body.categorySlug) {
      revalidatePath(`/blog/category/${body.categorySlug}`);
    }
    return Response.json({ success: true, revalidated: true });
  } catch {
    return Response.json({ success: false, message: 'Revalidation failed' }, { status: 500 });
  }
}

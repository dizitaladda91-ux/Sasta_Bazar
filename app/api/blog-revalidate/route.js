import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { verifyAdminFromToken, verifySeoFromToken } from '../../../server/middleware/auth.js';

export async function POST(request) {
  try {
    const providedSecret = request.headers.get('x-revalidate-secret');
    const configuredSecret = process.env.REVALIDATE_SECRET;
    let authorized = Boolean(configuredSecret && providedSecret && providedSecret === configuredSecret);

    if (!authorized) {
      const cookieStore = await cookies();
      const seoToken = cookieStore.get('sb_seo_token')?.value;
      const adminToken = cookieStore.get('sb_token')?.value;
      if (!process.env.JWT_SECRET || (!seoToken && !adminToken)) {
        return Response.json({ success: false, message: 'Unauthorized' }, { status: 401 });
      }
      if (seoToken) {
        verifySeoFromToken(seoToken);
      } else {
        await verifyAdminFromToken(adminToken);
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
  } catch (error) {
    const status = [401, 403].includes(error.status) ? error.status : 500;
    return Response.json({ success: false, message: status === 500 ? 'Revalidation failed' : error.message }, { status });
  }
}

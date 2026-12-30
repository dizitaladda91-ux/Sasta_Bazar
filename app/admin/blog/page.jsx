import { redirect } from 'next/navigation';

export const metadata = {
  title: 'SEO Portal | SASTA BAZAAR',
  robots: { index: false, follow: false }
};

export default function AdminBlogRedirectPage() {
  redirect('/seo-portal');
}

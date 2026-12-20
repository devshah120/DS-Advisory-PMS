import type { MetadataRoute } from 'next';
import { ROUTES, SITE_URL } from '@/lib/site/config';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({ url: `${SITE_URL}${r.path}`, changeFrequency: 'monthly', priority: r.priority }));
}

import type { MetadataRoute } from 'next';
import { ROUTES, SITE_URL } from '@/lib/site/config';
import { GUIDES } from '@/lib/site/resources';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...ROUTES.map((r) => ({ url: `${SITE_URL}${r.path}`, changeFrequency: 'monthly' as const, priority: r.priority })),
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/resources/${g.slug}`, lastModified: g.published, changeFrequency: 'yearly' as const, priority: 0.5 })),
  ];
}

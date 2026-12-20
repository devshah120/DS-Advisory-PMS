import type { Metadata } from 'next';
import { BRAND, SITE_URL } from './config';

type PageMeta = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
};

/** Per-route metadata: unique title, description, canonical, OG and Twitter. */
export function pageMetadata({ title, description, path, keywords }: PageMeta): Metadata {
  const url = `${SITE_URL}${path}`;
  const fullTitle = path === '/' ? `${BRAND.name} — Portfolio Management Software for Wealth Managers` : `${title} | ${BRAND.name}`;
  return {
    title: { absolute: fullTitle },
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      siteName: BRAND.name,
      title: fullTitle,
      description,
      locale: 'en_IN',
      images: [{ url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: `${BRAND.name} — ${BRAND.tagline}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [`${SITE_URL}/og.png`],
    },
  };
}

export function jsonLd(data: Record<string, unknown>) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}

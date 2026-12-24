import type { Metadata } from 'next';
import { Nav } from '@/components/site/layout/Nav';
import { Footer } from '@/components/site/layout/Footer';
import { MotionRoot } from '@/components/site/layout/MotionRoot';
import { PageFade } from '@/components/site/layout/PageFade';
import { BRAND, SITE_URL } from '@/lib/site/config';
import { siteFont } from '@/lib/site/font';
import { jsonLd } from '@/lib/site/seo';

/**
 * Public marketing site. Lives beside the application's (app) group; its
 * styles are scoped to the `.site` wrapper (see globals.css) so nothing here
 * reaches the application's screens. Set in Manrope; product previews use Inter.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: BRAND.name,
  authors: [{ name: BRAND.company }],
  creator: BRAND.company,
  publisher: BRAND.company,
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: true, follow: true },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site ${siteFont.variable} min-h-screen`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: BRAND.company, url: SITE_URL, brand: { '@type': 'Brand', name: BRAND.name } },
            { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, url: SITE_URL, name: BRAND.name, publisher: { '@id': `${SITE_URL}/#org` } },
            {
              '@type': 'SoftwareApplication',
              name: BRAND.name,
              applicationCategory: 'FinanceApplication',
              operatingSystem: 'Web',
              description: 'Wealth and portfolio management platform for investors, family offices, wealth managers, advisors and CA firms, across Indian and US markets.',
              publisher: { '@id': `${SITE_URL}/#org` },
            },
          ],
        })}
      />
      <MotionRoot>
        <Nav />
        <main id="main" tabIndex={-1} className="outline-none">
          <PageFade>{children}</PageFade>
        </main>
        <Footer />
      </MotionRoot>
    </div>
  );
}

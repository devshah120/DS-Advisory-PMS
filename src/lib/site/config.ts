/**
 * Site-wide configuration. Every public URL the site links to is derived here,
 * so a missing environment variable shows up in one place rather than as a
 * scattering of broken links.
 */

const trimSlash = (s: string) => s.replace(/\/+$/, '');

/** Public origin of the deployment, for canonical URLs, Open Graph, sitemap and robots. */
export const SITE_URL = trimSlash(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
/** The marketing site and the application ship from this one Next.js app. */
export const SIGN_IN_URL = '/auth/login';
export const DASHBOARD_URL = '/dashboard';
export const DEMO_ENDPOINT = (process.env.NEXT_PUBLIC_DEMO_REQUEST_ENDPOINT || '').trim();

export const BRAND = {
  name: 'Orbit360',
  wordmark: 'ORBIT360',
  company: 'Orbit360',
  tagline: 'Clarity. Control. Confidence.',
  headline: 'Every Portfolio. One Clear Perspective.',
} as const;

export type NavLink = { label: string; href: string; description?: string };
export type NavGroup = { label: string; href?: string; items?: NavLink[]; feature?: { title: string; body: string; href: string; cta: string } };

export const NAV: NavGroup[] = [
  {
    label: 'Platform',
    items: [
      { label: 'Portfolio management', href: '/platform/portfolio-management', description: 'Clients, families and the transaction ledger' },
      { label: 'Performance analytics', href: '/platform/performance-analytics', description: 'XIRR, benchmarks and contribution' },
      { label: 'Corporate actions', href: '/platform/corporate-actions', description: 'Splits, bonuses, dividends and demergers' },
      { label: 'Reporting & review packs', href: '/platform/reporting', description: 'Client packs, fee and tax reports' },
      { label: 'Market intelligence', href: '/platform/market-intelligence', description: 'Security master, filings and scanner' },
    ],
    feature: {
      title: 'How it fits together',
      body: 'Six layers, each worked out from the ledger.',
      href: '/platform',
      cta: 'Platform overview',
    },
  },
  {
    label: 'Solutions',
    items: [
      { label: 'Wealth managers', href: '/solutions/wealth-managers', description: 'Many client books, one standard' },
      { label: 'Family offices', href: '/solutions/family-offices', description: 'Members, HUFs and trusts as one household' },
    ],
  },
  { label: 'How returns work', href: '/platform/performance-analytics#methodology' },
  { label: 'Security', href: '/platform#security' },
  { label: 'About', href: '/about' },
];

export const FOOTER: { title: string; links: NavLink[] }[] = [
  {
    title: 'Platform',
    links: [
      { label: 'Overview', href: '/platform' },
      { label: 'Portfolio management', href: '/platform/portfolio-management' },
      { label: 'Performance analytics', href: '/platform/performance-analytics' },
      { label: 'Corporate actions', href: '/platform/corporate-actions' },
      { label: 'Reporting & review packs', href: '/platform/reporting' },
      { label: 'Market intelligence', href: '/platform/market-intelligence' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { label: 'Wealth managers', href: '/solutions/wealth-managers' },
      { label: 'Family offices', href: '/solutions/family-offices' },
      { label: 'FAQ', href: '/#faq' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Request a demo', href: '/contact' },
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Terms & conditions', href: '/terms' },
    ],
  },
];

/** Every route, for the sitemap. */
export const ROUTES: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: '/platform', priority: 0.9 },
  { path: '/platform/portfolio-management', priority: 0.8 },
  { path: '/platform/performance-analytics', priority: 0.8 },
  { path: '/platform/corporate-actions', priority: 0.8 },
  { path: '/platform/reporting', priority: 0.8 },
  { path: '/platform/market-intelligence', priority: 0.8 },
  { path: '/solutions/wealth-managers', priority: 0.8 },
  { path: '/solutions/family-offices', priority: 0.8 },
  { path: '/about', priority: 0.6 },
  { path: '/contact', priority: 0.9 },
  { path: '/privacy', priority: 0.3 },
  { path: '/terms', priority: 0.3 },
];

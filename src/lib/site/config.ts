/**
 * Site-wide configuration. Every public URL the site links to is derived here,
 * so a missing environment variable shows up in one place rather than as a
 * scattering of broken links.
 */
import type { GlyphName } from '@/components/site/ui/Glyph';

const trimSlash = (s: string) => s.replace(/\/+$/, '');

/** Public origin of the deployment, for canonical URLs, Open Graph, sitemap and robots. */
export const SITE_URL = trimSlash(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
/** The marketing site and the application ship from this one Next.js app. */
export const SIGN_IN_URL = '/auth/login';
export const DASHBOARD_URL = '/dashboard';
export const DEMO_URL = '/request-a-demo';
export const CONTACT_URL = '/contact';
/** Where the demo and contact forms POST. The contract is in the README. */
export const DEMO_ENDPOINT = (process.env.NEXT_PUBLIC_DEMO_REQUEST_ENDPOINT || '').trim();

export const BRAND = {
  name: 'Orbit 360',
  company: 'Orbit 360',
  tagline: 'Your wealth. Connected. Understood. In control.',
} as const;

export type NavItem = { label: string; href: string; description: string; glyph: GlyphName };
export type NavGroup = { label: string; href?: string; items?: NavItem[]; footer?: { text: string; href: string; cta: string } };

export const SOLUTIONS: NavItem[] = [
  { label: 'Individual Investors', href: '/solutions/individual-investors', description: 'Every account you own, in one picture', glyph: 'investor' },
  { label: 'Family Offices', href: '/solutions/family-offices', description: 'Members, HUFs and trusts as one household', glyph: 'family' },
  { label: 'Wealth Managers', href: '/solutions/wealth-managers', description: 'Many client books, kept to one standard', glyph: 'wealth' },
  { label: 'Financial Advisors', href: '/solutions/financial-advisors', description: 'Walk into each review already prepared', glyph: 'advisor' },
  { label: 'CA & Trusteeship Firms', href: '/solutions/ca-trusteeship', description: 'Records and tax schedules that agree', glyph: 'trustee' },
];

export const PLATFORM: NavItem[] = [
  { label: 'Portfolio Management', href: '/platform/portfolio-management', description: 'Clients, families and the dated ledger', glyph: 'portfolio' },
  { label: 'Investment Tracking', href: '/platform/investment-tracking', description: 'Prices, corporate actions and events', glyph: 'tracking' },
  { label: 'Portfolio Analytics', href: '/platform/performance-analytics', description: 'XIRR, benchmarks and contribution', glyph: 'analytics' },
  { label: 'Tax & Capital Gains Reporting', href: '/platform/tax-reporting', description: 'FIFO gains, 112A and Schedule FA', glyph: 'tax' },
  { label: 'Client Reporting', href: '/platform/reporting', description: 'Review packs, statements and invoices', glyph: 'reporting' },
  { label: 'Investment Consolidation', href: '/integrations', description: 'Broker, fund and demat files in one place', glyph: 'consolidation' },
];

export const NAV: NavGroup[] = [
  { label: 'Solutions', items: SOLUTIONS, footer: { text: 'Not sure which fits? Tell us how you work.', href: CONTACT_URL, cta: 'Talk to our team' } },
  { label: 'Platform', items: PLATFORM, footer: { text: 'Pricing depends on the books you manage.', href: '/pricing', cta: 'See how pricing works' } },
  { label: 'Features', href: '/platform' },
  { label: 'Resources', href: '/resources' },
  { label: 'About Us', href: '/about' },
];

export const FOOTER: { title: string; links: { label: string; href: string }[] }[] = [
  { title: 'Solutions', links: SOLUTIONS.map(({ label, href }) => ({ label, href })) },
  {
    title: 'Platform',
    links: [
      { label: 'All features', href: '/platform' },
      { label: 'Portfolio Management', href: '/platform/portfolio-management' },
      { label: 'Analytics', href: '/platform/performance-analytics' },
      { label: 'Investment Tracking', href: '/platform/investment-tracking' },
      { label: 'Corporate Actions', href: '/platform/corporate-actions' },
      { label: 'Reporting', href: '/platform/reporting' },
      { label: 'Tax & Capital Gains', href: '/platform/tax-reporting' },
      { label: 'Market Intelligence', href: '/platform/market-intelligence' },
      { label: 'Integrations', href: '/integrations' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Contact', href: CONTACT_URL },
      { label: 'Careers', href: '/careers' },
      { label: 'Resources', href: '/resources' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
      { label: 'Disclaimer', href: '/disclaimer' },
    ],
  },
];

/**
 * Social profiles and direct contact details. Each entry appears on the site
 * as soon as it has a value. Leave it empty until the business confirms it.
 */
export const SOCIAL: { label: string; href: string }[] = [
  { label: 'LinkedIn', href: '' },
  { label: 'X', href: '' },
  { label: 'YouTube', href: '' },
];
export const CONTACT_DETAILS = { email: '', phone: '', address: '' };

/** Every route, for the sitemap. Resource articles are added in sitemap.ts. */
export const ROUTES: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: DEMO_URL, priority: 0.9 },
  { path: '/pricing', priority: 0.9 },
  { path: '/platform', priority: 0.9 },
  ...PLATFORM.map((p) => ({ path: p.href, priority: 0.8 })),
  { path: '/platform/corporate-actions', priority: 0.7 },
  { path: '/platform/market-intelligence', priority: 0.7 },
  ...SOLUTIONS.map((s) => ({ path: s.href, priority: 0.8 })),
  { path: '/resources', priority: 0.7 },
  { path: '/about', priority: 0.6 },
  { path: CONTACT_URL, priority: 0.6 },
  { path: '/careers', priority: 0.3 },
  { path: '/privacy', priority: 0.3 },
  { path: '/terms', priority: 0.3 },
  { path: '/disclaimer', priority: 0.3 },
];

import type { GlyphName } from '@/components/site/ui/Glyph';

export type Journey = {
  key: string;
  label: string;
  glyph: GlyphName;
  headline: string;
  body: string;
  points: string[];
  cta: string;
  href: string;
};

export const JOURNEYS: Journey[] = [
  {
    key: 'investor',
    label: 'Individual Investors',
    glyph: 'investor',
    headline: 'Your investments. Your complete picture.',
    body: 'Shares, funds, ETFs and cash, across every account you hold, added up properly.',
    points: ['Track every investment in one place', 'See how your money is allocated', 'Know your real return, year by year', 'Get one consolidated report'],
    cta: 'Explore Investor Solutions',
    href: '/solutions/individual-investors',
  },
  {
    key: 'family',
    label: 'Family Offices',
    glyph: 'family',
    headline: 'Manage family wealth with complete clarity.',
    body: 'Each member, HUF and trust keeps its own books. The family sees the total, and one return for all of it.',
    points: ['Consolidated family portfolios', 'Many accounts, in two currencies', 'Household performance and allocation', 'Reports for the family or one member'],
    cta: 'Explore Family Office Solutions',
    href: '/solutions/family-offices',
  },
  {
    key: 'wealth',
    label: 'Wealth Managers',
    glyph: 'wealth',
    headline: 'More client clarity. Better portfolio control.',
    body: 'Run every client’s book by the same rules, whether you look after ten families or two hundred.',
    points: ['All client portfolios on one desk', 'Performance measured one way', 'Holdings reconciled to the demat record', 'Review packs with approval built in'],
    cta: 'Explore Wealth Manager Solutions',
    href: '/solutions/wealth-managers',
  },
  {
    key: 'advisor',
    label: 'Financial Advisors',
    glyph: 'advisor',
    headline: 'Make every client conversation more informed.',
    body: 'Open the client’s page and the answer is there: what they hold, how it did, and what changed since you last spoke.',
    points: ['Each client’s holdings at a glance', 'Returns you can explain in a sentence', 'Reports ready before the meeting', 'Filings, events and a market scanner'],
    cta: 'Explore Advisor Solutions',
    href: '/solutions/financial-advisors',
  },
  {
    key: 'trustee',
    label: 'CA & Trusteeship Firms',
    glyph: 'trustee',
    headline: 'Simplify investment reporting and financial oversight.',
    body: 'Clean records in, clear schedules out. Every gain can be traced to the lot that produced it.',
    points: ['Investments consolidated by client', 'Capital gains by lot, first in first out', 'Schedule 112A and Schedule FA', 'Dated records for every portfolio'],
    cta: 'Explore Professional Solutions',
    href: '/solutions/ca-trusteeship',
  },
];

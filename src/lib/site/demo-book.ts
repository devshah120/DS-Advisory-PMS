/**
 * One illustrative household that every product preview on the site draws from,
 * so the same total, holdings and returns appear wherever they are shown.
 * None of it is client data. Values are in ₹ crore at the 18 Dec 2026 close;
 * the US book is converted at SAMPLE_BOOK.fx.
 */

import type { Flow } from './xirr';

export type Sector = 'Financials' | 'Technology' | 'Consumer' | 'Industrials' | 'Healthcare';
export type AssetClass = 'Equity' | 'Equity funds & ETFs' | 'Fixed income' | 'Commodities' | 'Cash';
export type Account = 'Demat account' | 'US brokerage' | 'Mutual fund folios' | 'Cash';

export type Holding = {
  id: string;
  name: string;
  short?: string;
  ticker: string;
  assetClass: AssetClass;
  market: 'India' | 'United States';
  sector?: Sector;
  account: Account;
  value: number;
  /** Gain on cost, percent. Absent for cash. */
  gain?: number;
};

export const HOLDINGS: Holding[] = [
  { id: 'hdfcbank', name: 'HDFC Bank', ticker: 'HDFCBANK', assetClass: 'Equity', market: 'India', sector: 'Financials', account: 'Demat account', value: 4.62, gain: 20.6 },
  { id: 'msft', name: 'Microsoft', ticker: 'MSFT', assetClass: 'Equity', market: 'United States', sector: 'Technology', account: 'US brokerage', value: 4.18, gain: 38.4 },
  { id: 'ppfas', name: 'Parag Parikh Flexi Cap Fund', short: 'Parag Parikh Flexi Cap', ticker: 'Direct · Growth', assetClass: 'Equity funds & ETFs', market: 'India', account: 'Mutual fund folios', value: 3.9, gain: 42.7 },
  { id: 'hdfccb', name: 'HDFC Corporate Bond Fund', short: 'HDFC Corporate Bond', ticker: 'Direct · Growth', assetClass: 'Fixed income', market: 'India', account: 'Mutual fund folios', value: 3.86, gain: 14.2 },
  { id: 'voo', name: 'Vanguard S&P 500 ETF', short: 'Vanguard S&P 500', ticker: 'VOO', assetClass: 'Equity funds & ETFs', market: 'United States', account: 'US brokerage', value: 3.35, gain: 27.9 },
  { id: 'infy', name: 'Infosys', ticker: 'INFY', assetClass: 'Equity', market: 'India', sector: 'Technology', account: 'Demat account', value: 3.31, gain: 19.0 },
  { id: 'visa', name: 'Visa', ticker: 'V', assetClass: 'Equity', market: 'United States', sector: 'Financials', account: 'US brokerage', value: 3.02, gain: 22.1 },
  { id: 'lt', name: 'Larsen & Toubro', ticker: 'LT', assetClass: 'Equity', market: 'India', sector: 'Industrials', account: 'Demat account', value: 2.74, gain: 25.2 },
  { id: 'cost', name: 'Costco Wholesale', short: 'Costco', ticker: 'COST', assetClass: 'Equity', market: 'United States', sector: 'Consumer', account: 'US brokerage', value: 2.64, gain: 31.5 },
  { id: 'cashin', name: 'Rupee cash', ticker: 'INR', assetClass: 'Cash', market: 'India', account: 'Cash', value: 2.44 },
  { id: 'gold', name: 'Gold BeES', ticker: 'GOLDBEES', assetClass: 'Commodities', market: 'India', account: 'Demat account', value: 2.3, gain: 48.3 },
  { id: 'jnj', name: 'Johnson & Johnson', short: 'Johnson & J.', ticker: 'JNJ', assetClass: 'Equity', market: 'United States', sector: 'Healthcare', account: 'US brokerage', value: 2.21, gain: 9.4 },
  { id: 'titan', name: 'Titan Company', short: 'Titan', ticker: 'TITAN', assetClass: 'Equity', market: 'India', sector: 'Consumer', account: 'Demat account', value: 2.05, gain: 3.6 },
  { id: 'bajfin', name: 'Bajaj Finance', ticker: 'BAJFINANCE', assetClass: 'Equity', market: 'India', sector: 'Financials', account: 'Demat account', value: 1.96, gain: 44.0 },
  { id: 'sunpharma', name: 'Sun Pharma', ticker: 'SUNPHARMA', assetClass: 'Equity', market: 'India', sector: 'Healthcare', account: 'Demat account', value: 1.71, gain: 12.8 },
  { id: 'cashus', name: 'Dollar cash', ticker: 'USD', assetClass: 'Cash', market: 'United States', account: 'Cash', value: 1.56 },
  { id: 'persistent', name: 'Persistent Systems', short: 'Persistent', ticker: 'PERSISTENT', assetClass: 'Equity', market: 'India', sector: 'Technology', account: 'Demat account', value: 1.48, gain: 36.9 },
  { id: 'kei', name: 'KEI Industries', ticker: 'KEI', assetClass: 'Equity', market: 'India', sector: 'Industrials', account: 'Demat account', value: 0.92, gain: -4.1 },
  { id: 'cera', name: 'Cera Sanitaryware', short: 'Cera', ticker: 'CERA', assetClass: 'Equity', market: 'India', sector: 'Consumer', account: 'Demat account', value: 0.55, gain: -8.3 },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

export const TOTAL = round2(HOLDINGS.reduce((s, h) => s + h.value, 0));
export const share = (v: number) => (v / TOTAL) * 100;

export function groupBy<K extends string>(key: (h: Holding) => K, items: Holding[] = HOLDINGS) {
  const m = new Map<K, Holding[]>();
  for (const h of items) m.set(key(h), [...(m.get(key(h)) ?? []), h]);
  return [...m.entries()]
    .map(([label, hs]) => ({ label, holdings: hs, value: round2(hs.reduce((s, h) => s + h.value, 0)) }))
    .sort((a, b) => b.value - a.value);
}

export const ACCOUNTS = groupBy((h) => h.account);
export const ASSET_CLASSES = groupBy((h) => h.assetClass);

/** Colour follows the asset class everywhere it is drawn. Cash is context, so it is grey. */
export const CLASS_COLOR: Record<AssetClass, string> = {
  Equity: '#356AE6',
  'Equity funds & ETFs': '#1BA896',
  Commodities: '#C98A1B',
  'Fixed income': '#0E5C8C',
  Cash: '#A3B0C3',
};

export const cr = (v: number, dp = 2) => `₹${v.toFixed(dp)} Cr`;

export const AS_OF = Date.UTC(2026, 11, 18);
const on = (y: number, m: number, d: number, amount: number): Flow => ({ t: Date.UTC(y, m - 1, d), amount });

/**
 * The four portfolios that make up the household. They add up to TOTAL, and
 * each XIRR below is what its own flows and value work out to. So is the
 * household's, over all eight flows; checked in site.spec.ts.
 */
export const PORTFOLIOS = [
  { name: 'Rajiv Mehta', kind: 'Individual', value: 21.36, xirr: 18.4, flows: [on(2025, 5, 19, 10.97), on(2026, 1, 16, 6.01)] },
  { name: 'Anita Mehta', kind: 'Individual', value: 11.74, xirr: 11.2, flows: [on(2025, 10, 17, 7.46), on(2026, 8, 29, 3.19)] },
  { name: 'Mehta HUF', kind: 'HUF', value: 8.92, xirr: 9.1, flows: [on(2024, 7, 15, 3.29), on(2025, 8, 21, 4.32)] },
  { name: 'Mehta Family Trust', kind: 'Trust', value: 6.78, xirr: 21.6, flows: [on(2024, 3, 13, 2.13), on(2025, 6, 20, 2.33)] },
];

export const HOUSEHOLD = {
  name: 'Mehta household',
  invested: 39.7,
  gain: 9.1,
  gainPct: 22.9,
  xirr: 15.6,
  asOf: '18 Dec 2026',
};

/** The year's change in value, split into new money and market gain. Adds up to TOTAL. */
export const YEAR = { opening: 34.6, added: 9.2, gain: 5.0 };

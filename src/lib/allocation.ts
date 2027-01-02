/**
 * Two-tier, sleeve-based allocation: the house rule for every holdings table,
 * allocation table and export.
 *
 * Total AUM is always holdings PLUS cash. It is the one denominator for the
 * cash allocation, for every asset class and for "% of total".
 *
 *   Tier 1 (the asset class summary): each asset class as a share of the WHOLE
 *   portfolio, cash included. Cash, Commodities, Fixed Income and Equity sum
 *   to 100%.
 *
 *   Tier 2 (inside each asset class): each position as a share of ITS OWN
 *   asset class, so every sleeve sums to 100%. An equity's weight is never
 *   diluted by the bonds, gold or cash held beside it.
 *
 * Sector and Market Cap allocation are about equities only: they are filtered
 * to the Equity sleeve and weighted against it.
 *
 * The asset class is the security master's (InstrumentProfile.assetCategory,
 * set in the Edit Security dialog or by the classifier) when one is recorded.
 * Otherwise it is inferred from the Cap/Type, the sector and the name, the
 * same evidence the export's Cap/Type column already reads, so a bond ETF
 * with no category recorded still lands in Fixed Income.
 */

import type { AllocationSlice } from '@/types';
import { isMutualFundSymbol } from './asset-class';
import { formatPct } from './utils';

export type AssetClass = 'EQUITY' | 'FIXED_INCOME' | 'COMMODITIES' | 'CASH';

/** Mirrors the API's ASSET_CATEGORY_LABEL (common/security-master.ts). */
export const ASSET_CLASS_LABEL: Record<AssetClass, string> = {
  EQUITY: 'Equity',
  FIXED_INCOME: 'Fixed Income / Debt',
  COMMODITIES: 'Commodities',
  CASH: 'Cash / Cash Equivalent',
};

/** The order the Tier 1 summary lists the classes in, per the firm's statement layout. */
export const SUMMARY_ORDER: readonly AssetClass[] = ['CASH', 'COMMODITIES', 'FIXED_INCOME', 'EQUITY'];

/** The order grouped holdings run in: the equity book first, cash last. */
export const SECTION_ORDER: readonly AssetClass[] = ['EQUITY', 'FIXED_INCOME', 'COMMODITIES', 'CASH'];

const ASSET_CLASSES = new Set<string>(SECTION_ORDER);

export function isAssetClass(v: unknown): v is AssetClass {
  return typeof v === 'string' && ASSET_CLASSES.has(v);
}

/** Everything a row can tell us about what it is. Only `symbol` is required. */
export interface AssetClassHints {
  symbol: string;
  name?: string | null;
  sector?: string | null;
  /** The security master's own answer: wins whenever it is set. */
  assetCategory?: string | null;
  /** The security master's Cap/Type ('Bond ETF', 'Commodity ETF'…). */
  instrumentType?: string | null;
  /** Yahoo's quoteType, when a quote was read ('ETF', 'MUTUALFUND'…). */
  quoteType?: string | null;
}

// ─── Name tests, shared with the holdings export's Cap/Type column ──────────

/**
 * ETF units carry no market cap, and Yahoo types Indian ETFs as EQUITY, so the
 * name is the tell. iShares/SPDR catch trusts whose names say neither
 * ("iShares Gold Trust").
 */
export const FUND_NAME = /\b(ETF|ETN|ETC|BEES|FUND|iShares|SPDR)\b/i;
const FUND_QUOTE_TYPES = new Set(['ETF', 'MUTUALFUND', 'MONEYMARKET']);

/** What a commodity fund holds: the metal, energy or basket itself. */
export const COMMODITY_NAME =
  /\b(gold|silver|copper|platinum|palladium|bullion|precious metals?|crude|oil|natural gas|commodit(?:y|ies))\b/i;
/**
 * …as opposed to the companies that dig it up. "Gold Miners ETF" owns
 * equities, so it stays an equity fund.
 */
export const PRODUCER_NAME =
  /\b(miners?|mining|producers?|explorers?|exploration|royalt(?:y|ies)|equipment|services|companies)\b/i;

/** A bond, treasury or gilt fund (TLT, VGSH, VGLT…). */
export const BOND_NAME = /\b(bonds?|treasury|treasuries|t-?bills?|gilt|aggregate|fixed income|money market)\b/i;

/**
 * Money-market and sweep vehicles: cash in all but name (SPAXX, FCASH). Tested
 * before the bond test, which "money market" would otherwise also satisfy.
 */
const CASH_NAME = /\b(money market|cash reserves?|government cash|cash held|sweep|core position)\b/i;
const CASH_SYMBOLS = new Set(['SPAXX', 'FCASH', 'FDRXX', 'SPRXX', 'FZFXX', 'FZDXX', 'VMFXX', 'VMRXX', 'SWVXX', 'SNVXX', 'SNSXX']);

/**
 * Indian mutual fund categories (AMFI) that are debt: the scheme name carries
 * them ("HDFC Liquid Fund", "SBI Magnum Gilt Fund").
 */
const DEBT_SCHEME_NAME =
  /\b(liquid|overnight|money market|gilt|debt|bond|corporate bond|banking (?:and|&) psu|credit risk|dynamic bond|short (?:term|duration)|ultra short|low duration|medium duration|long duration|floater|floating rate|treasury|fixed maturity|target maturity|constant maturity)\b/i;

const FIXED_INCOME_SECTORS = new Set(['fixed income / debt', 'fixed income', 'bank cd / bond', 'debt', 'bonds']);
const CASH_SECTORS = new Set(['cash', 'cash & equivalents', 'cash / cash equivalent']);

const BOND_TYPES = new Set(['bond etf', 'individual bond / cd']);
const COMMODITY_TYPES = new Set(['commodity etf']);

function looksLikeFund(h: AssetClassHints): boolean {
  return FUND_NAME.test(h.name ?? '') || (!!h.quoteType && FUND_QUOTE_TYPES.has(h.quoteType.toUpperCase()));
}

/** The asset class a holding sits in. Equity when nothing says otherwise. */
export function assetClassOf(h: AssetClassHints): AssetClass {
  const recorded = h.assetCategory?.trim().toUpperCase();
  if (isAssetClass(recorded)) return recorded;

  const symbol = (h.symbol ?? '').trim().toUpperCase();
  const name = h.name ?? '';
  const sector = (h.sector ?? '').trim().toLowerCase();
  const type = (h.instrumentType ?? '').trim().toLowerCase();

  if (CASH_SYMBOLS.has(symbol) || CASH_SECTORS.has(sector)) return 'CASH';
  if (BOND_TYPES.has(type) || FIXED_INCOME_SECTORS.has(sector)) return 'FIXED_INCOME';
  if (COMMODITY_TYPES.has(type)) return 'COMMODITIES';

  if (isMutualFundSymbol(symbol)) {
    // A fund of funds holding gold is still gold; a liquid fund is cash-like
    // debt and sits with the debt schemes, as an Indian CAS files it.
    if (COMMODITY_NAME.test(name) && !PRODUCER_NAME.test(name)) return 'COMMODITIES';
    if (DEBT_SCHEME_NAME.test(name)) return 'FIXED_INCOME';
    return 'EQUITY';
  }

  // A money-market or sweep vehicle, named as one, is cash.
  if (CASH_NAME.test(name)) return 'CASH';
  if (looksLikeFund(h)) {
    if (sector === 'precious metals' || (COMMODITY_NAME.test(name) && !PRODUCER_NAME.test(name))) return 'COMMODITIES';
    if (BOND_NAME.test(name)) return 'FIXED_INCOME';
  }
  return 'EQUITY';
}

// ─── Weights ───────────────────────────────────────────────────────────────

/** Value per asset class, cash folded into the Cash class. */
export type ClassValues = Record<AssetClass, number>;

export function emptyClassValues(): ClassValues {
  return { EQUITY: 0, FIXED_INCOME: 0, COMMODITIES: 0, CASH: 0 };
}

/** Sums `value` per class, plus the ledger cash balance into CASH. */
export function classValues<T>(rows: T[], pick: (row: T) => { assetClass: AssetClass; value: number }, cash = 0): ClassValues {
  const out = emptyClassValues();
  for (const row of rows) {
    const { assetClass, value } = pick(row);
    out[assetClass] += value;
  }
  out.CASH += Math.max(0, cash);
  return out;
}

export function totalOf(values: ClassValues): number {
  return values.EQUITY + values.FIXED_INCOME + values.COMMODITIES + values.CASH;
}

/** `part` as a share of `whole`, 0–100; 0 when the whole is empty. */
export function shareOf(part: number, whole: number): number {
  return whole > 0 ? (part / whole) * 100 : 0;
}

/**
 * A dashboard rollup's AUM: securities plus cash. An API from before AUM
 * counted cash sends no `holdingsValue`, and its `totalAUM` is the securities
 * alone, so this reads right against either version.
 */
export function overviewAum(o: { totalAUM: number; totalCash: number; holdingsValue?: number }): number {
  return (o.holdingsValue ?? o.totalAUM) + o.totalCash;
}

export interface ClassSummaryLine {
  assetClass: AssetClass;
  label: string;
  value: number;
  /** Share of the total portfolio, 0–100. */
  weight: number;
}

/**
 * The Tier 1 table: every asset class against the whole portfolio. All four
 * lines are listed, an empty class at 0.00%, since "no fixed income" is an
 * answer a reader is looking for.
 */
export function classSummary(values: ClassValues): ClassSummaryLine[] {
  const total = totalOf(values);
  return SUMMARY_ORDER.map((c) => ({
    assetClass: c,
    label: ASSET_CLASS_LABEL[c],
    value: values[c],
    weight: shareOf(values[c], total),
  }));
}

/** How the Holdings tables read their allocation column. */
export type AllocationBasis = 'sleeve' | 'total';

export const ALLOCATION_BASIS_STORAGE_KEY = 'atlas:allocation-basis';

// ─── Formatting ────────────────────────────────────────────────────────────

/**
 * An allocation percentage (0–100) at two decimals. A holding that is open is
 * never shown as 0%: below 0.01% it reads "<0.01%".
 */
export function formatWeight(pct: number): string {
  if (!Number.isFinite(pct)) return '—';
  if (pct > 0 && pct < 0.005) return '<0.01%';
  return formatPct(pct);
}

/**
 * The same rule as an Excel number format, for a cell holding a fraction:
 * two decimals, "<0.01%" for a sliver, and a true zero still 0.00%.
 */
export const EXCEL_WEIGHT_FORMAT = '[=0]0.00%;[<0.00005]"<0.01%";0.00%';

/**
 * Weights (fractions) as one-decimal percentages whose printed figures add up
 * to the printed total. Rounding each alone can leave a column at 99.9% or
 * 100.1%, so the spare tenths go to the rows that lost most to rounding down.
 * Cash is rounded on its own, so it reads the same on every card it appears on.
 */
export function roundedShares(slices: Array<Pick<AllocationSlice, 'key' | 'weight'>>): number[] {
  const tenths = slices.map((s) => s.weight * 1000);
  const shares = tenths.map((t, i) => (slices[i].key === 'Cash' ? Math.round(t) : Math.floor(t)));
  const spare = Math.round(tenths.reduce((s, t) => s + t, 0)) - shares.reduce((s, t) => s + t, 0);
  tenths
    .map((t, i) => ({ i, lost: t - shares[i] }))
    .filter(({ i }) => slices[i].key !== 'Cash')
    .sort((a, b) => b.lost - a.lost)
    .slice(0, spare)
    .forEach(({ i }) => (shares[i] += 1));
  return shares.map((t) => t / 10);
}

/**
 * Country allocation of a US book. Everything in it is bought on a US
 * exchange, so every stock and ETF counts as United States, including funds
 * that invest abroad or in commodities (user decision 2027-01-02).
 */
export function usCountryAllocation(book: { holdingsValue: number; cash: number }): AllocationSlice[] {
  const total = book.holdingsValue + book.cash;
  return [
    { key: 'United States', value: book.holdingsValue },
    { key: 'Cash', value: book.cash },
  ]
    .filter((s) => s.value > 0)
    .map((s) => ({ ...s, weight: s.value / total }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Each row's allocation, 0–100, in the rows' own order: against its asset
 * class ('sleeve') or against the whole (`'total'`), with `cash` counted in
 * the Cash sleeve and in the whole. When `rows` are only part of the portfolio
 * (an Asset View), pass its total AUM as `aum`: "% of total" divides by that.
 */
export function weightsByBasis<T>(
  rows: T[],
  pick: (row: T) => { assetClass: AssetClass; value: number },
  cash: number,
  basis: AllocationBasis,
  aum?: number,
): number[] {
  const sleeves = classValues(rows, pick, cash);
  const whole = aum ?? totalOf(sleeves);
  return rows.map((row) => {
    const { assetClass, value } = pick(row);
    return basis === 'sleeve' ? shareOf(value, sleeves[assetClass]) : shareOf(value, whole);
  });
}

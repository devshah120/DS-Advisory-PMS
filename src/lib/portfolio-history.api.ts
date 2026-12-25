import { apiClient } from './api';
import type { XirrGap } from './returnBasis';
import { AllocationSlice } from '@/types';
import { AssetScope, scopeParams, scopePositions } from './asset-class';

/**
 * The period-return engine's contract with the frontend, and the one the
 * Performance page is built on.
 *
 * It answers "what did this book return over THIS window, money-weighted,
 * against the index over the same window" for any period on the client's
 * reporting calendar — plus "what did the portfolio look like on the date that
 * window ends".
 *
 * Both this and performance.api.ts now solve XIRR, and deliberately so: the
 * page used to show a money-weighted since-inception figure beside a naive
 * (close−open)/open period figure, which meant a mid-period deposit inflated
 * the period number while the benchmark beside it stayed flow-adjusted. Same
 * method on both sides is what makes the alpha on this page mean anything.
 * performance.api.ts remains the since-inception sheet; this is every other
 * window.
 */

export interface HistoricalPosition {
  ticker: string;
  /** The scheme name, on a mutual fund (its ticker is an ISIN). */
  name?: string;
  quantity: number;
  averageCost: number;
  closingPrice: number;
  marketValue: number;
  costBasisTotal: number;
  unrealizedGain: number;
  sector: string;
  industry: string;
  country: string;
  weight: number;
}

export interface Allocation {
  slices: AllocationSlice[];
  denominator: 'TOTAL_ASSETS' | 'SECURITIES_ONLY';
  unclassifiedWeight: number;
}

/**
 * The response for "portfolio as of date X". `source` says whether a stored
 * daily/quarter-end snapshot answered it or a live replay had to — shown as
 * a small provenance note in the UI, not hidden, even though the numbers
 * themselves are meant to be indistinguishable either way.
 */
export interface PortfolioAsOf {
  clientId: string;
  asOfDate: string;
  baselineDate: string;
  /** Floored at zero — the engine never reports a negative buying-power balance. */
  cash: number;
  /**
   * How far below zero the replayed cash went before being floored, or 0. Non-zero
   * means the ledger has a genuine gap worth surfacing rather than hiding inside
   * the weights.
   */
  cashShortfall: number;
  holdingsValue: number;
  portfolioValue: number;
  totalCost: number;
  unrealizedGain: number;
  realizedGain: number;
  positions: HistoricalPosition[];
  sectorAllocation: Allocation;
  countryAllocation: Allocation;
  assetAllocation: Allocation;
  source: 'snapshot' | 'reconstruction';
}

/**
 * Any code the backend's `resolvePeriod` accepts: 'INCEPTION', the rolling
 * windows ('QTD' | 'FYTD' | 'CYTD' | 'MTD'), 'CUSTOM', or a named period like
 * 'Q2-FY27' / 'FY27'. A string rather than a closed union because the codes are
 * generated from the market's calendar — the selectable list comes from
 * `periods()` below, not from this type.
 */
export type PerformancePeriod = string;

/** One entry in the period dropdown. */
export interface PeriodOption {
  code: string;
  label: string;
  /** The concrete window, e.g. "01 Jul 2026 → today". Rendered beside the label. */
  hint: string;
  /** The optgroup this option belongs under. */
  group: 'Current' | 'Quarters' | 'Years' | 'Custom';
  /**
   * The earliest date THIS client's windows may open on, `YYYY-MM-DD` — their
   * own mandate start, not a house-wide constant. Identical on every option;
   * see availablePeriods on the server for why it is carried per-row.
   */
  inceptionIso: string;
}

/**
 * The index over the SAME window, same unit-purchase construction as the
 * Current tab's Alpha card (PerformanceService.benchmark() /
 * benchmarkXirr()) — not a plain point-to-point index return. `interim` is
 * the figure comparable to the client's own return for the window; `xirr`
 * is its annualized form, kept for reference the same way the Current tab
 * keeps both.
 */
export interface BenchmarkWindowResult {
  code: string;
  name: string;
  xirr: number | null;
  interim: number | null;
  reason?: string;
}

export interface PeriodReturn {
  period: PerformancePeriod;
  /** Human label for the window, e.g. "Q2 FY27". */
  label: string;
  from: string;
  to: string;
  /** True when `from` was pulled forward to the 30-June-2026 inception. */
  clampedToInception: boolean;
  /** Where the window would have opened without that clamp. */
  nominalFrom?: string;
  /** Days lost to the clamp — 0 when the window is whole. */
  daysClamped: number;
  /** True when the period has not closed yet, so `to` is today. */
  openPeriod: boolean;
  /** Calendar length of the measured window. */
  periodDays: number;

  openingValue: number;
  closingValue: number;
  /** Net external money added during the window (deposits − withdrawals). */
  netFlows: number;

  /**
   * THE headline: money-weighted (XIRR) return over the window, de-annualized
   * to the window's length. Flow-adjusted, so a mid-period deposit counts as
   * capital arriving rather than as performance.
   */
  returnPct: number | null;
  /** The same rate annualized. Null on windows under 30 days. */
  annualizedReturnPct: number | null;
  /** Why `annualizedReturnPct` is null: under 30 days of history, or an incomplete ledger. */
  xirrNote?: string | null;
  xirrGap?: XirrGap | null;
  /** The day the account's money arrived. Null while it holds nothing. */
  fundedOn?: string | null;
  /** Why the solver found no rate, when it didn't. */
  returnReason?: string;
  /**
   * The naive (closing − opening) / opening figure. Ties to a custody
   * statement, but counts deposits as return — shown as a reconciliation line,
   * never as the headline.
   */
  simpleReturnPct: number | null;

  /** Null when the client has no benchmark configured. */
  benchmark: BenchmarkWindowResult | null;
  /** Portfolio − benchmark over this window, both money-weighted. */
  alpha: number | null;
  /** XIRR p.a. − benchmark XIRR p.a.; the headline alpha on windows of a year or more. */
  annualizedAlpha: number | null;
  /**
   * The client's own benchmark (stored, or the book default). Differs from
   * `benchmark.code` when the sheet is comparing against another index.
   */
  assignedBenchmarkCode: string | null;
  /**
   * The Asset View this window was measured on. Set by the sheet that loaded
   * it, so an export states which slice of the book its figures cover.
   */
  scope?: AssetScope;
}

export interface AutoSeedSummary {
  created: string[];
  skipped: string[];
  failed: Array<{ clientId: string; reason: string }>;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export const portfolioHistoryApi = {
  /** No baseline yet -> the backend 404s; callers should treat that as "not set up" rather than an error. */
  async asOf(clientId: string, date: Date): Promise<PortfolioAsOf> {
    const res = await apiClient
      .getClient()
      .get<PortfolioAsOf>(`/clients/${clientId}/portfolio-history/as-of/${iso(date)}`);
    return res.data;
  },

  /**
   * The selectable periods, generated by the backend from the CLIENT'S OWN
   * market calendar so the dropdown can never offer a window `resolvePeriod`
   * would reject — and so an Indian mandate is offered fiscal quarters
   * (Q2 FY27) rather than calendar ones.
   *
   * No `market` param is sent: the backend reads it off the client record,
   * which cannot go stale the way a param passed from a UI toggle can.
   */
  async periods(clientId: string): Promise<PeriodOption[]> {
    const res = await apiClient
      .getClient()
      .get<PeriodOption[]>(`/clients/${clientId}/portfolio-history/periods`);
    return res.data;
  },

  /** `period` is any code from `periods()` — 'QTD', 'FYTD', 'Q2-FY27', … */
  /**
   * `benchmark` compares against another index in the client's book for this
   * request only — nothing is saved. Omit it to use the client's own benchmark.
   */
  async periodReturn(
    clientId: string,
    period: PerformancePeriod,
    benchmark?: string,
    scope?: AssetScope,
  ): Promise<PeriodReturn> {
    const res = await apiClient
      .getClient()
      .get<PeriodReturn>(`/clients/${clientId}/portfolio-history/return`, {
        params: { period, ...(benchmark ? { benchmark } : {}), ...scopeParams(scope) },
      });
    return res.data;
  },

  async customReturn(
    clientId: string,
    from: Date,
    to: Date,
    benchmark?: string,
    scope?: AssetScope,
  ): Promise<PeriodReturn> {
    const res = await apiClient
      .getClient()
      .get<PeriodReturn>(`/clients/${clientId}/portfolio-history/return`, {
        params: { from: iso(from), to: iso(to), ...(benchmark ? { benchmark } : {}), ...scopeParams(scope) },
      });
    return res.data;
  },

  /**
   * Seeds a Legacy Portfolio Baseline for every client that doesn't have one
   * yet, from their current Holdings + the 30-June-2026 price close — no
   * hand-typed holdings required. Safe to call repeatedly: already-seeded
   * clients come back in `skipped`, never re-created.
   */
  async autoSeedBaselines(): Promise<AutoSeedSummary> {
    const res = await apiClient.getClient().post<AutoSeedSummary>('/clients/baselines/auto-seed');
    return res.data;
  },
};

/**
 * One sleeve of an as-of statement: its positions re-weighted against the
 * sleeve's own value, and the totals and allocations rebuilt from them. Cash
 * belongs to the whole book, so a sleeve carries none. 'ALL' is the input.
 */
export function scopeAsOf(ao: PortfolioAsOf, scope: AssetScope): PortfolioAsOf {
  if (scope === 'ALL') return ao;
  const positions = scopePositions(ao.positions, scope);
  const holdingsValue = positions.reduce((s, p) => s + p.marketValue, 0);
  const totalCost = positions.reduce((s, p) => s + p.costBasisTotal, 0);
  const allocate = (key: (p: HistoricalPosition) => string): Allocation => {
    const byKey = new Map<string, number>();
    for (const p of positions) byKey.set(key(p) || 'Unclassified', (byKey.get(key(p) || 'Unclassified') ?? 0) + p.marketValue);
    return {
      slices: [...byKey.entries()]
        .map(([k, value]) => ({ key: k, value, weight: holdingsValue > 0 ? value / holdingsValue : 0 }))
        .sort((a, b) => b.value - a.value),
      denominator: 'SECURITIES_ONLY',
      unclassifiedWeight: 0,
    };
  };
  return {
    ...ao,
    positions,
    cash: 0,
    cashShortfall: 0,
    holdingsValue,
    portfolioValue: holdingsValue,
    totalCost,
    unrealizedGain: holdingsValue - totalCost,
    sectorAllocation: allocate((p) =>
      // AMFI's category, without the group it repeats: "Equity Schemes - Flexi Cap Fund".
      scope === 'MF' ? (p.industry ?? '').replace(/^.*?\bschemes?\b.*? - /i, '') : p.sector,
    ),
    countryAllocation: allocate((p) => p.country),
    assetAllocation: allocate(() => (scope === 'MF' ? 'Mutual Funds' : 'Equities')),
  };
}

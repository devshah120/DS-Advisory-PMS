import { apiClient } from './api';
import type { AllocationSlice, ClientMover, HoldingMover, MarketQuote, TopHolding } from '@/types';
import type { BaseCurrency, Market } from './market-scope';
import type { PeriodOption, PerformancePeriod } from './portfolio-history.api';
import type { FamilyMemberPerformance, FamilyPeriodReturn } from './family-performance.api';
import { AssetScope, scopeParams } from './asset-class';

/**
 * The Global Consolidated view: both books in one base currency.
 *
 * Every figure is the single-book engine's own, converted on the server at
 * the USD/INR spot rate (Yahoo USDINR=X, live today). The SBI TT buying card
 * is the TAX rate and is not used here.
 */

export interface FxSpot {
  pair: 'USDINR';
  /** Rupees per dollar. */
  rate: number;
  rateDate: string;
  status: 'live' | 'close' | 'stale';
  source: string;
}

/** `book` = every account the login can open; or one household / one account. */
export type ConsolidatedSubject = 'book' | `family:${string}` | `client:${string}`;

export interface BookSplit {
  market: Market;
  currency: string;
  /** One unit of `currency` in the base currency. */
  factor: number;
  accounts: number;
  holdings?: number;
  marketValue: number;
  cash: number;
  portfolioValue: number;
  marketValueBase: number;
  cashBase: number;
  portfolioValueBase: number;
  /** Share of the consolidated portfolio, 0–1. */
  weight: number;
}

type InBook<T> = T & { market: Market; currency: string };

export interface ConsolidatedOverview {
  view: 'GLOBAL';
  baseCurrency: BaseCurrency;
  currency: BaseCurrency;
  fx: FxSpot;
  /** Holdings plus cash. Read it through `overviewAum` (lib/allocation.ts). */
  totalAUM: number;
  /** The securities alone. Absent from an API whose totalAUM left cash out. */
  holdingsValue?: number;
  totalCash: number;
  numClients: number;
  numHoldings: number;
  books: BookSplit[];
  /** Prices stay in each security's own `currency`; marketValue is in the base. */
  topGainers: InBook<HoldingMover>[];
  topLosers: InBook<HoldingMover>[];
  sectorAllocation: AllocationSlice[];
  topHoldings: InBook<TopHolding & { nativeMarketValue: number }>[];
  clientMovers: InBook<ClientMover>[];
}

export interface ConsolidatedPosition {
  key: string;
  ticker: string;
  displayTicker: string;
  company: string;
  sector: string;
  industry: string;
  assetCategory: string | null;
  instrumentType: string | null;
  market: Market;
  /** The security's own currency; quantity, prices, value and P&L below are in it. */
  currency: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  realizedPnL: number;
  /** In the base currency, at today's spot rate. */
  marketValueBase: number;
  unrealizedPnLBase: number;
  accounts: number;
  priceFetchFailed: boolean;
  holders: Array<{ clientId: string; clientName: string; quantity: number; marketValue: number; marketValueBase: number }>;
}

export interface ConsolidatedHoldings {
  baseCurrency: BaseCurrency;
  currency: BaseCurrency;
  fx: FxSpot;
  subject: { kind: 'book' | 'family' | 'client'; id: string | null; name: string };
  accounts: Array<{ id: string; name: string; market: Market; currency: string; cash: number; cashBase: number }>;
  books: BookSplit[];
  positions: ConsolidatedPosition[];
  totals: { marketValue: number; cash: number; portfolioValue: number; unrealizedPnL: number };
}

export interface WindowReturn {
  returnPct: number | null;
  annualizedReturnPct: number | null;
  reason?: string;
}

export interface ConsolidatedMember extends FamilyMemberPerformance {
  currency: string;
  local: {
    openingValue: number;
    closingValue: number;
    netFlows: number;
    gain: number;
    returnPct: number | null;
    annualizedReturnPct: number | null;
  };
}

/** The household sheet's shape (so its headline components render it) plus the currency split. */
export interface ConsolidatedPeriodReturn extends Omit<FamilyPeriodReturn, 'members'> {
  subjectKind: 'book' | 'family' | 'client';
  baseCurrency: BaseCurrency;
  members: ConsolidatedMember[];
  currencyAttribution: {
    assetReturnPct: number | null;
    assetAnnualizedReturnPct: number | null;
    /** Total − asset, percentage points. */
    fxEffectPct: number | null;
    fxEffectAnnualizedPct: number | null;
    gain: number;
    assetGain: number;
    fxGain: number;
  };
  fx: {
    pair: 'USDINR';
    source: string;
    opening: { rate: number; rateDate: string; status: string };
    closing: { rate: number; rateDate: string; status: string };
    /** + means the dollar strengthened against the rupee over the window. */
    usdChangePct: number | null;
  };
  books: Array<{
    market: Market;
    currency: string;
    accounts: number;
    openingValueLocal: number;
    closingValueLocal: number;
    openingValue: number;
    closingValue: number;
    netFlows: number;
    gain: number;
    weight: number;
    local: WindowReturn;
    base: WindowReturn;
  }>;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export const consolidatedApi = {
  async overview(base: BaseCurrency): Promise<ConsolidatedOverview> {
    const res = await apiClient.getClient().get<ConsolidatedOverview>('/consolidated/overview', { params: { base } });
    return res.data;
  },

  /** Both books' index strips, each quote in its own currency. */
  async marketOverview(): Promise<MarketQuote[]> {
    const res = await apiClient.getClient().get<MarketQuote[]>('/consolidated/market-overview');
    return res.data;
  },

  async holdings(base: BaseCurrency, subject: ConsolidatedSubject): Promise<ConsolidatedHoldings> {
    const res = await apiClient
      .getClient()
      .get<ConsolidatedHoldings>('/consolidated/holdings', { params: { base, subject } });
    return res.data;
  },

  async periods(base: BaseCurrency, subject: ConsolidatedSubject): Promise<PeriodOption[]> {
    const res = await apiClient
      .getClient()
      .get<PeriodOption[]>('/consolidated/performance/periods', { params: { base, subject } });
    return res.data;
  },

  async periodReturn(
    base: BaseCurrency,
    subject: ConsolidatedSubject,
    window: { period: PerformancePeriod } | { from: Date; to: Date },
    benchmark?: string,
    scope?: AssetScope,
  ): Promise<ConsolidatedPeriodReturn> {
    const params =
      'period' in window ? { period: window.period } : { from: iso(window.from), to: iso(window.to) };
    const res = await apiClient.getClient().get<ConsolidatedPeriodReturn>('/consolidated/performance/return', {
      params: { base, subject, ...params, ...(benchmark ? { benchmark } : {}), ...scopeParams(scope) },
    });
    return res.data;
  },
};

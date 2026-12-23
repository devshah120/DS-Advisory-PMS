import type { Market } from './market-scope';
import type { ScanRow, UsScanRow } from './market-scanner.api';
import { CRORE } from './capBands';

/**
 * The Market Scanner's filters, shared by the page and its exports so a printed
 * list can never disagree with the one on screen. One set of rules for both
 * books; only the liquidity measure, the penny-stock line and the exchanges
 * differ: rupee turnover and ₹20 on NSE and BSE, dollar volume and $5 on NYSE
 * and Nasdaq.
 */

export type ScanTab = 'high' | 'low' | 'volume';
export type ScanScope = 'all' | 'held' | 'watchlist';
export type Lookback = 5 | 10 | 20;
/** A row of either market's scan. */
export type AnyScanRow = ScanRow | UsScanRow;

export interface ScanFilters {
  scope: ScanScope;
  exchange: 'all' | 'NSE' | 'BSE' | 'NYSE' | 'NASDAQ';
  kind: 'stocks' | 'etfs' | 'all';
  /** Rupee turnover on the Indian scan, dollar volume on the US scan; 0 is no minimum. */
  minTurnover: number;
  /** Leaves out shares closing under ₹20, or under $5 on the US scan. */
  skipPenny: boolean;
  /** 52-Week High: include shares closing within 5% of it. */
  nearHigh: boolean;
  lookback: Lookback;
  minMultiple: number;
}

export { CRORE };
export const PENNY_PRICE = 20;
export const MILLION = 1e6;
export const US_PENNY_PRICE = 5;

export const DEFAULT_FILTERS: ScanFilters = {
  scope: 'all',
  exchange: 'all',
  kind: 'stocks',
  minTurnover: 5 * CRORE,
  skipPenny: true,
  nearHigh: false,
  lookback: 10,
  minMultiple: 2,
};

export const US_DEFAULT_FILTERS: ScanFilters = { ...DEFAULT_FILTERS, minTurnover: 10 * MILLION };

export const defaultFiltersFor = (market: Market): ScanFilters =>
  market === 'US' ? US_DEFAULT_FILTERS : DEFAULT_FILTERS;

export const TAB_LABEL: Record<ScanTab, string> = {
  high: '52-Week High',
  low: '52-Week Low',
  volume: 'Volume Shockers',
};

export const isUsRow = (r: AnyScanRow): r is UsScanRow => 'dollarVolume' in r;

/** What the liquidity filter measures a row by, in its own currency. */
export const liquidityOf = (r: AnyScanRow): number => (isUsRow(r) ? r.dollarVolume : r.turnoverInr);

/** The symbol a row is known by: NSE/BSE symbol, or US ticker. */
export const symbolOf = (r: AnyScanRow): string => (isUsRow(r) ? r.ticker : r.symbol);

/** The chosen lookback applies to Volume Shockers; the other tabs always show 10 days. */
export const lookbackFor = (tab: ScanTab, f: ScanFilters): Lookback => (tab === 'volume' ? f.lookback : 10);

export function averageVolume(r: AnyScanRow, lookback: Lookback): number | null {
  return lookback === 5 ? r.avgVol5 : lookback === 10 ? r.avgVol10 : r.avgVol20;
}

export function volumeMultiple(r: AnyScanRow, lookback: Lookback): number | null {
  const avg = averageVolume(r, lookback);
  return avg ? r.volume / avg : null;
}

/** Heavy volume that buyers took home rather than traded out of, on a day the price rose. NSE only. */
export function isHighDelivery(r: ScanRow, lookback: Lookback): boolean {
  return (
    (volumeMultiple(r, lookback) ?? 0) >= 2 && (r.deliveryPct ?? 0) >= 50 && (r.dayChangePct ?? 0) > 0
  );
}

function onTab(r: AnyScanRow, tab: ScanTab, f: ScanFilters): boolean {
  if (tab === 'high') return r.isHigh || (f.nearHigh && r.pctFromHigh >= -5);
  if (tab === 'low') return r.isLow;
  return (volumeMultiple(r, f.lookback) ?? 0) >= f.minMultiple;
}

function inScope(r: AnyScanRow, f: ScanFilters): boolean {
  if (f.exchange !== 'all' && r.exchange !== f.exchange) return false;
  if (f.scope === 'held') return r.holders.length > 0;
  if (f.scope === 'watchlist') return r.onWatchlist;
  return true;
}

function passesNoiseFilters(r: AnyScanRow, f: ScanFilters): boolean {
  if (liquidityOf(r) < f.minTurnover) return false;
  if (f.skipPenny && r.close < (isUsRow(r) ? US_PENNY_PRICE : PENNY_PRICE)) return false;
  return f.kind === 'all' || (f.kind === 'etfs') === (r.kind === 'ETF');
}

/**
 * The rows for a tab, and how many more only the liquidity and type filters are
 * holding back. The page says so: a client's small-cap at a 52-week low must
 * not disappear without a word because it trades under ₹5 Cr a day.
 */
export function applyFilters<R extends AnyScanRow>(rows: R[], tab: ScanTab, f: ScanFilters): { rows: R[]; hidden: number } {
  const matching = rows.filter((r) => inScope(r, f) && onTab(r, tab, f));
  const kept = matching.filter((r) => passesNoiseFilters(r, f));
  return { rows: kept, hidden: matching.length - kept.length };
}

export function heldByLabel(r: AnyScanRow): string {
  if (r.holders.length) return `${r.holders.length} client${r.holders.length === 1 ? '' : 's'}`;
  return r.onWatchlist ? 'Watchlist' : '';
}

/** The filters in words, for an export's heading. No ₹: the PDF typeface has no glyph for it. */
export function describeFilters(tab: ScanTab, f: ScanFilters, market: Market = 'INDIA'): string {
  const us = market === 'US';
  const exchange = us
    ? f.exchange === 'NYSE'
      ? 'NYSE'
      : f.exchange === 'NASDAQ'
        ? 'NASDAQ'
        : 'NYSE and NASDAQ'
    : f.exchange === 'all'
      ? 'NSE and BSE'
      : f.exchange === 'BSE'
        ? 'BSE only'
        : 'NSE';
  return [
    f.scope === 'held' ? 'Held by clients' : f.scope === 'watchlist' ? 'In watchlist' : 'All market',
    exchange,
    f.kind === 'stocks' ? 'Stocks' : f.kind === 'etfs' ? 'ETFs' : 'Stocks and ETFs',
    ...(tab === 'high' && f.nearHigh ? ['Within 5% of the high'] : []),
    ...(tab === 'volume' ? [`At least ${f.minMultiple}x the ${f.lookback}-day average volume`] : []),
    ...(f.minTurnover
      ? [us ? `Dollar volume of at least $${f.minTurnover / MILLION}M` : `Turnover of at least ${f.minTurnover / CRORE} Cr`]
      : []),
    ...(f.skipPenny ? [us ? `Close of at least $${US_PENNY_PRICE}` : `Close of at least ${PENNY_PRICE}`] : []),
  ].join(', ');
}

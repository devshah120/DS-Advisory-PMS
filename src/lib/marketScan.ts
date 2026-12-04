import type { ScanRow } from './market-scanner.api';

/**
 * The Market Scanner's filters, shared by the page and its exports so a printed
 * list can never disagree with the one on screen.
 */

export type ScanTab = 'high' | 'low' | 'volume';
export type ScanScope = 'all' | 'held' | 'watchlist';
export type Lookback = 5 | 10 | 20;

export interface ScanFilters {
  scope: ScanScope;
  exchange: 'all' | 'NSE' | 'BSE';
  kind: 'stocks' | 'etfs' | 'all';
  /** In rupees; 0 is no minimum. */
  minTurnover: number;
  /** Leaves out shares closing under ₹20. */
  skipPenny: boolean;
  /** 52-Week High: include shares closing within 5% of it. */
  nearHigh: boolean;
  lookback: Lookback;
  minMultiple: number;
}

export const CRORE = 1e7;
export const PENNY_PRICE = 20;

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

export const TAB_LABEL: Record<ScanTab, string> = {
  high: '52-Week High',
  low: '52-Week Low',
  volume: 'Volume Shockers',
};

/** The chosen lookback applies to Volume Shockers; the other tabs always show 10 days. */
export const lookbackFor = (tab: ScanTab, f: ScanFilters): Lookback => (tab === 'volume' ? f.lookback : 10);

export function averageVolume(r: ScanRow, lookback: Lookback): number | null {
  return lookback === 5 ? r.avgVol5 : lookback === 10 ? r.avgVol10 : r.avgVol20;
}

export function volumeMultiple(r: ScanRow, lookback: Lookback): number | null {
  const avg = averageVolume(r, lookback);
  return avg ? r.volume / avg : null;
}

/** Heavy volume that buyers took home rather than traded out of, on a day the price rose. */
export function isHighDelivery(r: ScanRow, lookback: Lookback): boolean {
  return (
    (volumeMultiple(r, lookback) ?? 0) >= 2 && (r.deliveryPct ?? 0) >= 50 && (r.dayChangePct ?? 0) > 0
  );
}

function onTab(r: ScanRow, tab: ScanTab, f: ScanFilters): boolean {
  if (tab === 'high') return r.isHigh || (f.nearHigh && r.pctFromHigh >= -5);
  if (tab === 'low') return r.isLow;
  return (volumeMultiple(r, f.lookback) ?? 0) >= f.minMultiple;
}

function inScope(r: ScanRow, f: ScanFilters): boolean {
  if (f.exchange !== 'all' && r.exchange !== f.exchange) return false;
  if (f.scope === 'held') return r.holders.length > 0;
  if (f.scope === 'watchlist') return r.onWatchlist;
  return true;
}

function passesNoiseFilters(r: ScanRow, f: ScanFilters): boolean {
  if (r.turnoverInr < f.minTurnover) return false;
  if (f.skipPenny && r.close < PENNY_PRICE) return false;
  return f.kind === 'all' || (f.kind === 'etfs') === (r.kind === 'ETF');
}

/**
 * The rows for a tab, and how many more only the liquidity and type filters are
 * holding back. The page says so: a client's small-cap at a 52-week low must
 * not disappear without a word because it trades under ₹5 Cr a day.
 */
export function applyFilters(rows: ScanRow[], tab: ScanTab, f: ScanFilters): { rows: ScanRow[]; hidden: number } {
  const matching = rows.filter((r) => inScope(r, f) && onTab(r, tab, f));
  const kept = matching.filter((r) => passesNoiseFilters(r, f));
  return { rows: kept, hidden: matching.length - kept.length };
}

export function heldByLabel(r: ScanRow): string {
  if (r.holders.length) return `${r.holders.length} client${r.holders.length === 1 ? '' : 's'}`;
  return r.onWatchlist ? 'Watchlist' : '';
}

/** The filters in words, for an export's heading. No ₹: the PDF typeface has no glyph for it. */
export function describeFilters(tab: ScanTab, f: ScanFilters): string {
  return [
    f.scope === 'held' ? 'Held by clients' : f.scope === 'watchlist' ? 'In watchlist' : 'All market',
    f.exchange === 'all' ? 'NSE and BSE' : f.exchange === 'BSE' ? 'BSE only' : 'NSE',
    f.kind === 'stocks' ? 'Stocks' : f.kind === 'etfs' ? 'ETFs' : 'Stocks and ETFs',
    ...(tab === 'high' && f.nearHigh ? ['Within 5% of the high'] : []),
    ...(tab === 'volume' ? [`At least ${f.minMultiple}x the ${f.lookback}-day average volume`] : []),
    ...(f.minTurnover ? [`Turnover of at least ${f.minTurnover / CRORE} Cr`] : []),
    ...(f.skipPenny ? [`Close of at least ${PENNY_PRICE}`] : []),
  ].join(', ');
}

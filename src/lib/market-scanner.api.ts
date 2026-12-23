import { apiClient } from './api';
import type { Market } from './market-scope';

export interface ScanHolder {
  clientId: string;
  clientName: string;
  /** The symbol the position is booked under. */
  ticker: string;
  quantity: number;
}

/** One stock in the last session, its history restated for any split in the window. */
export interface ScanRow {
  isin: string;
  symbol: string;
  /** As the rest of the app holds it: RELIANCE.NS, AIMTRON-SM.NS, INDOSMC.BO. */
  ticker: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  series: string;
  kind: 'STOCK' | 'ETF';
  /** The symbol BSE lists it under; null when it is not on BSE. */
  bseSymbol: string | null;
  /** Null for an ETF, or when unknown. A scan stored before the field existed omits it. */
  marketCapInr?: number | null;
  close: number;
  dayChangePct: number | null;
  high52: number;
  high52Date: string;
  low52: number;
  low52Date: string;
  isHigh: boolean;
  isLow: boolean;
  /** Zero at the high, negative below it. */
  pctFromHigh: number;
  pctFromLow: number;
  volume: number;
  avgVol5: number | null;
  avgVol10: number | null;
  avgVol20: number | null;
  turnoverInr: number;
  deliveryPct: number | null;
  sessions: number;
  adjustment: { date: string; label: string } | null;
  holders: ScanHolder[];
  onWatchlist: boolean;
}

export interface ScanView {
  /** Null until the first scan has run. */
  asOf: string | null;
  computedAt: string | null;
  sessions: number;
  windowSessions: number;
  /** Trading days whose files could not be fetched. */
  missing: string[];
  universe: { nse: number; bse: number };
  rows: ScanRow[];
}

/** One NYSE or Nasdaq stock in the last US session, from Yahoo's split-restated bars. */
export interface UsScanRow {
  /** As Yahoo and the rest of the app spell it: AAPL, BRK-B. */
  ticker: string;
  name: string;
  exchange: 'NYSE' | 'NASDAQ' | 'CBOE';
  /** Yahoo's exchange name (NasdaqGS, NYSEArca), which TradingView's prefix is worked out from. */
  listing: string;
  kind: 'STOCK' | 'ETF';
  sector: string | null;
  close: number;
  dayChangePct: number | null;
  high52: number;
  high52Date: string;
  low52: number;
  low52Date: string;
  isHigh: boolean;
  isLow: boolean;
  pctFromHigh: number;
  pctFromLow: number;
  volume: number;
  avgVol5: number | null;
  avgVol10: number | null;
  avgVol20: number | null;
  /** Close × volume, in dollars. */
  dollarVolume: number;
  sessions: number;
  adjustment: { date: string; label: string } | null;
  holders: ScanHolder[];
  onWatchlist: boolean;
}

export interface UsScanView {
  market: 'US';
  asOf: string | null;
  computedAt: string | null;
  sessions: number;
  windowSessions: number;
  /** Tickers Yahoo could not supply on the last refresh. */
  missing: string[];
  universe: { nyse: number; nasdaq: number; cboe: number };
  rows: UsScanRow[];
}

export interface ScanRefreshStatus {
  running: boolean;
  phase: 'prices' | 'actions' | 'scan' | null;
  loaded: number;
  toLoad: number;
  finishedAt: string | null;
  asOf: string | null;
  error: string | null;
}

/** The scanner's own spelling of the book: the API takes US or IN. */
const param = (market: Market) => ({ market: market === 'US' ? 'US' : 'IN' });

export const marketScannerApi = {
  /**
   * The last completed scan of the book's market, with the signed-in user's
   * own clients and watchlist attached: NSE and BSE for India, NYSE and Nasdaq
   * for the US.
   */
  async view(market: Market): Promise<ScanView | UsScanView> {
    return (await apiClient.getClient().get<ScanView | UsScanView>('/market-scanner', { params: param(market) })).data;
  },

  /** Starts a refresh of that market in the background, or joins the one running. Poll `refreshStatus`. */
  async refresh(market: Market): Promise<ScanRefreshStatus> {
    // No body: `null` would go out as the JSON text "null", which the API's
    // strict JSON parser refuses with a 400 before the route is reached.
    return (await apiClient.getClient().post<ScanRefreshStatus>('/market-scanner/refresh', undefined, { params: param(market) })).data;
  },

  async refreshStatus(market: Market): Promise<ScanRefreshStatus> {
    return (await apiClient.getClient().get<ScanRefreshStatus>('/market-scanner/refresh', { params: param(market) })).data;
  },
};

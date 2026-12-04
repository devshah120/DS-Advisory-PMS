import { apiClient } from './api';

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

export interface ScanRefreshStatus {
  running: boolean;
  phase: 'prices' | 'actions' | 'scan' | null;
  loaded: number;
  toLoad: number;
  finishedAt: string | null;
  asOf: string | null;
  error: string | null;
}

export const marketScannerApi = {
  /** The last completed scan, with the signed-in user's own clients and watchlist attached. */
  async view(): Promise<ScanView> {
    return (await apiClient.getClient().get<ScanView>('/market-scanner')).data;
  },

  /** Starts a refresh in the background, or joins the one running. Poll `refreshStatus`. */
  async refresh(): Promise<ScanRefreshStatus> {
    return (await apiClient.getClient().post<ScanRefreshStatus>('/market-scanner/refresh')).data;
  },

  async refreshStatus(): Promise<ScanRefreshStatus> {
    return (await apiClient.getClient().get<ScanRefreshStatus>('/market-scanner/refresh')).data;
  },
};

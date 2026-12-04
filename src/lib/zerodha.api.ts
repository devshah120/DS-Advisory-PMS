import { API_BASE_URL, apiClient } from './api';
import { prepareStatement } from '@/services/reconciliationEngine';
import type { StatementFile } from './statementFile';

/** Mirrors DS-Advisory-PMS-API/src/broker/zerodha. */

export interface ZerodhaConnection {
  configured: boolean;
  zerodhaUserId: string | null;
  apiKey: string | null;
  /** Zerodha ends every login at 6 AM. */
  loggedIn: boolean;
  autoBook: boolean;
  lastLoginAt: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
}

export interface ZerodhaClientRow {
  clientId: string;
  clientName: string;
  usesZerodha: boolean;
  connection: ZerodhaConnection;
  check: { asOf: string; matched: number; mismatched: number; unexplained: number } | null;
}

export type ZerodhaTradeStatus =
  | 'ON_LEDGER'
  | 'READY'
  | 'MARKET_OPEN'
  | 'NEEDS_SYMBOL'
  | 'DIFFERS'
  | 'POSSIBLE_DUPLICATE'
  | 'INTRADAY'
  | 'BLOCKED'
  | 'IGNORED';

export interface ZerodhaTrade {
  key: string;
  day: string;
  side: 'BUY' | 'SELL';
  ticker: string | null;
  symbol: string;
  quantity: number;
  price: number;
  amount: number;
  status: ZerodhaTradeStatus;
  note: string | null;
  lastError: string | null;
}

export interface ZerodhaCheckRow {
  symbol: string;
  isin: string | null;
  company: string;
  zerodha: number;
  ggc: number;
  diff: number;
  value: number | null;
  status: 'MATCHED' | 'QUANTITY' | 'ONLY_ZERODHA' | 'ONLY_GGC';
  explainedByTrades: boolean;
  pledged: number;
}

export interface ZerodhaReport {
  asOf: string;
  checkedAt: string;
  rows: ZerodhaCheckRow[];
  matched: number;
  mismatched: number;
  unexplained: number;
  ggcValue: number;
  zerodhaValue: number;
  fundsElsewhere: number;
}

export interface ZerodhaSnapshot {
  asOf: string;
  takenAt: string;
  cash: number | null;
  holdings: Array<{
    symbol: string;
    isin: string | null;
    name: string | null;
    quantity: number;
    avgPrice: number | null;
    price: number | null;
  }>;
}

export interface ZerodhaDetail {
  clientId: string;
  clientName: string;
  connection: ZerodhaConnection;
  loginUrl: string | null;
  trades: ZerodhaTrade[];
  report: ZerodhaReport | null;
  snapshot: ZerodhaSnapshot | null;
}

export interface TradebookResult {
  read: number;
  added: number;
  alreadyRead: number;
  beforeOpening: number;
  otherSegments: number;
  unreadable: number[];
  detail: ZerodhaDetail;
}

export interface BookResult {
  booked: number;
  skipped: number;
  failed: Array<{ key: string; symbol: string; error: string }>;
  detail: ZerodhaDetail;
}

/** What the Kite app's Redirect URL must be set to: a full address, even when the API shares the site's. */
export const zerodhaRedirectUrl = () =>
  new URL(`${API_BASE_URL}/broker/zerodha-callback`, window.location.origin).toString();

/** Reading an account, or pricing a long tradebook, takes longer than a page load. */
const SLOW = { timeout: 180_000 };
const at = (clientId: string, path = '') => `/broker/zerodha/${clientId}${path}`;
const http = () => apiClient.getClient();

export const zerodhaApi = {
  overview: async () => (await http().get<ZerodhaClientRow[]>('/broker/zerodha')).data,
  detail: async (id: string) => (await http().get<ZerodhaDetail>(at(id))).data,
  save: async (id: string, input: { zerodhaUserId: string; apiKey: string; apiSecret?: string }) =>
    (await http().put<ZerodhaDetail>(at(id), input)).data,
  disconnect: async (id: string) => (await http().delete<ZerodhaDetail>(at(id))).data,
  setAutoBook: async (id: string, autoBook: boolean) =>
    (await http().put<ZerodhaDetail>(at(id, '/auto-book'), { autoBook })).data,
  sync: async (id: string) => (await http().post<ZerodhaDetail>(at(id, '/sync'), {}, SLOW)).data,
  recheck: async (id: string) => (await http().post<ZerodhaDetail>(at(id, '/recheck'), {}, SLOW)).data,
  book: async (id: string, keys: string[]) => (await http().post<BookResult>(at(id, '/book'), { keys }, SLOW)).data,
  ignore: async (id: string, keys: string[], ignored: boolean) =>
    (await http().post<ZerodhaDetail>(at(id, '/ignore'), { keys, ignored }, SLOW)).data,
  setSymbol: async (id: string, key: string, symbol: string) =>
    (await http().post<ZerodhaDetail>(at(id, '/symbol'), { key, symbol }, SLOW)).data,
  tradebook: async (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return (
      await http().post<TradebookResult>(at(id, '/tradebook'), form, {
        ...SLOW,
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ).data;
  },
};

/** The last reading as a statement, so the Reconcile page treats it like an uploaded file. */
export function snapshotStatement(detail: ZerodhaDetail): StatementFile | null {
  const s = detail.snapshot;
  if (!s) return null;
  const text = (v: number | null) => (v === null ? '' : String(v));
  return {
    fileName: `Zerodha ${detail.connection.zerodhaUserId ?? ''} ${s.asOf}`.replace(/\s+/g, ' '),
    table: prepareStatement([
      ['ISIN', 'Symbol', 'Name', 'Quantity', 'Average Price', 'Last Price'],
      ...s.holdings.map((h) => [h.isin ?? '', h.symbol, h.name ?? '', text(h.quantity), text(h.avgPrice), text(h.price)]),
    ]),
  };
}

export function zerodhaError(err: any): string {
  const raw = err?.response?.data?.message ?? err?.message ?? 'Something went wrong';
  return Array.isArray(raw) ? raw.join(' ') : String(raw);
}

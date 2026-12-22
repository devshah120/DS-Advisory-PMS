import { apiClient } from './api';
import type { Market } from './market-scope';

/** One open position in the Orbit360 book, replayed to the reconciliation date. */
export interface ReconciliationBookPosition {
  ticker: string;
  displayTicker: string;
  company: string;
  /** From NSE's masters (India) or InstrumentProfile (US); null when neither knows it. */
  isin: string | null;
  quantity: number;
  closingPrice: number;
  priceDate: string | null;
  priceStatus: 'live' | 'close' | 'stale' | 'missing' | 'unlisted';
  marketValue: number;
}

/** The server's half of a reconciliation. See ReconciliationService.context. */
export interface ReconciliationContext {
  clientId: string;
  clientName: string;
  market: Market;
  currency: string;
  /** YYYY-MM-DD */
  asOfDate: string;
  positions: ReconciliationBookPosition[];
  /** What the Holdings page shows today, by ticker. */
  storedQuantities: Record<string, number>;
  symbolByIsin: Record<string, string>;
  symbolByTicker: Record<string, string>;
  quotes: Record<string, { price: number | null; company: string }>;
  priceExceptions: Array<{
    ticker: string;
    displayTicker: string;
    priceDate: string | null;
    priceStatus: 'stale' | 'missing' | 'unlisted';
  }>;
}

export interface ReconciliationTradeInput {
  side: 'BUY' | 'SELL';
  symbol: string;
  quantity: number;
  /** Total consideration: paid on a BUY, received on a SELL. */
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  reference?: string;
}

export interface ReconciliationAdjustmentInput {
  symbol: string;
  /** Shares received; always positive. */
  quantity: number;
  /** YYYY-MM-DD */
  date: string;
  description?: string;
  reference?: string;
}

export const reconciliationApi = {
  /**
   * The Orbit360 book at the close of `date`, plus the server's mapping of the
   * statement's ISINs and tickers. Only the identifiers are sent; the
   * statement itself stays in the browser.
   */
  async context(
    clientId: string,
    input: { date: string; isins: string[]; symbols: string[] },
  ): Promise<ReconciliationContext> {
    const res = await apiClient
      .getClient()
      .post<ReconciliationContext>(`/reconciliation/client/${clientId}/context`, input);
    return res.data;
  },

  /** Books a missing BUY/SELL. Moves the ledger and the Holding together. */
  async recordTrade(clientId: string, input: ReconciliationTradeInput): Promise<void> {
    await apiClient.getClient().post(`/reconciliation/client/${clientId}/trade`, input);
  },

  /** Books shares received at no cost (bonus, allotment) as a BONUS row. */
  async recordAdjustment(clientId: string, input: ReconciliationAdjustmentInput): Promise<void> {
    await apiClient.getClient().post(`/reconciliation/client/${clientId}/adjustment`, input);
  },
};

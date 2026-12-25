import { apiClient } from './api';
import type { Market } from './market-scope';

/** What an account, or a whole book, is worth: unrounded, in the book's currency. */
export interface Valuation {
  /** Quantity × live price, summed. */
  investedMarketValue: number;
  cash: number;
  /** Invested market value + cash. */
  totalAum: number;
  costBasis: number;
  unrealizedPnl: number;
}

export interface PortfolioSummary extends Valuation {
  market: Market;
  currency: string;
  /** When the prices were taken; every screen inside one quote window shares it. */
  pricedAt: string;
  accounts: ({ clientId: string; clientName: string } & Valuation)[];
}

export const portfolioSummaryApi = {
  /** The one source of Total AUM for the Dashboard, Holdings and Clients pages. */
  async get(market: Market): Promise<PortfolioSummary> {
    const res = await apiClient.getClient().get<PortfolioSummary>('/portfolio/summary', { params: { market } });
    return res.data;
  },
};

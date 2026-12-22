import { apiClient } from './api';
import type { PricingMode } from '@/types';

/**
 * The security master behind the Edit Security dialog: name, asset class,
 * sector, Cap/Type and pricing for one SYMBOL. A save reaches every account
 * holding it, and marks the record as a person's so automated syncs (the
 * sector classifier, OpenFIGI, the provider refresh) never overwrite it.
 */

export interface SecurityMaster {
  symbol: string;
  company: string;
  assetCategory: string | null;
  sector: string;
  industry: string;
  instrumentType: string | null;
  pricingMode: PricingMode;
  manualPrice: number | null;
  manualPriceSetAt: string | null;
  /** A CUSIP: always valued at par; no market or manual price is offered. */
  parOnly?: boolean;
  isManualOverride: boolean;
  figi: string | null;
  figiMarketSector: string | null;
  figiSecurityType: string | null;
  /** Accounts in your book holding it — the reach of a save. */
  holderCount: number;
}

export interface SecurityOptions {
  /** The firm's sectors, then custom ones already in use. */
  sectors: string[];
  assetCategories: Array<{ value: string; label: string }>;
  instrumentTypes: string[];
  pricingModes: PricingMode[];
}

export interface SecurityUpdate {
  company: string;
  assetCategory: string;
  sector: string;
  /** Empty: band it from the live market cap. */
  instrumentType: string | null;
  pricingMode: PricingMode;
  /** Required for MANUAL_PRICE; 0 is a valid price (a written-off line). */
  manualPrice: number | null;
}

export interface ResolveReport {
  examined: number;
  resolved: Array<{
    symbol: string;
    name: string;
    sector: string | null;
    assetCategory: string | null;
    instrumentType: string | null;
    /** Empty when the name came from SEC EDGAR. */
    figi: string;
    source?: 'OPENFIGI' | 'EDGAR';
  }>;
  unresolved: string[];
  dryRun: boolean;
}

const path = (symbol: string) => `/securities/${encodeURIComponent(symbol)}`;

export const securityMasterApi = {
  async options(): Promise<SecurityOptions> {
    return (await apiClient.getClient().get<SecurityOptions>('/securities/options')).data;
  },

  async get(symbol: string): Promise<SecurityMaster> {
    return (await apiClient.getClient().get<SecurityMaster>(path(symbol))).data;
  },

  async update(symbol: string, input: SecurityUpdate): Promise<SecurityMaster & { holdingsUpdated: number }> {
    return (await apiClient.getClient().put(path(symbol), input)).data;
  },

  /** A name from OpenFIGI, or SEC EDGAR for a CUSIP, for the dialog to offer. Saves nothing. */
  async suggestName(
    symbol: string,
  ): Promise<{ name: string | null; source: 'OPENFIGI' | 'EDGAR' | null; lastFiled?: string | null }> {
    return (
      await apiClient.getClient().get(`${path(symbol)}/name-suggestion`, { timeout: 45_000 })
    ).data;
  },

  /** Ask OpenFIGI about every CUSIP/ISIN in the book still missing a name or sector. */
  async resolveIdentifiers(market?: string): Promise<ResolveReport> {
    return (
      await apiClient.getClient().post<ResolveReport>('/securities/resolve-identifiers', null, {
        params: market ? { market } : undefined,
        timeout: 120_000,
      })
    ).data;
  },
};

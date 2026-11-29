import { apiClient } from './api';
import type { Market } from './market-scope';

/** The Event Center demerger form. Tickers may be bare ('HEG'); the API adds the book's suffix. */
export interface DemergerInput {
  market: Market;
  parentTicker: string;
  parentCompany?: string;
  renamedParentTicker?: string;
  renamedParentCompany?: string;
  resultingTicker: string;
  resultingCompany?: string;
  /** YYYY-MM-DD. */
  recordDate: string;
  /** YYYY-MM-DD. */
  listingDate?: string;
  entitlementRatio: number;
  parentCostPct: number;
  resultingCostPct: number;
  /** Cash the scheme's trustee paid per fractional resulting share, once paid. */
  fractionCashPerShare?: number;
  /** YYYY-MM-DD. Defaults to the listing date. */
  fractionPaymentDate?: string;
  sourceUrl?: string;
  notes?: string;
}

export interface DemergerFinding {
  code: string;
  severity: 'ERROR' | 'WARNING';
  message: string;
  field?: string;
}

export interface DemergerLot {
  ticker: string;
  type: 'DEMERGER_COST_ADJUSTMENT' | 'DEMERGER_ALLOTMENT' | string;
  quantity: number;
  costBasis: number;
  /** YYYY-MM-DD — the ORIGINAL purchase date the lot's holding period runs from. */
  acquisitionDate: string | null;
}

export interface DemergerClientLine {
  clientId: string;
  clientName: string;
  /** READY / BLOCKED in a preview; APPLIED / REVERSED once booked. */
  status: string;
  parentShares: number;
  parentAverageCostBefore: number;
  parentAverageCostAfter: number;
  resultingShares: number;
  resultingAverageCost: number;
  note: string | null;
  lots: DemergerLot[];
}

export interface DemergerRecord {
  id: string;
  status: string;
  market: Market;
  parentSymbol: string;
  parentCompany: string | null;
  renamedParentSymbol: string | null;
  renamedParentCompany: string | null;
  parentSymbolAfter: string;
  resultingSymbol: string;
  resultingCompany: string | null;
  recordDate: string;
  listingDate: string | null;
  entitlementRatio: number;
  parentCostPct: number;
  resultingCostPct: number;
  fractionCashPerShare: number | null;
  fractionPaymentDate: string | null;
  sourceUrl: string | null;
  processingDate: string | null;
  notes: string | null;
  validation: DemergerFinding[];
  clients: DemergerClientLine[];
}

export interface DemergerPreview {
  valid: boolean;
  blocked: boolean;
  existingId: string | null;
  findings: DemergerFinding[];
  clients: DemergerClientLine[];
}

export interface DemergerRunResult {
  demerger: DemergerRecord;
  validation: { valid: boolean; findings: DemergerFinding[] };
  processing: { clientsProcessed: number; transactionsCreated: number } | null;
  error: string | null;
}

const http = () => apiClient.getClient();

export const demergersApi = {
  async list(market?: Market): Promise<DemergerRecord[]> {
    const res = await http().get<DemergerRecord[]>('/demergers', { params: market ? { market } : undefined });
    return res.data;
  },

  /** Nothing is written: findings plus every client's lots. */
  async preview(input: DemergerInput): Promise<DemergerPreview> {
    const res = await http().post<DemergerPreview>('/demergers/preview', input);
    return res.data;
  },

  /** Stores, validates and books across every client who held the parent on the record date. */
  async execute(input: DemergerInput): Promise<DemergerRunResult> {
    const res = await http().post<DemergerRunResult>('/demergers', { ...input, execute: true });
    return res.data;
  },

  /** Rolls the booking back and re-runs it on the corrected terms. */
  async amend(id: string, input: DemergerInput): Promise<DemergerRunResult> {
    const res = await http().put<DemergerRunResult>(`/demergers/${id}`, input);
    return res.data;
  },

  async rollback(id: string, reason?: string) {
    const res = await http().post<{ clientsReversed: number; transactionsDeleted: number; demerger: DemergerRecord }>(
      `/demergers/${id}/rollback`,
      { reason },
    );
    return res.data;
  },
};

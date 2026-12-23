import { apiClient } from './api';
import type { Market } from './market-scope';

/** Client half of the API's corporate-actions-hub. */

export type ActionType =
  | 'STOCK_SPLIT'
  | 'REVERSE_SPLIT'
  | 'BONUS_ISSUE'
  | 'STOCK_DIVIDEND'
  | 'DIVIDEND'
  | 'SPECIAL_DIVIDEND'
  | 'CASH_DISTRIBUTION'
  | 'RETURN_OF_CAPITAL'
  | 'DEMERGER'
  | 'SPIN_OFF'
  | 'MERGER'
  | 'ACQUISITION'
  | 'TICKER_CHANGE'
  | 'RIGHTS_ISSUE'
  | 'BUYBACK';

export type ActionStatus =
  | 'DETECTED'
  | 'PENDING_VALIDATION'
  | 'VALIDATED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'PROCESSING'
  | 'FAILED'
  | 'PROCESSED'
  | 'REJECTED'
  | 'CANCELLED';

export type Confidence = 'high' | 'medium' | 'needs_review';

/** The terms only some kinds of action have. Percentages are 0 to 100. */
export interface Terms {
  entitlementRatio?: number;
  resultingCostPct?: number;
  exchangeRatio?: number;
  cashPerShare?: number;
  cashCostPct?: number;
  subscriptionRatio?: number;
  subscriptionPrice?: number;
}

export interface HubEvent {
  id: string;
  symbol: string;
  company: string | null;
  market: Market;
  actionType: ActionType;
  status: ActionStatus;
  /** "Reliance 1:1 bonus", ready to show. */
  label: string;
  exDate: string | null;
  recordDate: string | null;
  paymentDate: string | null;
  effectiveDate: string;
  oldRatio: number | null;
  newRatio: number | null;
  ratioLabel: string | null;
  /** The new ratio side is shares added (a bonus), not the resulting count (a split). */
  additive: boolean;
  cashAmount: number | null;
  currency: string | null;
  newSymbol: string | null;
  newCompany: string | null;
  details: Terms & Record<string, unknown>;
  /** The exchange's own wording, when it came from a file. */
  purpose: string | null;
  sources: Array<{ source: string; tier: string | null; url: string | null; figures: Record<string, unknown> }>;
  sourceUrl: string | null;
  conflicts: Array<{ field: string; values: Array<{ source: string; value: unknown }> }>;
  hasConflict: boolean;
  confidence: Confidence;
  confidenceScore: number;
  reviewReason: string | null;
  problems: string[];
  notes: string | null;
}

export interface QueueEvent extends HubEvent {
  affectedClients: number;
  affectedShares: number;
  /** What the daily run will do with it. */
  plan: string;
}

export interface HistoryEvent extends HubEvent {
  appliedClients: number;
  /** Clients whose books it changed. The rest already had it. */
  changedClients: number;
  processedAt: string | null;
  closedReason: string | null;
}

export interface EventDetail extends HubEvent {
  clients: Array<{
    clientId: string;
    clientName: string;
    status: string;
    quantityBefore: number;
    quantityAfter: number;
    averageCostBefore: number;
    averageCostAfter: number;
    cash: number;
    currency: string;
    note: string | null;
    /** Ledger rows written. Zero when the client already had it. */
    rows: number;
  }>;
}

interface ApiUsage {
  used: number;
  lastCallAt: string | null;
  lastError: string | null;
  note: string | null;
  configured: boolean;
}

export type SyncScope = 'ALL' | 'US' | 'GLOBAL';

export interface SourceOutcome {
  source: string;
  checked: number;
  found: number;
  note: string | null;
}

export interface HubHealth {
  dailySync: boolean;
  massive: ApiUsage & { lastMinute: number; perMinute: number };
  eodhd: ApiUsage & { cap: number };
  alphaVantage: ApiUsage & { cap: number };
  sec: ApiUsage;
  csv: Record<'nse' | 'bse', { droppedAt: string | null; note: string | null }>;
  job: { scope: string; running: boolean; startedAt: string; finishedAt: string | null; outcomes: SourceOutcome[] } | null;
}

export interface FilingAlert {
  id: string;
  symbol: string;
  company: string | null;
  form: string;
  items: string[];
  filingDate: string;
  reportDate: string | null;
  description: string | null;
  url: string;
  note: string;
  /** False for an 8-K whose items never concern shares. */
  relevant: boolean;
  status: 'pending' | 'dismissed' | 'converted';
}

export interface CsvResult {
  exchange: string;
  totalRows: number;
  matched: number;
  created: number;
  merged: number;
  conflicts: number;
  errors: string[];
  meetings: number;
  beforeOpening: number;
  unreadable: Array<{ symbol: string; purpose: string; exDate: string | null }>;
  notHeld: Array<{ code: string; company: string | null; purpose: string; exDate: string | null }>;
  notHeldCount: number;
}

/** A reviewer's corrections. Null clears a date. */
export interface Edits {
  exDate?: string;
  recordDate?: string | null;
  paymentDate?: string | null;
  oldRatio?: number;
  newRatio?: number;
  cashAmount?: number;
  currency?: string;
  newSymbol?: string;
  newCompany?: string | null;
  details?: Terms;
}

export type Tier = 'COMPANY_IR' | 'REGULATORY_FILING' | 'EXCHANGE' | 'UNVERIFIED';

export interface ManualEvent extends Edits {
  actionType: ActionType;
  market: Market;
  symbol: string;
  company?: string;
  tier: Tier;
  sourceUrl?: string;
  filingId?: string;
}

export interface ApplyOptions {
  edits?: Edits;
  clientIds?: string[];
  withholdingPct?: Record<string, number>;
  elections?: Record<string, number>;
}

export interface ClientImpact {
  clientId: string;
  clientName: string;
  symbol: string;
  quantityBefore: number;
  quantityAfter: number;
  averageCostBefore: number;
  averageCostAfter: number;
  cashImpact: number;
  currency: string;
  entitledShares?: number;
  gross?: number;
  withheld?: number;
  withholdingPct?: number;
  received?: { symbol: string; quantity: number; averageCost: number };
  /** Something only a person can judge before including the client. */
  caution?: string;
  /** The client had this action and it was undone. */
  undone?: boolean;
  status: 'READY' | 'SKIPPED' | 'BLOCKED' | string;
  note?: string | null;
}

export interface ApplyPreview {
  ratioLabel: string | null;
  appliedClients: number;
  clients: ClientImpact[];
  warnings: string[];
}

export interface HubUndoCheck {
  clients: Array<{ clientId: string; clientName: string; rows: number }>;
  conflicts: string[];
  warnings: string[];
}

/** A split or bonus other clients already have, for a symbol in a holdings file. */
export interface ImportedSplit {
  id: string;
  symbol: string;
  label: string;
  ratioLabel: string | null;
  actionType: ActionType;
  exDate: string;
  /** Whether the file is dated late enough to have it in its quantities. Null when the date is unknown. */
  included: boolean | null;
}

export interface CatchUp {
  clientId: string;
  clientName: string;
  actions: Array<HubEvent & { impact: ClientImpact }>;
}

export interface CatchUpResult {
  id: string;
  label: string;
  applied: boolean;
  error: string | null;
}

const ROOT = '/corporate-actions-hub';
/** Applying to every client, or waiting on a provider's rate limit, can take a while. */
const SLOW = { timeout: 180_000 };

const get = async <T>(path: string, params?: object) => (await apiClient.getClient().get<T>(`${ROOT}${path}`, { params, ...SLOW })).data;
const post = async <T>(path: string, body: object = {}) => (await apiClient.getClient().post<T>(`${ROOT}${path}`, body, SLOW)).data;

export const caHubApi = {
  health: () => get<HubHealth>('/health'),
  queue: () => get<QueueEvent[]>('/queue'),
  history: () => get<HistoryEvent[]>('/history'),
  filings: (all: boolean) => get<FilingAlert[]>('/filings', all ? { all: 'true' } : undefined),
  detail: (id: string) => get<EventDetail>(`/${id}`),

  sync: (scope: SyncScope) => post<HubHealth['job']>('/sync', { scope }),
  syncTicker: (symbol: string) => post<{ symbol: string; outcomes: SourceOutcome[] }>('/sync/ticker', { symbol }),
  importCsv: (fileName: string, text: string) => post<CsvResult>('/csv', { fileName: fileName.slice(0, 200), text }),
  addEvent: (event: ManualEvent) => post<HubEvent & { alreadyKnown: boolean }>('/events', event),
  dismissFiling: (id: string) => post<{ id: string }>(`/filings/${encodeURIComponent(id)}/dismiss`),

  edit: async (id: string, edits: Edits) => (await apiClient.getClient().patch<HubEvent>(`${ROOT}/${id}`, edits)).data,
  approve: (id: string, edits?: Edits) => post<HubEvent>(`/${id}/approve`, { edits }),
  preview: (id: string, options: ApplyOptions) => post<ApplyPreview>(`/${id}/preview`, options),
  apply: (id: string, options: ApplyOptions) => post<{ clientsProcessed: number; transactionsCreated: number }>(`/${id}/apply`, options),
  crossCheck: (id: string) => post<{ confirmed: boolean; message: string }>(`/${id}/cross-check`),
  reject: (id: string, reason: string) => post<HubEvent>(`/${id}/reject`, { reason }),
  reopen: (id: string) => post<HubEvent>(`/${id}/reopen`),
  undoCheck: (id: string, clientIds?: string[]) => post<HubUndoCheck>(`/${id}/undo-check`, { clientIds }),
  undo: (id: string, clientIds?: string[]) => post<{ clients: number; rows: number }>(`/${id}/undo`, { clientIds }),

  importCheck: (symbols: string[], asOf: string) => post<ImportedSplit[]>('/import-check', { symbols, asOf }),
  catchUp: (clientId: string) => get<CatchUp>(`/catch-up/${clientId}`),
  applyCatchUp: (clientId: string, actionIds: string[]) => post<{ results: CatchUpResult[] }>('/catch-up', { clientId, actionIds }),
};

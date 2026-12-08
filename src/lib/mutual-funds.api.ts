import { apiClient } from './api';
import type { BulkImportSummary } from './holdings.api';

export type MfField =
  | 'scheme'
  | 'isin'
  | 'amfiCode'
  | 'folio'
  | 'units'
  | 'nav'
  | 'avgCost'
  | 'amount'
  | 'value'
  | 'date'
  | 'type';

export type ColumnMapping = Record<MfField, number | null>;

export type ImportMode = 'transactions' | 'holdings';

export interface SchemeOption {
  isin: string;
  schemeCode: string;
  name: string;
  nav: number | null;
  navDate: string | null;
  category: string;
  amc: string;
}

export interface MfPreviewRow {
  line: number;
  kind: 'TRANSACTION' | 'HOLDING';
  side: 'BUY' | 'SELL' | 'DIVIDEND' | 'REINVEST' | 'CHARGE' | 'REVERSAL' | 'IGNORE';
  rawType: string | null;
  date: string | null;
  schemeName: string;
  folio: string | null;
  isin: string | null;
  statementIsin: string | null;
  amfiCode: string | null;
  resolvedName: string | null;
  /** `nav`: the name left the plan open and the statement's value per unit settled it. */
  resolution: 'isin' | 'amfi-code' | 'name' | 'nav' | 'ambiguous' | 'unresolved';
  matchScore: number | null;
  alternatives: SchemeOption[];
  latestNav: number | null;
  category: string | null;
  units: number | null;
  nav: number | null;
  amount: number | null;
  charges: number;
  currentValue: number | null;
  issues: string[];
  notes: string[];
  include: boolean;
  seq: number;
  duplicate: 'imported' | 'manual' | 'held' | null;
}

export interface MfPreview {
  fileKind: 'pdf' | 'csv' | 'xlsx';
  tier: 'cas' | 'pdf-tables' | 'table';
  source: string | null;
  mode: ImportMode;
  investorName: string | null;
  statementPeriod: { from?: string; to?: string } | null;
  needsAsOfDate: boolean;
  suggestedAsOfDate: string | null;
  rows: MfPreviewRow[];
  warnings: string[];
  table: {
    label: string;
    headers: string[];
    sample: string[][];
    mapping: ColumnMapping;
    recognised: boolean;
    fields: { key: MfField; label: string }[];
  } | null;
}

export interface MfCommitRow {
  line: number;
  side: 'BUY' | 'SELL' | 'DIVIDEND' | 'REINVEST';
  isin: string;
  date: string;
  units: number;
  amount: number;
  charges?: number;
  folio?: string | null;
  seq?: number;
}

export const mutualFundsApi = {
  /**
   * Reads a statement and resolves its rows to AMFI schemes. Writes nothing.
   * The file is re-sent on every re-read (a new column mapping, a different
   * mode): the server keeps no copy of it between requests.
   */
  async preview(
    file: File,
    opts: { password?: string; mapping?: ColumnMapping; mode?: ImportMode; clientId?: string } = {},
  ): Promise<MfPreview> {
    const form = new FormData();
    form.append('file', file);
    if (opts.password) form.append('password', opts.password);
    if (opts.mapping) form.append('mapping', JSON.stringify(opts.mapping));
    if (opts.mode) form.append('mode', opts.mode);
    if (opts.clientId) form.append('clientId', opts.clientId);
    const res = await apiClient
      .getClient()
      .post<MfPreview>('/imports/mutual-funds/preview', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        // A detailed CAS with years of SIPs takes a while to parse.
        timeout: 120_000,
      });
    return res.data;
  },

  async commit(body: {
    clientId: string;
    mode: ImportMode;
    includeCharges: boolean;
    rows: MfCommitRow[];
  }): Promise<BulkImportSummary> {
    const res = await apiClient
      .getClient()
      .post<BulkImportSummary>('/imports/mutual-funds/commit', body, { timeout: 300_000 });
    return res.data;
  },

  async searchSchemes(q: string): Promise<SchemeOption[]> {
    const res = await apiClient.getClient().get<SchemeOption[]>('/imports/mutual-funds/schemes', { params: { q } });
    return res.data;
  },
};

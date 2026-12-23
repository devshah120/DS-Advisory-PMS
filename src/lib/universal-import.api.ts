import { apiClient } from './api';
import { bookingOrder } from './import/parse';
import type { ImportPreset, PresetInput } from './import/presets';
import type { NormalizedRow, UploadMode } from './import/types';
import type { Market } from './market-scope';

/** Client half of the API's imports/universal. The file is read in the browser and never sent. */

export type PreviewStatus = 'NEW' | 'DUPLICATE' | 'OPENING' | 'CHECK' | 'NOT_BOOKED' | 'NO_CLIENT';
export type SecurityStatus = 'HELD' | 'KNOWN' | 'CONFIRMED' | 'UNCHECKED' | 'NEEDS_LOOKUP' | 'UNRESOLVED';

export interface PreviewRow {
  key: string;
  clientId: string | null;
  securityKey: string | null;
  symbol: string | null;
  isin: string | null;
  company: string | null;
  security: SecurityStatus | null;
  status: PreviewStatus;
  reason: string | null;
  /** Ticked when the preview opens. */
  include: boolean;
  /** False when no tick can book it. */
  bookable: boolean;
  reference: string | null;
  fxRateToUsd: number | null;
}

export interface PreviewClient {
  id: string;
  name: string;
  broker: string;
  accountNumber: string;
  /** Holds nothing and has no ledger. */
  emptyBook: boolean;
}

export interface PreviewSecurity {
  key: string;
  symbol: string | null;
  name: string | null;
  status: SecurityStatus;
  note: string | null;
  alternatives: Array<{ symbol: string; name: string }>;
  rows: number;
}

export interface ImportPreview {
  previewedAt: string;
  currency: string;
  accounts: Array<{ identifier: string; clientId: string | null; rows: number }>;
  clients: PreviewClient[];
  securities: PreviewSecurity[];
  rows: PreviewRow[];
}

export interface PreviewRequest {
  mode: UploadMode;
  market: Market;
  /** Null when the file's account column decides. */
  clientId: string | null;
  accountMap: Record<string, string>;
  symbolOverrides: Record<string, string>;
  rows: NormalizedRow[];
}

export interface CommitRow {
  key: string;
  line: number;
  clientId: string;
  action: string;
  symbol: string | null;
  isin: string | null;
  quantity: number | null;
  amount: number | null;
  date: string;
  currency: string;
  fxRateToUsd: number | null;
  reference: string | null;
  note: string | null;
  /** The user ticked a row the preview had left unticked. */
  confirmed: boolean;
}

export interface CommitOutcome {
  key: string;
  line: number;
  status: 'imported' | 'skipped' | 'failed';
  error: string | null;
}

export interface CommitResult {
  imported: number;
  skipped: number;
  failed: number;
  outcomes: CommitOutcome[];
  /** Set when a request failed part-way. Rows without an outcome were not confirmed as booked. */
  stopped: string | null;
}

export type BatchStatus = 'open' | 'completed' | 'rolled_back';

export interface ImportCounts {
  /** Transactions written. */
  added: number;
  /** Holdings that did not exist before. */
  opened: number;
  updated: number;
  closed: number;
}

/** One past import, as Upload History lists it. */
export interface ImportBatch extends ImportCounts {
  id: string;
  shortId: string;
  uploadedAt: string;
  fileName: string;
  mode: UploadMode;
  clients: Array<{ id: string; name: string; broker: string; accountNumber: string }>;
  skipped: number;
  failed: number;
  status: BatchStatus;
  rolledBackAt: string | null;
  canUndo: boolean;
}

interface Position {
  quantity: number;
  averageCost: number;
}

export interface ImportChanges {
  /** False for an import made before change history was kept. */
  recorded: boolean;
  holdings: Array<{
    id: string;
    clientId: string;
    changeType: 'inserted' | 'updated' | 'closed';
    ticker: string;
    company: string;
    before: Position | null;
    after: Position;
  }>;
  transactions: Array<{
    id: string;
    clientId: string;
    type: string;
    ticker: string | null;
    company: string | null;
    date: string;
    quantity: number | null;
    price: number | null;
    amount: number;
  }>;
}

export interface UndoCheck {
  counts: ImportCounts;
  /** Any one of these blocks the undo. */
  conflicts: string[];
  warnings: string[];
}

export interface UndoResult {
  removed: number;
  holdingsRemoved: number;
  restored: number;
  reopened: number;
}

export const MAX_ROWS = 5000;
/** Each row is a ledger write with its own checks, so a small batch keeps the progress bar honest. */
const CHUNK = 25;
const ROOT = '/imports/universal';

export function importError(err: any): string {
  const raw = err?.response?.data?.message ?? err?.message ?? 'Something went wrong';
  return Array.isArray(raw) ? raw.join(' ') : String(raw);
}

const clip = (s: string | null, max: number) => (s ? s.slice(0, max) : null);
/** NaN and Infinity become null in JSON anyway; doing it here keeps the types honest. */
const figure = (n: number | null) => (n !== null && Number.isFinite(n) ? n : null);

export const universalImportApi = {
  async preview(input: PreviewRequest): Promise<ImportPreview> {
    const { rows, ...scope } = input;
    const body = {
      ...scope,
      // Oldest first: a sale is checked against the purchases before it.
      rows: bookingOrder(rows).map((r) => ({
        key: r.key,
        line: r.line,
        action: r.action,
        isin: r.isin,
        symbol: clip(r.symbol, 40),
        name: clip(r.name, 300),
        amfiCode: clip(r.amfiCode, 20),
        folio: clip(r.folio, 60),
        isFund: r.isFund,
        quantity: figure(r.quantity),
        amount: figure(r.amount),
        ltp: figure(r.ltp),
        date: r.date,
        tradeId: clip(r.tradeId, 120),
        currency: r.currency,
        fxRate: figure(r.fxRate),
        account: clip(r.account, 120),
        needsCheck: r.needsCheck,
      })),
    };
    return (await apiClient.getClient().post<ImportPreview>(`${ROOT}/preview`, body, { timeout: 180_000 })).data;
  },

  /**
   * Books the ticked rows, a few at a time and in the order given. Stops at
   * the first request that fails: a later row may depend on an earlier one,
   * and re-reading the file shows what was booked as duplicates.
   */
  async commit(
    /** `asOf` is a holdings file's statement date: it says which splits its quantities include. */
    batch: { mode: UploadMode; market: Market; fileName: string; presetName: string | null; previewedAt: string; asOf: string | null },
    rows: CommitRow[],
    onProgress: (done: number) => void,
  ): Promise<CommitResult> {
    const result: CommitResult = { imported: 0, skipped: 0, failed: 0, outcomes: [], stopped: null };
    let batchId: string | undefined;
    const meta = { ...batch, fileName: batch.fileName.slice(0, 260) };
    try {
      for (let i = 0; i < rows.length; i += CHUNK) {
        const chunk = rows.slice(i, i + CHUNK);
        const { data } = await apiClient.getClient().post<{ batchId: string; outcomes: CommitOutcome[] }>(
          `${ROOT}/commit`,
          { ...meta, ...(batchId ? { batchId } : {}), final: i + CHUNK >= rows.length, rows: chunk },
          { timeout: 300_000 },
        );
        batchId = data.batchId;
        for (const o of data.outcomes) {
          result.outcomes.push(o);
          result[o.status] += 1;
        }
        onProgress(Math.min(i + CHUNK, rows.length));
      }
    } catch (err) {
      result.stopped = importError(err);
    }
    return result;
  },

  async history(query: { market: Market; clientIds: string[]; status: string; page: number }): Promise<{ total: number; page: number; pageSize: number; items: ImportBatch[] }> {
    const params = {
      market: query.market,
      page: query.page,
      ...(query.clientIds.length ? { clientIds: query.clientIds.join(',') } : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    return (await apiClient.getClient().get(`${ROOT}/history`, { params })).data;
  },
  async changes(id: string): Promise<ImportChanges> {
    return (await apiClient.getClient().get<ImportChanges>(`${ROOT}/history/${id}`)).data;
  },
  async checkUndo(id: string): Promise<UndoCheck> {
    return (await apiClient.getClient().get<UndoCheck>(`${ROOT}/history/${id}/undo`)).data;
  },
  async undo(id: string): Promise<UndoResult> {
    return (await apiClient.getClient().post<UndoResult>(`${ROOT}/history/${id}/undo`, {}, { timeout: 180_000 })).data;
  },

  async presets(): Promise<ImportPreset[]> {
    return (await apiClient.getClient().get<ImportPreset[]>(`${ROOT}/presets`)).data;
  },
  /** One preset per layout: saving a layout again replaces its mapping. */
  async savePreset(input: PresetInput): Promise<ImportPreset> {
    return (await apiClient.getClient().post<ImportPreset>(`${ROOT}/presets`, input)).data;
  },
  async renamePreset(id: string, name: string): Promise<ImportPreset> {
    return (await apiClient.getClient().patch<ImportPreset>(`${ROOT}/presets/${id}`, { name })).data;
  },
  async deletePreset(id: string): Promise<void> {
    await apiClient.getClient().delete(`${ROOT}/presets/${id}`);
  },
};

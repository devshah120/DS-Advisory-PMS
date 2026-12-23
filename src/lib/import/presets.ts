import { normalizeHeader } from '@/services/reconciliationEngine';
import { tableFromRow, tableScore, tablesIn } from './sections';
import { headerFingerprint, isPlaceholderHeader, emptyColumns } from './headers';
import type {
  CanonicalAction,
  CurrencyCode,
  DateFormat,
  ImportConfig,
  ImportField,
  ImportTable,
  NoActionRule,
  ReadFile,
  UploadMode,
} from './types';

/**
 * A saved mapping for one file layout. Columns are stored by header, not by
 * position, so a broker reordering its columns does not break the preset.
 */
export interface ImportPreset {
  id: string;
  name: string;
  headerFingerprint: string;
  uploadMode: UploadMode;
  headerRowIndex: number;
  sheetName: string | null;
  columnMapJson: Partial<Record<ImportField, ColumnRef>>;
  multiFeeColumnsJson: ColumnRef[];
  actionMapJson: Record<string, CanonicalAction>;
  currencyMapJson: Record<string, string>;
  optionsJson: { splitQuantity?: boolean; noAction?: NoActionRule | null };
  dateFormat: DateFormat;
  defaultCurrency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
}

export type PresetInput = Omit<ImportPreset, 'id' | 'createdAt' | 'updatedAt'>;

/** A header, and which one when the file repeats it. */
export interface ColumnRef {
  header: string;
  nth: number;
}

const keyOf = (h: string) => (isPlaceholderHeader(h) ? h : normalizeHeader(h));

function refOf(headers: string[], index: number): ColumnRef {
  const header = keyOf(headers[index]);
  return { header, nth: headers.slice(0, index).filter((h) => keyOf(h) === header).length };
}

function indexOf(headers: string[], ref: ColumnRef | undefined): number | null {
  if (!ref) return null;
  let n = 0;
  for (let i = 0; i < headers.length; i++) if (keyOf(headers[i]) === ref.header && n++ === ref.nth) return i;
  return null;
}

export function toPreset(name: string, table: ImportTable, sheetName: string | null, config: ImportConfig): PresetInput {
  const columnMapJson: PresetInput['columnMapJson'] = {};
  for (const [field, i] of Object.entries(config.columns) as Array<[ImportField, number | null]>) {
    if (i !== null) columnMapJson[field] = refOf(table.headers, i);
  }
  return {
    name: name.trim(),
    headerFingerprint: headerFingerprint(table.headers),
    uploadMode: config.mode,
    headerRowIndex: table.headerRow,
    sheetName,
    columnMapJson,
    multiFeeColumnsJson: config.feeColumns.map((i) => refOf(table.headers, i)),
    actionMapJson: config.actionMap,
    currencyMapJson: config.currencyMap,
    optionsJson: { splitQuantity: config.splitQuantity, noAction: config.noAction },
    dateFormat: config.dateFormat,
    defaultCurrency: config.defaultCurrency,
  };
}

export function fromPreset(preset: ImportPreset, table: ImportTable): ImportConfig {
  const columns = emptyColumns();
  for (const field of Object.keys(columns) as ImportField[]) columns[field] = indexOf(table.headers, preset.columnMapJson[field]);
  return {
    mode: preset.uploadMode,
    columns,
    feeColumns: preset.multiFeeColumnsJson.map((r) => indexOf(table.headers, r)).filter((i): i is number => i !== null),
    splitQuantity: !!preset.optionsJson?.splitQuantity,
    noAction: preset.optionsJson?.noAction ?? null,
    dateFormat: preset.dateFormat,
    defaultCurrency: preset.defaultCurrency,
    actionMap: { ...preset.actionMapJson },
    currencyMap: { ...preset.currencyMapJson },
  };
}

export interface OpenedTable {
  sheet: number;
  tables: ImportTable[];
  table: number;
  preset: ImportPreset | null;
}

/**
 * Which sheet and table to open a file on: one a preset already knows, else
 * the one that looks most like holdings or trades. Presets saved on a header
 * row the user picked by hand are found by trying that row.
 */
export function openFile(file: ReadFile, presets: ImportPreset[]): OpenedTable {
  const all = file.sheets.map((s) => tablesIn(s));
  const byPrint = new Map(presets.map((p) => [p.headerFingerprint, p]));

  let matched: (OpenedTable & { score: number }) | null = null;
  let best = { sheet: 0, table: 0, score: -1 };
  all.forEach((tables, sheet) =>
    tables.forEach((t, table) => {
      const score = tableScore(t);
      const preset = byPrint.get(headerFingerprint(t.headers));
      if (preset && (!matched || score > matched.score)) matched = { sheet, tables, table, preset, score };
      if (score > best.score) best = { sheet, table, score };
    }),
  );
  if (matched) return matched;

  for (let sheet = 0; sheet < file.sheets.length; sheet++) {
    for (const p of presets) {
      if (p.headerRowIndex >= file.sheets[sheet].grid.length) continue;
      const t = tableFromRow(file.sheets[sheet], p.headerRowIndex);
      if (p.headerFingerprint && headerFingerprint(t.headers) === p.headerFingerprint) return { sheet, tables: [t], table: 0, preset: p };
    }
  }
  return { sheet: best.sheet, tables: all[best.sheet], table: best.table, preset: null };
}

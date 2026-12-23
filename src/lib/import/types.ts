/**
 * Universal file import: the shapes shared by the reader, the column mapper and
 * the preview.
 *
 * Everything under lib/import is pure. A file becomes a grid of cell text
 * (readFile.ts), the grid becomes tables (sections.ts), a table plus a mapping
 * becomes normalised rows (parse.ts). Nothing is written to the book until the
 * user confirms in the preview.
 */

export type UploadMode = 'holdings' | 'transactions';

export type ImportField =
  | 'isin'
  | 'symbol'
  | 'name'
  | 'exchange'
  | 'amfi'
  | 'folio'
  | 'assetClass'
  | 'quantity'
  | 'buyQty'
  | 'sellQty'
  | 'avgCost'
  | 'price'
  | 'amount'
  | 'ltp'
  | 'date'
  | 'action'
  | 'tradeId'
  | 'currency'
  | 'fxRate'
  | 'account'
  | 'notes';

export type ColumnMap = Record<ImportField, number | null>;

/** What an action label means. UNKNOWN never reaches the book: the user must assign it. */
export type CanonicalAction =
  | 'BUY'
  | 'SELL'
  | 'DIVIDEND'
  | 'REINVEST'
  | 'BONUS'
  | 'SPLIT'
  | 'INTEREST'
  | 'FEE'
  | 'TAX'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'IGNORE';

export const ACTION_LABEL: Record<CanonicalAction, string> = {
  BUY: 'Buy',
  SELL: 'Sell',
  DIVIDEND: 'Dividend',
  REINVEST: 'Buy (dividend reinvested)',
  BONUS: 'Bonus',
  SPLIT: 'Split',
  INTEREST: 'Interest',
  FEE: 'Fee',
  TAX: 'Tax',
  TRANSFER_IN: 'Transfer in',
  TRANSFER_OUT: 'Transfer out',
  IGNORE: 'Ignore / cash sweep',
};

export const CANONICAL_ACTIONS = Object.keys(ACTION_LABEL) as CanonicalAction[];

/** How a file with no action column says which way a trade went. */
export type NoActionRule = 'SIGN' | 'BUY' | 'SELL' | 'DIVIDEND';

export type DateFormat = 'AUTO' | 'DD/MM/YYYY' | 'DD-MM-YYYY' | 'DD-MMM-YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD' | 'EXCEL';

export const DATE_FORMATS: Array<{ value: DateFormat; label: string }> = [
  { value: 'AUTO', label: 'Auto-Detect' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (India/UK)' },
  { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY' },
  { value: 'DD-MMM-YYYY', label: 'DD-MMM-YYYY' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
  { value: 'EXCEL', label: 'Excel Serial Date' },
];

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AED', 'CHF', 'HKD'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

/** One worksheet, or the whole of a text file, as cell text. */
export interface SheetGrid {
  name: string;
  grid: string[][];
}

export interface ReadFile {
  fileName: string;
  sheets: SheetGrid[];
  /** For the file line under the drop zone: "Windows-1252, semicolon". Null for workbooks. */
  encoding: string | null;
  delimiter: string | null;
}

export interface TableRow {
  /** 1-based row in the file or sheet, so messages can cite it. */
  line: number;
  cells: string[];
}

/** One table found in a sheet. A sheet with stacked sections yields several. */
export interface ImportTable {
  id: string;
  /** The section's own title, or null when the sheet is one table. */
  section: string | null;
  headers: string[];
  /** 0-based row of the header in the sheet. */
  headerRow: number;
  rows: TableRow[];
  /** How many fields the header row was recognised for. 0 means it was assumed. */
  recognised: number;
  /** Set by a section that has no action column but whose title says what it holds. */
  impliedAction: NoActionRule | null;
}

export interface ImportConfig {
  mode: UploadMode;
  columns: ColumnMap;
  feeColumns: number[];
  /** Buy and sell quantities sit in two columns rather than one signed column. */
  splitQuantity: boolean;
  noAction: NoActionRule | null;
  dateFormat: DateFormat;
  defaultCurrency: CurrencyCode;
  /** Raw action text (see actionKey) to what the user assigned. Overrides the automatic guess. */
  actionMap: Record<string, CanonicalAction>;
  /** Raw currency text (trimmed) to an ISO code. */
  currencyMap: Record<string, string>;
}

export interface NormalizedRow {
  /** Unique within one parse: the file line, plus a suffix when one line became two rows. */
  key: string;
  line: number;
  /** Always BUY for a holdings snapshot. */
  action: CanonicalAction;
  isin: string | null;
  /** Exchange series removed, ".NS"/".BO"/".L" and so on added where the exchange is known. */
  symbol: string | null;
  rawSymbol: string | null;
  name: string | null;
  exchange: string | null;
  amfiCode: string | null;
  folio: string | null;
  assetClass: string | null;
  isFund: boolean;
  /** Never negative. The action carries the direction. */
  quantity: number | null;
  price: number | null;
  /** The money the row is worth before charges. */
  amount: number | null;
  charges: number;
  /** Holdings snapshots only. */
  avgCost: number | null;
  ltp: number | null;
  /** YYYY-MM-DD */
  date: string | null;
  tradeId: string | null;
  currency: string;
  fxRate: number | null;
  account: string | null;
  notes: string | null;
  /** Worth showing, but the row can still be booked. */
  warnings: string[];
  /** A figure does not add up, so the preview leaves the row unticked. */
  needsCheck: boolean;
}

export interface ProblemRow {
  line: number;
  reason: string;
  cells: string[];
}

export interface ParseResult {
  rows: NormalizedRow[];
  /** Blank, total, footer and repeated-header rows left out. */
  skipped: number;
  /** Rows mapped to Ignore, and cash-sweep lines. */
  ignored: ProblemRow[];
  /** Rows that hold data but cannot be read. Shown to the user, never dropped quietly. */
  problems: ProblemRow[];
  /** Every distinct action label in the file with how it was read; null means unrecognised. */
  actions: ValueUse<CanonicalAction>[];
  currencies: ValueUse<string>[];
  dateOrder: DateReading;
}

export interface ValueUse<T> {
  raw: string;
  count: number;
  mapped: T | null;
  /** True when the user, or a preset, assigned it. */
  assigned: boolean;
}

export interface DateReading {
  /** How 04/09/2026 is read. */
  order: 'DMY' | 'MDY';
  /** No date in the file has a number above 12, so the order is a guess from the currency. */
  ambiguous: boolean;
  /** Some dates only work day-first and others only month-first. */
  conflict: boolean;
}

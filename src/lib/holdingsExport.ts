import ExcelJS from 'exceljs';
import { SECTOR_GRADE as SECTOR_GRADE_HEX, SOFT_BLUE, isUnclassifiedLabel, rankGrade } from './allocationPalette';
import { applyWorkbookFont, EXCEL_HEADER_SIZE } from './excelFont';
import { marketApi, type MarketCapQuote } from './market.api';
import { holdingCode, isMutualFundSymbol } from './asset-class';
import {
  ASSET_CLASS_LABEL,
  BOND_NAME,
  COMMODITY_NAME,
  EXCEL_WEIGHT_FORMAT,
  FUND_NAME,
  PRODUCER_NAME,
  SECTION_ORDER,
  SUMMARY_ORDER,
  assetClassOf,
  type AssetClass,
  type ClassValues,
} from './allocation';

/**
 * One position as it appears in a client's holdings export. Mirrors the
 * ClientPositionRow the drill-down table renders, kept structural so the page
 * can hand its rows straight over without a mapping step.
 */
export interface HoldingsExportRow {
  srNo: number;
  symbol: string;
  /**
   * The fully-qualified Yahoo symbol ('RELIANCE.NS', 'AIMTRON-SM.NS'), used to
   * look up market cap for the size-band table. Needed wherever `symbol` is the
   * suffix-stripped display form, which on its own can't be priced. Falls back
   * to `symbol` when absent.
   */
  ticker?: string;
  name: string;
  /** Drives the sector allocation block; already defaulted to 'Uncategorized'. */
  sector: string;
  quantity: number;
  averageCostBasis: number;
  lastPrice: number;
  /**
   * Cost, value, P&L and %PL are not written as given. The sheet works each by
   * formula from quantity, average cost and price, which is how every caller
   * already arrives at them, so a reader can trace every figure in the file.
   * They are kept on the row so callers can pass their own rows unmapped.
   */
  costBasisTotal: number;
  currentValue: number;
  pl: number;
  plPercent: number;
  /**
   * Percent (0–100) of the WHOLE portfolio, cash included. The sheet's weight
   * columns are formulas, but when the rows are only a search or selection of
   * the book these weights are how it recovers the whole portfolio's value to
   * divide by (see `portfolioDenominator`).
   */
  allocPercent: number;
  /**
   * The asset class the caller already knows (the holding row's security
   * master category). Absent, the sheet works it out from the security
   * master's answer on the market-cap quote, then the Cap/Type, sector and
   * name (see allocation.ts `assetClassOf`).
   */
  assetClass?: AssetClass;
  /**
   * How many of a household's accounts hold the name. Set only by the family
   * export, which adds an "Accounts" column for it; undefined on an individual
   * client's sheet, where every row would trivially read 1.
   */
  accounts?: number;
  /**
   * No live quote when the rows were read: the price is the last stored one.
   * Read only by the pre-export check (exportReviewIssues), never printed.
   */
  priceFetchFailed?: boolean;
}

const FONT_NAME = 'Perpetua';
const HEADING_SIZE = 13;
const BODY_SIZE = 11;
/** The ticker beside a holding's name: present, but quieter than the name. */
const MUTED_TEXT = 'FF595959';

/** Whole numbers with thousands separators — the firm reports no cents. */
const WHOLE_NUMBER = '#,##0';
/** Percent columns carry a literal % so the sheet reads as the reference does. */
const WHOLE_PERCENT = '0%';
/** Allocation weights: two decimals, never a bare 0% for a held position. */
const WEIGHT_FORMAT = EXCEL_WEIGHT_FORMAT;

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFFFFF' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
};

/** Gain and loss tints for the %PL column, matching the reference workbook. */
const GAIN_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFC6EFCE' },
};
const LOSS_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFC7CE' },
};

/**
 * The allocation tables' palette: monochrome navy, per the firm's house style.
 * 6-digit hex without the alpha prefix.
 */
const NAVY = '1B365D';
const LIGHT_NAVY = 'EDF2F8';
const INK = '0F172A';
const SLATE = '475569';
const HAIRLINE = 'CBD5E1';
const WHITE = 'FFFFFF';
const ZEBRA = 'F8FAFC';

/** A label cell's fill and the text colour that reads on it. */
interface Swatch {
  fill: string;
  text: string;
}

// The label tints are shared with the PDFs; see allocationPalette.ts.
const tint = (fill: string, text: string = INK): Swatch => ({ fill, text });

/**
 * The sector table's label cells, graded by rank on the soft blues: the
 * largest sector deepest. Ninth and below, and the unclassified line, take
 * SECTOR_TAIL_SWATCH.
 */
const SECTOR_GRADE: Swatch[] = SECTOR_GRADE_HEX.map((fill) => tint(fill));
const SECTOR_TAIL_SWATCH: Swatch = tint(SOFT_BLUE.ice);
/** Cash in the Asset Class Summary: the palest class, an uninvested balance. */
const CASH_SWATCH: Swatch = tint(SOFT_BLUE.faint);

/** One line's share of the portfolio, as rendered in an allocation table. */
interface SectorSlice {
  label: string;
  value: number;
  /** Fraction of the portfolio, 0–1. */
  weight: number;
  /** The label cell's fill and text colour. */
  swatch: Swatch;
}


/**
 * Largest weight first, unclassified lines last. Array.sort is stable, so
 * equal weights (the size bands that print at 0%) keep their built order.
 */
function byWeightUnclassifiedLast<T extends { label: string; weight: number }>(a: T, b: T): number {
  return Number(isUnclassifiedLabel(a.label)) - Number(isUnclassifiedLabel(b.label)) || b.weight - a.weight;
}

/**
 * The label cash carries in the Sector and Market Cap columns and in both
 * allocation tables. One spelling, because each table's line is a SUMIF on it.
 */
const CASH = 'Cash';

/**
 * The sector a position is reported under, in its own column and in the sector
 * table alike: the table is a SUMIF over that column, so the two must agree.
 * A commodity fund still filed under Miscellaneous (or nothing) reads as
 * Commodities; once the API's classifier has given it a real category
 * (Precious Metals for a gold ETF, Basic Materials for a copper fund) that
 * category is used, so the workbook and the in-app Sector Allocation agree.
 */
function sectorOf(row: HoldingsExportRow, quote: MarketCapQuote | undefined): string {
  const stored = (row.sector ?? '').trim();
  const unmapped = !stored || UNMAPPED_SECTORS.has(stored.toLowerCase());
  return unmapped && isCommodityFund(row, quote) ? COMMODITIES : stored || 'Uncategorized';
}

/** Sectors that are not a real answer: Miscellaneous and the placeholders. */
const UNMAPPED_SECTORS = new Set(['miscellaneous', 'unclassified', 'uncategorized', 'unknown', 'n/a', '-']);

/**
 * Rolls the EQUITY positions up by sector, largest first. The caller passes
 * equities only: bonds, commodities and cash have no equity sector, and the
 * table answers "where is the equity money", so every weight is a share of
 * the Equity sleeve (`equityValue`) and the table sums to 100%.
 */
function buildSectorSlices(
  equityRows: HoldingsExportRow[],
  equityValue: number,
  caps?: Record<string, MarketCapQuote>
): SectorSlice[] {
  const totals = new Map<string, number>();
  for (const row of equityRows) {
    const key = sectorOf(row, caps?.[capKey(row)]);
    totals.set(key, (totals.get(key) ?? 0) + row.currentValue);
  }

  if (equityValue <= 0) return [];

  const lines = [...totals.entries()].map(([label, value]) => ({ label, value, weight: value / equityValue }));
  lines.sort(byWeightUnclassifiedLast);

  // Only real sectors take a rank on the navy grade; the unclassified line
  // keeps its own swatch wherever the sort puts it.
  let rank = 0;
  return lines.map((line) => ({
    ...line,
    swatch: isUnclassifiedLabel(line.label) ? SECTOR_TAIL_SWATCH : SECTOR_GRADE[rank++] ?? SECTOR_TAIL_SWATCH,
  }));
}

/** One crore, in rupees. */
const CRORE = 10_000_000;
/** The firm's Indian size bands, in INR crore: small up to 5,000; mid 5,001–50,000; large above. */
const SMALL_CAP_MAX_CR = 5_000;
const MID_CAP_MAX_CR = 50_000;

/**
 * The firm's US size bands, in USD billions, applied to the dollar cap itself
 * (not an INR conversion): small below $10bn; mid $10bn to below $50bn; large
 * $50bn and above.
 */
const BILLION = 1_000_000_000;
const US_MID_CAP_MIN_BN = 10;
const US_LARGE_CAP_MIN_BN = 50;

/**
 * The size-band table's lines. Their swatches here are only defaults: once
 * sorted, buildMarketCapSlices regrades every line by rank, as the sector
 * table is. The unclassified line keeps the palest tint with muted text.
 */
const UNCLASSIFIED_CAP_SWATCH: Swatch = tint(SOFT_BLUE.ice, SLATE);
const CAP_BANDS = [
  { label: 'Large Cap', swatch: tint(SOFT_BLUE.deep) },
  { label: 'Mid Cap', swatch: tint(SOFT_BLUE.medium) },
  { label: 'Small Cap', swatch: tint(SOFT_BLUE.light) },
] as const;
const FIXED_INCOME_SWATCH: Swatch = tint(SOFT_BLUE.haze);
const ETF_SWATCH: Swatch = tint(SOFT_BLUE.steel);
/** The Sector column's fallback for a commodity fund nothing has classified yet. */
const COMMODITIES = 'Commodities';
const ETF = 'ETF';
/** Gold, silver and other commodity funds on the Cap/Type side. */
const COMMODITY_ETF = 'Commodity ETF';
const BOND_ETF = 'Bond ETF';
const COMMODITY_SLICE = { label: COMMODITY_ETF, swatch: tint(SOFT_BLUE.mist) };
const BOND_SLICE = { label: BOND_ETF, swatch: FIXED_INCOME_SWATCH };
/**
 * Lines the security master can pin that no market cap produces (see
 * MarketCapQuote.instrumentType). Printed only when present, after the bands.
 */
const MASTER_SLICES = [
  { label: 'Individual Bond / CD', swatch: FIXED_INCOME_SWATCH },
  { label: 'Cash / Money Market', swatch: FIXED_INCOME_SWATCH },
  { label: 'Index Trust', swatch: ETF_SWATCH },
  { label: 'Delisted', swatch: UNCLASSIFIED_CAP_SWATCH },
];
const MUTUAL_FUNDS = 'Mutual Funds';
const MF_SLICE = { label: MUTUAL_FUNDS, swatch: tint(SOFT_BLUE.steel) };
const FUND_SLICE = { label: ETF, swatch: ETF_SWATCH };
const UNCLASSIFIED_SLICE = { label: 'Unclassified', swatch: UNCLASSIFIED_CAP_SWATCH };

/** Yahoo quote types that are funds rather than companies. */
const FUND_QUOTE_TYPES = new Set(['ETF', 'MUTUALFUND']);

function isFund(row: HoldingsExportRow, quote: MarketCapQuote | undefined): boolean {
  return FUND_NAME.test(row.name) || (!!quote?.quoteType && FUND_QUOTE_TYPES.has(quote.quoteType));
}

/** A fund holding a physical commodity or commodity futures (GLD, SLV, CPER, HDFCGOLD…). */
function isCommodityFund(row: HoldingsExportRow, quote: MarketCapQuote | undefined): boolean {
  return isFund(row, quote) && COMMODITY_NAME.test(row.name) && !PRODUCER_NAME.test(row.name);
}

/**
 * A Cap/Type line: a band, a fund line, or whatever the security master pins
 * (which can be any of the master's types). A string rather than a union so a
 * type added on the server prints rather than failing the export.
 */
type CapBucket = string;

/** A bond, treasury or money-market fund (TLT, VGSH, SGOV…). */
function isBondFund(row: HoldingsExportRow): boolean {
  return /fixed income/i.test(row.sector ?? '') || BOND_NAME.test(row.name ?? '');
}

/** Which band set a quote is measured against: dollars for US listings, crore otherwise. */
function bandBasis(quote: MarketCapQuote | undefined): 'USD' | 'INR' {
  return quote?.currency === 'USD' ? 'USD' : 'INR';
}

/**
 * Which line a position falls on. Commodity funds and other ETFs (country,
 * thematic, index) are named lines of their own, since neither has a cap.
 *
 * Equities band by listing: a USD listing on its dollar cap against the US
 * bands, anything else on its INR cap against the crore bands. The crore bands
 * meet at whole crores (5,000 is the top of small, 5,001 the bottom of mid), so
 * the cut is "at most" each ceiling; the US bands are "below $10bn" and
 * "$50bn and above", so $10bn exactly is mid and $50bn exactly is large.
 */
function capBucketOf(row: HoldingsExportRow, quote: MarketCapQuote | undefined): CapBucket {
  // A Cap/Type a person (or the classifier, for a bond or gold fund) set on
  // the security master wins: it is the only answer for a CUSIP or a
  // delisted line, which carry no market cap at all.
  const pinned = quote?.instrumentType?.trim();
  if (pinned) return pinned;
  // Before the commodity test: a gold fund of funds is still a mutual fund here,
  // the same side of the book the Asset View puts it on.
  if (isMutualFundSymbol(capKey(row))) return MUTUAL_FUNDS;
  if (isCommodityFund(row, quote)) return COMMODITY_ETF;
  if (isFund(row, quote)) return isBondFund(row) ? BOND_ETF : ETF;

  if (bandBasis(quote) === 'USD') {
    // An API build without `marketCap` leaves this unclassified rather than
    // silently banding a US name in crore.
    const bn = quote?.marketCap != null ? quote.marketCap / BILLION : null;
    if (bn == null) return 'Unclassified';
    if (bn < US_MID_CAP_MIN_BN) return 'Small Cap';
    if (bn < US_LARGE_CAP_MIN_BN) return 'Mid Cap';
    return 'Large Cap';
  }

  const crore = quote?.marketCapInr != null ? quote.marketCapInr / CRORE : null;
  if (crore == null) return 'Unclassified';
  if (crore <= SMALL_CAP_MAX_CR) return 'Small Cap';
  if (crore <= MID_CAP_MAX_CR) return 'Mid Cap';
  return 'Large Cap';
}

/** The key a row's market cap is filed under — the full Yahoo symbol, upper-cased. */
function capKey(row: HoldingsExportRow): string {
  return (row.ticker || row.symbol).trim().toUpperCase();
}

/** What the pre-export check found wrong with one position. */
export type ExportIssue = 'NAME' | 'SECTOR' | 'CAP_TYPE' | 'PRICE';

export interface ExportReviewItem {
  /** The full symbol: what the Edit Security dialog is opened on. */
  ticker: string;
  name: string;
  issues: ExportIssue[];
}

/** The Cap/Type values the sheet prints that are not an answer. */
const UNMAPPED_CAP = new Set(['unclassified']);

/**
 * A name that is not a name: blank, a placeholder, or the symbol / CUSIP
 * echoed back. The export check and the Edit Security dialog share it, so the
 * dialog never accepts a name the check would flag again.
 */
export function isMissingSecurityName(name: string | null | undefined, ...symbols: string[]): boolean {
  const n = (name ?? '').trim();
  if (!n || /^(unclassified|unknown|n\/a|-)$/i.test(n)) return true;
  const upper = n.toUpperCase();
  return symbols.some((s) => !!s && upper === s.trim().toUpperCase());
}

/**
 * The positions whose printed line would carry a gap: no name (blank, or the
 * symbol echoed back), an Unclassified sector, an Unclassified Cap/Type, or a
 * price no provider could quote. Judged with the sheet's own sectorOf and
 * capBucketOf, so the check and the file can never disagree about a row.
 * Miscellaneous is a decision, not a gap, and is not flagged. `caps` absent
 * (the quote source was down) skips the Cap/Type test rather than flagging
 * every row.
 */
export function exportReviewIssues(
  rows: HoldingsExportRow[],
  caps?: Record<string, MarketCapQuote>
): ExportReviewItem[] {
  const out = new Map<string, ExportReviewItem>();
  for (const row of rows) {
    const ticker = capKey(row);
    const quote = caps?.[ticker];
    const issues: ExportIssue[] = [];
    const name = (row.name ?? '').trim();
    if (isMissingSecurityName(name, ticker, row.symbol)) issues.push('NAME');
    const sector = sectorOf(row, quote).toLowerCase();
    if (UNMAPPED_SECTORS.has(sector) && sector !== 'miscellaneous') issues.push('SECTOR');
    if (caps && UNMAPPED_CAP.has(capBucketOf(row, quote).toLowerCase())) issues.push('CAP_TYPE');
    if (row.priceFetchFailed) issues.push('PRICE');
    if (issues.length === 0) continue;
    // A family sheet can carry one symbol once; a client sheet always does.
    const seen = out.get(ticker);
    if (seen) seen.issues = [...new Set([...seen.issues, ...issues])];
    else out.set(ticker, { ticker, name: name || row.symbol, issues });
  }
  return [...out.values()];
}

/**
 * Market caps for `rows`, or undefined when the quote source is down — the
 * same fetch the download makes, exposed so the pre-export check can pass its
 * answer on rather than asking twice.
 */
export async function fetchMarketCaps(rows: Array<Pick<HoldingsExportRow, 'symbol' | 'ticker'>>): Promise<Record<string, MarketCapQuote> | undefined> {
  if (rows.length === 0) return {};
  try {
    return await marketApi.marketCaps([...new Set(rows.map((r) => capKey(r as HoldingsExportRow)))]);
  } catch (err) {
    console.warn('Market caps unavailable', err);
    return undefined;
  }
}

/**
 * Rolls the EQUITY positions into the size bands, against the Equity sleeve
 * the sector table also uses, so the two tables foot to the same total. The
 * three bands always print, even at 0% — "no small caps" is an answer the
 * reader is looking for. ETFs, funds and unclassified names print only when
 * present.
 */
function buildMarketCapSlices(
  rows: HoldingsExportRow[],
  portfolioValue: number,
  caps: Record<string, MarketCapQuote>
): SectorSlice[] {
  if (portfolioValue <= 0) return [];

  const totals = new Map<CapBucket, number>();
  for (const row of rows) {
    const bucket = capBucketOf(row, caps[capKey(row)]);
    totals.set(bucket, (totals.get(bucket) ?? 0) + row.currentValue);
  }

  const slice = (label: string, value: number, swatch: Swatch): SectorSlice => ({
    label,
    value,
    weight: value / portfolioValue,
    swatch,
  });

  const slices = CAP_BANDS.map((b) => slice(b.label, totals.get(b.label) ?? 0, b.swatch));
  const extras = [MF_SLICE, FUND_SLICE, BOND_SLICE, COMMODITY_SLICE, ...MASTER_SLICES];
  for (const extra of extras) {
    const value = totals.get(extra.label) ?? 0;
    if (value > 0) slices.push(slice(extra.label, value, extra.swatch));
  }
  // A type the server knows and this build does not still gets its line, so
  // the table foots to the holdings above.
  const named = new Set<string>([...CAP_BANDS.map((b) => b.label), ...extras.map((e) => e.label), UNCLASSIFIED_SLICE.label]);
  for (const [label, value] of totals) {
    if (!named.has(label) && value > 0) slices.push(slice(label, value, UNCLASSIFIED_SLICE.swatch));
  }
  const unclassified = totals.get(UNCLASSIFIED_SLICE.label) ?? 0;
  if (unclassified > 0) slices.push(slice(UNCLASSIFIED_SLICE.label, unclassified, UNCLASSIFIED_SLICE.swatch));
  // Graded by rank, like the sector table (Step 1.5): the largest line
  // deepest, whatever it is. Coloured by band, a book that is mostly small
  // caps printed its top line paler than the one below it. Unclassified keeps
  // its ice tint and muted text.
  const sorted = slices.sort(byWeightUnclassifiedLast);
  const grade = rankGrade(sorted.map((s) => s.label));
  return sorted.map((s, i) => (isUnclassifiedLabel(s.label) ? s : { ...s, swatch: tint(grade[i]) }));
}

/**
 * The Equity Market Cap Allocation exactly as the workbook prints it, for a
 * PDF to draw: the same equity rows (by the same asset-class rule), bands,
 * lines, order, fills and footnotes, so the two documents cannot disagree.
 * Weights are shares of the Equity sleeve and sum to 1.
 */
export function equityMarketCapAllocation(
  rows: HoldingsExportRow[],
  caps: Record<string, MarketCapQuote>,
): { lines: Array<{ label: string; value: number; weight: number; fill: string; muted: boolean }>; footnotes: string[] } {
  const equityRows = rows.filter((r) => rowAssetClass(r, caps[capKey(r)]) === 'EQUITY');
  const equityValue = equityRows.reduce((s, r) => s + r.currentValue, 0);
  return {
    lines: buildMarketCapSlices(equityRows, equityValue, caps).map((sl) => ({
      label: sl.label,
      value: sl.value,
      weight: sl.weight,
      fill: sl.swatch.fill,
      muted: sl.swatch.text !== INK,
    })),
    footnotes: equityRows.length ? marketCapFootnotes(equityRows, caps) : [],
  };
}

/** The lines printed under the size-band table: the band definitions, then any caveat. */
function marketCapFootnotes(
  rows: HoldingsExportRow[],
  caps: Record<string, MarketCapQuote>,
  asOf?: string
): string[] {
  const US_BANDS = 'Small cap: below $10bn; Mid cap: $10bn to below $50bn; Large cap: $50bn and above.';
  const IN_BANDS = 'Small cap: up to 5,000 cr; Mid cap: 5,001-50,000 cr; Large cap: above 50,000 cr.';

  // State the band set(s) actually applied: by the equities that were banded,
  // else (an all-ETF book) by whatever the book is listed in.
  // Only rows Yahoo reported a cap currency for: a CUSIP or delisted line has
  // none, and counting it as INR-listed would print the crore bands on a US book.
  const priced = rows.filter((r) => !!caps[capKey(r)]?.currency);
  const equities = priced.filter((r) => !isFund(r, caps[capKey(r)]));
  const basis = new Set((equities.length ? equities : priced.length ? priced : rows).map((r) => bandBasis(caps[capKey(r)])));
  const notes: string[] = [];
  if (basis.has('USD') && basis.has('INR')) {
    notes.push(`US-listed: ${US_BANDS}`, `India-listed: ${IN_BANDS}`);
  } else {
    notes.push(basis.has('USD') ? US_BANDS : IN_BANDS);
  }

  const buckets = new Set(rows.map((r) => capBucketOf(r, caps[capKey(r)])));
  if (buckets.has(ETF) || buckets.has(COMMODITY_ETF) || buckets.has(BOND_ETF)) {
    notes.push('ETF: country, thematic and index funds. Bond ETF: bond and treasury funds. Commodity ETF: gold, silver and other commodity funds.');
  }

  // Yahoo has only today's market cap. Price moves since a past statement date
  // can carry a name across a band edge, so a dated statement says which it used.
  if (asOf) notes.push(`Bands use current market capitalisation, not as of ${formatStatementDate(asOf)}.`);
  // Only listings banded in crore from another currency were FX-converted;
  // US listings band on their dollar cap directly.
  if (equities.some((r) => { const c = caps[capKey(r)]?.currency; return !!c && c !== 'INR' && c !== 'USD'; })) {
    notes.push('Non-INR market caps converted to INR at the current exchange rate.');
  }
  return notes;
}

/**
 * What a column holds, independent of its header text (the price column reads
 * 'Last Price' or 'Closing Price') and of where it lands (the family layout
 * shifts everything after Name one place right). Formulas address columns by
 * this key, so neither can point a formula at the wrong column.
 */
type ColumnKey =
  | 'srNo'
  | 'symbol'
  | 'name'
  | 'accounts'
  | 'sector'
  | 'marketCap'
  | 'assetClass'
  | 'quantity'
  | 'averageCost'
  | 'costTotal'
  | 'price'
  | 'value'
  | 'pl'
  | 'plPercent'
  | 'allocSleeve'
  | 'allocTotal';

interface ColumnSpec {
  key: ColumnKey;
  header: string;
  width: number;
  /** Undefined for the text columns, which stay left-aligned and unformatted. */
  numFmt?: string;
  align: 'left' | 'center' | 'right';
  /** Set a size smaller and in grey: the ticker, and the secondary % of Total. */
  muted?: boolean;
}

/**
 * The reference sheet's columns: the holding and its figures, then Sector,
 * Market Cap and Asset Class at the end, after % of Total.
 *
 * Quantity, average cost and price are the inputs; every other figure is a
 * formula over them, so the sheet reconciles in Excel rather than on trust.
 * The primary weight is % of Sleeve (the position's share of its own asset
 * class); % of Total (its share of the whole portfolio) follows, muted, so
 * both perspectives can be audited. Both are fractions under Excel's own %
 * format, which keeps them numeric and sortable.
 */
const BASE_COLUMNS: ColumnSpec[] = [
  { key: 'srNo', header: 'Sr No', width: 7, align: 'center' },
  // The name leads, as on screen; the ticker follows, smaller, as its qualifier.
  { key: 'name', header: 'Name', width: 34, align: 'left' },
  { key: 'symbol', header: 'Symbol', width: 11, align: 'left', muted: true },
  { key: 'quantity', header: 'Quantity', width: 11, align: 'right', numFmt: WHOLE_NUMBER },
  { key: 'averageCost', header: 'Average Cost Basis', width: 18, align: 'right', numFmt: WHOLE_NUMBER },
  { key: 'costTotal', header: 'Cost Basis Total', width: 16, align: 'right', numFmt: WHOLE_NUMBER },
  { key: 'price', header: 'Last Price', width: 12, align: 'right', numFmt: WHOLE_NUMBER },
  { key: 'value', header: 'Current Value', width: 14, align: 'right', numFmt: WHOLE_NUMBER },
  { key: 'pl', header: 'PL', width: 11, align: 'right', numFmt: WHOLE_NUMBER },
  { key: 'plPercent', header: '%PL', width: 9, align: 'right', numFmt: WHOLE_PERCENT },
  { key: 'allocSleeve', header: '% of Sleeve', width: 12, align: 'right', numFmt: WEIGHT_FORMAT },
  { key: 'allocTotal', header: '% of Total', width: 11, align: 'right', numFmt: WEIGHT_FORMAT, muted: true },
  // Classification last, after the figures: in the middle it split the name
  // from its numbers and made the block hard to read.
  { key: 'sector', header: 'Sector', width: 22, align: 'left' },
  { key: 'marketCap', header: 'Market Cap', width: 13, align: 'left' },
  { key: 'assetClass', header: 'Asset Class', width: 20, align: 'left' },
];

/**
 * The "Accounts" column, inserted only into a family sheet. It sits right after
 * Name so the household's spread across mandates reads next to the name it
 * belongs to, before the figures start.
 */
const ACCOUNTS_COLUMN: ColumnSpec = { key: 'accounts', header: 'Accounts', width: 10, align: 'center' };

const NAME_COLUMN_INDEX = 2; // 1-based position of 'Name'
/** Columns naming the holding (Sr No, Name, Symbol): the family's Accounts column follows them. */
const IDENTITY_COLUMNS = 3;

/**
 * What turns the sheet into a statement AS OF a past date. Absent for the
 * live export, which keeps the reference layout untouched.
 */
export interface StatementOptions {
  /** YYYY-MM-DD the positions and prices are as of. */
  asOf?: string;
  /**
   * Lines printed under the TOTAL — chiefly the positions whose price is not a
   * verified close for the date. A client statement discloses those rather
   * than printing them as though they were market prices.
   */
  notes?: string[];
  /**
   * Market caps keyed by full Yahoo symbol (see `HoldingsExportRow.ticker`).
   * When present, a small/mid/large-cap table prints beside the sector table;
   * when absent it is left out rather than printed as all-unclassified.
   */
  marketCaps?: Record<string, MarketCapQuote>;
  /**
   * The WHOLE book's value per asset class, cash in CASH. Read only when the
   * rows are a search or selection of the book: % of Sleeve and % of Equity
   * then divide by these, as % of Total divides by the full portfolio value.
   * Without it a selection's sleeves are the selected positions themselves,
   * and the sheet says so.
   */
  classValues?: ClassValues;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * '2026-06-30' → '30 Jun 2026'. Built by hand rather than through
 * toLocaleDateString, which renders the date in the viewer's zone and locale —
 * a statement dated 30 June must not read 29 June on a machine west of UTC.
 */
export function formatStatementDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/**
 * The sheet's columns for a given variant. The individual-client layout is the
 * firm's reference sheet plus Sector, Market Cap and Asset Class; the family
 * layout is that same sheet with one column added, so both read as the same
 * document.
 */
function columnsFor(variant: 'client' | 'family', asOf?: string): ColumnSpec[] {
  // On a dated statement the price column is that day's close, not the
  // latest quote, and the header says so.
  const base = asOf
    ? BASE_COLUMNS.map((c) => (c.key === 'price' ? { ...c, header: 'Closing Price', width: 14 } : c))
    : BASE_COLUMNS;
  if (variant === 'client') return base;
  return [...base.slice(0, IDENTITY_COLUMNS), ACCOUNTS_COLUMN, ...base.slice(IDENTITY_COLUMNS)];
}

/** 1 → 'A', 27 → 'AA'. */
function columnLetter(index: number): string {
  let letters = '';
  for (let n = index; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
  }
  return letters;
}

/** A formula cell with its cached result, which viewers that never recalculate display as-is. */
function formula(expression: string, result: number): ExcelJS.CellFormulaValue {
  return { formula: expression, result };
}

/** The value each row's cells carry, by column; a key the layout lacks is skipped. */
type RowCells = Partial<Record<ColumnKey, ExcelJS.CellValue>>;

/** A position as the sheet writes it: figures worked as the formulas work them, and its class. */
type SheetRow = HoldingsExportRow & { assetClass: AssetClass };

/** One asset class's block on the holdings sheet. */
interface SectionLayout {
  assetClass: AssetClass;
  label: string;
  /** The bold line naming the class. */
  headingRow: number;
  positions: Array<{ row: SheetRow; r: number }>;
  /** The cash balance line, in the Cash section only. */
  cashRow: number | null;
  subtotalRow: number;
}

/**
 * Where everything lands on the holdings sheet, fixed before any cell is
 * written: every weight divides by a row below it, so that row's address has
 * to be known first.
 *
 * Top to bottom: the holdings header, then one section per asset class
 * (heading, positions, subtotal), the TOTAL, and on a selection the full
 * values every weight divides by. The Asset Class Summary and the equity
 * tables print below all of it.
 */
interface SheetLayout {
  columns: ColumnSpec[];
  /** Column letter for a key, e.g. 'K' for Current Value on the client layout. */
  col: (key: ColumnKey) => string;
  /** 1-based column index for a key. */
  index: (key: ColumnKey) => number;
  headerRow: number;
  sections: SectionLayout[];
  /** First and last rows of the section blocks: the range the summary and allocation tables SUMIF over. */
  firstBlockRow: number;
  lastBlockRow: number;
  totalRow: number;
  /** The line carrying the whole portfolio's value on a selection; null for a whole book. */
  fullPortfolioRow: number | null;
  /** On a selection given the full book's class values: the line stating each class's value. */
  fullClassRows: Partial<Record<AssetClass, number>>;
  /** Absolute reference every % of Total divides by. */
  denominatorRef: string;
  /** Absolute reference a class's % of Sleeve divides by. */
  sleeveRef: (assetClass: AssetClass) => string;
  /** The last row the layout occupies. */
  lastRow: number;
}

function layoutFor(
  columns: ColumnSpec[],
  byClass: Map<AssetClass, SheetRow[]>,
  hasCash: boolean,
  isSelection: boolean,
  withClassValues: boolean
): SheetLayout {
  const letters = new Map(columns.map((c, i) => [c.key, columnLetter(i + 1)]));
  const col = (key: ColumnKey) => {
    const letter = letters.get(key);
    if (!letter) throw new Error(`Holdings sheet has no '${key}' column`);
    return letter;
  };

  const headerRow = 1;
  let r = headerRow + 1;
  const sections: SectionLayout[] = [];
  for (const assetClass of SECTION_ORDER) {
    const rows = byClass.get(assetClass) ?? [];
    const withCash = assetClass === 'CASH' && hasCash;
    if (rows.length === 0 && !withCash) continue;
    const headingRow = r++;
    const positions = rows.map((row) => ({ row, r: r++ }));
    const cashRow = withCash ? r++ : null;
    sections.push({ assetClass, label: ASSET_CLASS_LABEL[assetClass], headingRow, positions, cashRow, subtotalRow: r++ });
  }
  const firstBlockRow = headerRow + 1;
  const lastBlockRow = r - 1;
  const totalRow = r++;
  const fullPortfolioRow = isSelection ? r++ : null;
  const fullClassRows: Partial<Record<AssetClass, number>> = {};
  if (isSelection && withClassValues) {
    for (const s of sections) fullClassRows[s.assetClass] = r++;
  }

  const value = col('value');
  const subtotalOf = new Map(sections.map((s) => [s.assetClass, s.subtotalRow]));
  return {
    columns,
    col,
    index: (key) => columns.findIndex((c) => c.key === key) + 1,
    headerRow,
    sections,
    firstBlockRow,
    lastBlockRow,
    totalRow,
    fullPortfolioRow,
    fullClassRows,
    denominatorRef: `$${value}$${fullPortfolioRow ?? totalRow}`,
    sleeveRef: (c) => `$${value}$${fullClassRows[c] ?? subtotalOf.get(c) ?? totalRow}`,
    lastRow: r - 1,
  };
}

/**
 * The value of the portfolio every % of Total on the sheet is a share of —
 * cash included, per the firm's reporting basis.
 *
 * Usually that is the sheet's own TOTAL: the rows plus cash. But the desk and
 * the client portal both export whatever the table shows, and a search or
 * selection hands over a subset whose weights are still shares of the whole
 * book. Dividing those by the subset would quietly rebase every percentage, so
 * the whole book's value is recovered from the caller's own weights (value ÷
 * weight) and the sheet prints it as a line of its own to divide by.
 *
 * Only a larger implied value counts: one at or below the sheet's own total is
 * the whole book, give or take rounding, or a caller that weighted against
 * invested value alone, which the cash-inclusive TOTAL already corrects.
 */
function portfolioDenominator(
  rows: HoldingsExportRow[],
  cashBalance: number
): { value: number; isSelection: boolean } {
  const positionsValue = rows.reduce((s, r) => s + r.currentValue, 0);
  const sheetTotal = positionsValue + cashBalance;
  const weight = rows.reduce((s, r) => s + r.allocPercent, 0) / 100;
  if (positionsValue <= 0 || weight <= 0) return { value: sheetTotal, isSelection: false };

  const implied = positionsValue / weight;
  return implied - sheetTotal > Math.max(1, sheetTotal * 1e-6)
    ? { value: implied, isSelection: true }
    : { value: sheetTotal, isSelection: false };
}

/**
 * Each row with cost, value and P&L worked exactly as the sheet's formulas
 * work them, so the cached results a non-recalculating viewer shows, the
 * gain/loss tints, the gradient and the allocation tables all agree with what
 * Excel computes on open. Callers already derive their figures this way, so
 * this changes nothing but floating-point noise.
 */
function asSheetComputes(rows: HoldingsExportRow[], portfolioValue: number): HoldingsExportRow[] {
  return rows.map((r) => {
    const costBasisTotal = r.quantity * r.averageCostBasis;
    const currentValue = r.quantity * r.lastPrice;
    const pl = currentValue - costBasisTotal;
    return {
      ...r,
      costBasisTotal,
      currentValue,
      pl,
      plPercent: costBasisTotal === 0 ? 0 : (pl / costBasisTotal) * 100,
      allocPercent: portfolioValue > 0 ? (currentValue / portfolioValue) * 100 : 0,
    };
  });
}

/** A row's asset class: the caller's, else the security master's on the quote, else inferred. */
function rowAssetClass(row: HoldingsExportRow, quote: MarketCapQuote | undefined): AssetClass {
  return (
    row.assetClass ??
    assetClassOf({
      symbol: capKey(row),
      name: row.name,
      sector: row.sector,
      assetCategory: quote?.assetCategory,
      instrumentType: quote?.instrumentType,
      quoteType: quote?.quoteType,
    })
  );
}

/** The Tier 1 table's label swatches: the equity book deepest, cash palest. */
const CLASS_SWATCH: Record<AssetClass, Swatch> = {
  EQUITY: tint(SOFT_BLUE.deep),
  FIXED_INCOME: tint(SOFT_BLUE.medium),
  COMMODITIES: tint(SOFT_BLUE.light),
  CASH: CASH_SWATCH,
};

/** A section heading's fill and a subtotal's: light navy, as the house total rows. */
const SECTION_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${LIGHT_NAVY}` } };
const SUBTOTAL_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };

/**
 * A client's positions laid out as the firm's reference sheet, in two tiers:
 *
 *   Tier 1, in the panel below the holdings: the Asset Class Summary (Cash,
 *   Commodities, Fixed Income, Equity), each class a share of the whole
 *   portfolio, summing to 100%.
 *
 *   Tier 2, the holdings: one section per asset class with its own subtotal.
 *   % of Sleeve, the primary weight, is each position's share of its own
 *   class, so every subtotal reads 100%; % of Total, muted beside it, is its
 *   share of the whole portfolio.
 *
 * Beside the summary, the Equity Sector and Equity Market Cap tables cover
 * equities only and weigh against the Equity sleeve.
 *
 * Every derived figure is a live formula — cost, value, P&L, %PL and both
 * weights on each line, the subtotals and TOTAL, and every table (SUMIF over
 * the Asset Class, Sector and Market Cap columns) — so the reader can
 * reconcile the sheet in Excel.
 *
 * `cashBalance` is the client's idle cash. When present it is a line of the
 * Cash section and part of the TOTAL, so the sheet foots to the actual
 * portfolio value.
 */
export function buildClientHoldingsWorkbook(
  clientName: string,
  rows: HoldingsExportRow[],
  cashBalance = 0,
  variant: 'client' | 'family' = 'client',
  options: StatementOptions = {}
): ExcelJS.Workbook {
  const caps = options.marketCaps;
  const denominator = portfolioDenominator(rows, cashBalance);
  const book: SheetRow[] = asSheetComputes(rows, denominator.value).map((row) => ({
    ...row,
    assetClass: rowAssetClass(row, caps?.[capKey(row)]),
  }));
  const byClass = new Map<AssetClass, SheetRow[]>();
  for (const row of book) byClass.set(row.assetClass, [...(byClass.get(row.assetClass) ?? []), row]);

  const fullClassValues = denominator.isSelection ? options.classValues : undefined;
  const hasCash = cashBalance > 0;
  const layout = layoutFor(columnsFor(variant, options.asOf), byClass, hasCash, denominator.isSelection, !!fullClassValues);
  const { columns } = layout;

  // What each sleeve's weights divide by: the sheet's own subtotal, or on a
  // selection the full book's class value when the caller supplied it.
  const sheetSleeve = (c: AssetClass) =>
    (byClass.get(c) ?? []).reduce((s, r) => s + r.currentValue, 0) + (c === 'CASH' && hasCash ? cashBalance : 0);
  const sleeveValue = (c: AssetClass) => fullClassValues?.[c] ?? sheetSleeve(c);
  const share = (v: number, whole: number) => (whole > 0 ? v / whole : 0);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Giriraj Global Consultants';
  wb.created = new Date();
  // Have Excel recompute every formula on open rather than trust the cached
  // results written here.
  wb.calcProperties.fullCalcOnLoad = true;

  const sheetName = variant === 'family' ? 'Family Holdings' : 'Holdings';
  // Sheet names cap at 31 characters; 'Family Holdings 30 Sep 2026' is 27.
  const sheet = wb.addWorksheet(options.asOf ? `${sheetName} ${formatStatementDate(options.asOf)}` : sheetName, {
    views: [{ showGridLines: false }],
  });
  sheet.columns = columns.map((c) => ({ width: c.width }));

  const headerRow = sheet.getRow(layout.headerRow);
  columns.forEach((spec, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = spec.header;
    cell.font = { name: FONT_NAME, size: HEADING_SIZE, bold: true };
    cell.fill = HEADER_FILL;
    cell.border = THIN_BORDER;
    cell.alignment = { horizontal: spec.align === 'left' ? 'left' : 'center', vertical: 'middle' };
  });
  headerRow.height = 20;

  const c = layout.col;
  const V = c('value');
  let srNo = 0;

  for (const section of layout.sections) {
    const { assetClass, label } = section;
    const sleeve = sleeveValue(assetClass);
    writeLine(sheet, layout, section.headingRow, { name: label }, { bold: true, fill: SECTION_FILL });

    for (const { row, r } of section.positions) {
      const quote = caps?.[capKey(row)];
      const added = writeLine(sheet, layout, r, {
        srNo: ++srNo,
        symbol: holdingCode(row.symbol),
        name: row.name?.trim() || holdingCode(row.symbol),
        accounts: row.accounts ?? 1,
        sector: sectorOf(row, quote),
        // Without quotes the band is unknown; blank says so, where 'Unclassified'
        // would claim every equity had been looked at.
        marketCap: caps ? capBucketOf(row, quote) : null,
        assetClass: label,
        quantity: row.quantity,
        averageCost: row.averageCostBasis,
        costTotal: formula(`${c('quantity')}${r}*${c('averageCost')}${r}`, row.costBasisTotal),
        price: row.lastPrice,
        value: formula(`${c('quantity')}${r}*${c('price')}${r}`, row.currentValue),
        pl: formula(`${V}${r}-${c('costTotal')}${r}`, row.pl),
        plPercent: formula(`IF(${c('costTotal')}${r}=0,0,${c('pl')}${r}/${c('costTotal')}${r})`, row.plPercent / 100),
        allocSleeve: formula(`${V}${r}/${layout.sleeveRef(assetClass)}`, share(row.currentValue, sleeve)),
        allocTotal: formula(`${V}${r}/${layout.denominatorRef}`, row.allocPercent / 100),
      });
      // %PL reads green on a gain and red on a loss, as in the reference sheet.
      added.getCell(layout.index('plPercent')).fill = row.pl >= 0 ? GAIN_FILL : LOSS_FILL;
    }
    applyAllocationGradient(sheet, layout, section, sleeve);

    if (section.cashRow !== null) {
      addCashRow(sheet, layout, section.cashRow, ++srNo, cashBalance, {
        sleeve: share(cashBalance, sleeve),
        total: share(cashBalance, denominator.value),
      });
    }
    addSubtotalRow(sheet, layout, section, sleeve, denominator.value, cashBalance);
  }

  addTotalRow(sheet, layout, book, cashBalance, denominator.value);
  if (layout.fullPortfolioRow !== null) {
    writeLine(sheet, layout, layout.fullPortfolioRow, { name: 'Full Portfolio Value', value: denominator.value }, { italic: true });
  }
  for (const section of layout.sections) {
    const r = layout.fullClassRows[section.assetClass];
    if (r === undefined) continue;
    writeLine(sheet, layout, r, { name: `Full ${section.label} Value`, value: sleeveValue(section.assetClass) }, { italic: true });
  }

  const notes = [
    ...(options.asOf ? [`Positions and closing prices as of ${formatStatementDate(options.asOf)}.`] : []),
    ...(denominator.isSelection
      ? [
          fullClassValues
            ? 'Selected positions only; % of Total is a share of the full portfolio value, and % of Sleeve and % of Equity are shares of the full asset class.'
            : 'Selected positions only; % of Total is a share of the full portfolio value. % of Sleeve and % of Equity are shares of the selected positions in each asset class.',
        ]
      : []),
    ...(options.notes ?? []),
  ];
  addStatementNotes(sheet, layout.lastRow + 1, notes);

  const block = (classifiedBy: ColumnKey, denominatorRef: string, filter?: TableSource['filter']): TableSource => ({
    classColumn: c(classifiedBy),
    valueColumn: V,
    firstRow: layout.firstBlockRow,
    lastRow: layout.lastBlockRow,
    denominatorRef,
    filter,
  });

  // The allocation panel, one blank row below the holdings and notes: the
  // Asset Class Summary (Tier 1), then the Equity Sector and Equity Market Cap
  // tables, side by side on the same rows.
  const blocksTop = layout.lastRow + notes.length + 2;

  // Every class, in the statement's order, against the whole portfolio. A
  // SUMIF over the Asset Class column, so it foots to the TOTAL line for line.
  writeAllocationTable(sheet, blocksTop, SUMMARY_FIRST_COL, block('assetClass', layout.denominatorRef), {
    title: 'Asset Class Summary',
    labelHeader: 'Asset Class',
    weightHeader: 'Allocation (%)',
    slices: SUMMARY_ORDER.map((ac) => {
      const value = sheetSleeve(ac);
      return { label: ASSET_CLASS_LABEL[ac], value, weight: share(value, denominator.value), swatch: CLASS_SWATCH[ac] };
    }),
    minWidths: [22, 13, 15],
  });

  // Each equity line is a SUMIFS over the equity rows only, against the
  // Equity sleeve, so both tables sum to 100% of equity.
  const equityRows = byClass.get('EQUITY') ?? [];
  if (equityRows.length > 0) {
    const equityValue = sleeveValue('EQUITY');
    const equityOnly = { column: c('assetClass'), value: ASSET_CLASS_LABEL.EQUITY };
    writeAllocationTable(sheet, blocksTop, SECTOR_FIRST_COL, block('sector', layout.sleeveRef('EQUITY'), equityOnly), {
      title: 'Equity Sector Allocation',
      labelHeader: 'Sector',
      weightHeader: '% of Equity',
      slices: buildSectorSlices(equityRows, equityValue, caps),
      minWidths: [22, 13, 15],
    });
    if (caps) {
      writeAllocationTable(sheet, blocksTop, MARKET_CAP_FIRST_COL, block('marketCap', layout.sleeveRef('EQUITY'), equityOnly), {
        title: 'Equity Market Cap Allocation',
        labelHeader: 'Market Cap',
        weightHeader: '% of Equity',
        slices: buildMarketCapSlices(equityRows, equityValue, caps),
        footnotes: marketCapFootnotes(equityRows, caps, options.asOf),
        minWidths: [16, 13, 15],
      });
    }
  }

  return wb;
}

/**
 * Writes one bordered line of the holdings block on row `rowNumber`, each
 * cell placed by column key and styled from its column's spec. Number formats
 * apply only where a cell holds something, so a blank stays blank rather than
 * reading as 0.
 */
function writeLine(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  rowNumber: number,
  cells: RowCells,
  style: { italic?: boolean; bold?: boolean; totalRule?: boolean; fill?: ExcelJS.Fill } = {}
): ExcelJS.Row {
  const { columns } = layout;
  const row = sheet.getRow(rowNumber);
  columns.forEach((spec, i) => {
    const cell = row.getCell(i + 1);
    cell.value = cells[spec.key] ?? null;
    cell.font = spec.muted
      ? { name: FONT_NAME, size: BODY_SIZE - 2, italic: !!style.italic, bold: !!style.bold, color: { argb: MUTED_TEXT } }
      : { name: FONT_NAME, size: BODY_SIZE, italic: !!style.italic, bold: !!style.bold };
    cell.border = style.totalRule
      ? { ...THIN_BORDER, top: { style: 'medium', color: { argb: 'FF000000' } } }
      : THIN_BORDER;
    cell.alignment = { horizontal: spec.align, vertical: 'middle' };
    if (spec.numFmt && cell.value !== null) cell.numFmt = spec.numFmt;
    if (style.fill) cell.fill = style.fill;
  });
  return row;
}

/**
 * Idle cash as a line of the Cash section. It carries a current value and
 * both weights but no cost basis or P&L — cash isn't a position that can gain
 * or lose, so those columns stay blank rather than reading as a flat 0%
 * return. Deliberately not part of the gradient, which ranks invested names.
 *
 * Its Sector and Market Cap read 'Cash', and its Asset Class the Cash class,
 * which is what the summary's Cash line SUMIFs on.
 */
function addCashRow(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  r: number,
  srNo: number,
  cashBalance: number,
  weights: { sleeve: number; total: number }
): void {
  const V = layout.col('value');
  const row = writeLine(
    sheet,
    layout,
    r,
    {
      srNo,
      symbol: 'CASH',
      name: 'Cash & Equivalents',
      sector: CASH,
      marketCap: CASH,
      assetClass: ASSET_CLASS_LABEL.CASH,
      value: cashBalance,
      allocSleeve: formula(`${V}${r}/${layout.sleeveRef('CASH')}`, weights.sleeve),
      allocTotal: formula(`${V}${r}/${layout.denominatorRef}`, weights.total),
    },
    { italic: true }
  );

  // A neutral fill keeps the cash weight legible without implying it belongs on
  // the green scale used to rank the invested positions.
  row.getCell(layout.index('allocSleeve')).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF0F0F0' },
  };
}

/**
 * Shades a section's % of Sleeve column from a pale to a deep green, the
 * largest position in the sleeve darkest. Written as explicit per-cell fills
 * rather than a conditional-formatting rule so the gradient survives in
 * viewers that don't evaluate colour scales (Google Sheets imports, Numbers,
 * most PDF converters). The weights come from the rows, not the cells, which
 * hold formulas.
 */
function applyAllocationGradient(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  section: SectionLayout,
  sleeveValue: number
): void {
  if (section.positions.length === 0) return;

  const values = section.positions.map(({ row }) => (sleeveValue > 0 ? row.currentValue / sleeveValue : 0));
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min;
  const allocColumn = layout.index('allocSleeve');

  values.forEach((value, i) => {
    // A single position (or an all-equal sleeve) has no spread to shade across,
    // so it takes the full-strength green rather than dividing by zero.
    const t = span > 0 ? (value - min) / span : 1;
    sheet.getRow(section.positions[i].r).getCell(allocColumn).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: greenAt(t) },
    };
  });
}

/**
 * Interpolates between the lightest and darkest green of the scale. `t` runs
 * 0 (smallest weight) to 1 (largest).
 */
function greenAt(t: number): string {
  const light = { r: 0xe8, g: 0xf5, b: 0xe9 };
  const dark = { r: 0x4c, g: 0xaf, b: 0x50 };
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `FF${hex(mix(light.r, dark.r))}${hex(mix(light.g, dark.g))}${hex(mix(light.b, dark.b))}`;
}

/**
 * A section's subtotal: its cost, value and P&L summed down the section (the
 * cash line has no cost or P&L, so it adds to value alone), its return off
 * those sums, and its weights summed — % of Sleeve to 100% on a whole book,
 * % of Total to the class's share of the portfolio.
 */
function addSubtotalRow(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  section: SectionLayout,
  sleeveValue: number,
  portfolioValue: number,
  cashBalance: number
): void {
  const { col } = layout;
  const first = section.headingRow + 1;
  const last = section.subtotalRow - 1;
  const t = section.subtotalRow;
  const rows = section.positions.map((p) => p.row);
  const cost = rows.reduce((s, r) => s + r.costBasisTotal, 0);
  const pl = rows.reduce((s, r) => s + r.pl, 0);
  const value = rows.reduce((s, r) => s + r.currentValue, 0) + (section.cashRow !== null ? cashBalance : 0);
  const sum = (key: ColumnKey, result: number) => formula(`SUM(${col(key)}${first}:${col(key)}${last})`, result);

  writeLine(
    sheet,
    layout,
    t,
    {
      name: `${section.label} Subtotal`,
      costTotal: sum('costTotal', cost),
      value: sum('value', value),
      pl: sum('pl', pl),
      plPercent: formula(`IF(${col('costTotal')}${t}=0,0,${col('pl')}${t}/${col('costTotal')}${t})`, cost ? pl / cost : 0),
      allocSleeve: sum('allocSleeve', sleeveValue > 0 ? value / sleeveValue : 0),
      allocTotal: sum('allocTotal', portfolioValue > 0 ? value / portfolioValue : 0),
    },
    { bold: true, fill: SUBTOTAL_FILL }
  );
}

/**
 * Bold TOTAL line, ruled off from the sections, adding up their subtotals.
 * Current value includes cash so the sheet foots to the portfolio value the
 * client sees; cost basis and P&L stay invested-only, which keeps the return
 * percentage a statement about the portfolio's performance rather than one
 * diluted by an uninvested balance. % of Total sums to 100%; % of Sleeve has
 * no meaning across sleeves and stays blank.
 */
function addTotalRow(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  book: HoldingsExportRow[],
  cashBalance: number,
  portfolioValue: number
): void {
  const totals = book.reduce(
    (acc, r) => ({
      costBasisTotal: acc.costBasisTotal + r.costBasisTotal,
      currentValue: acc.currentValue + r.currentValue,
      pl: acc.pl + r.pl,
    }),
    { costBasisTotal: 0, currentValue: 0, pl: 0 }
  );
  const bookValue = totals.currentValue + cashBalance;

  const { col, totalRow: t, sections } = layout;
  // The subtotals added together; a plain figure on an empty sheet.
  const across = (key: ColumnKey, result: number) =>
    sections.length > 0 ? formula(sections.map((s) => `${col(key)}${s.subtotalRow}`).join('+'), result) : result;

  writeLine(
    sheet,
    layout,
    t,
    {
      name: 'TOTAL',
      costTotal: across('costTotal', totals.costBasisTotal),
      value: across('value', bookValue),
      pl: across('pl', totals.pl),
      // Book-level return, computed off the totals rather than averaging the
      // per-row percentages, which would weight a tiny position like a large one.
      plPercent: formula(
        `IF(${col('costTotal')}${t}=0,0,${col('pl')}${t}/${col('costTotal')}${t})`,
        totals.costBasisTotal ? totals.pl / totals.costBasisTotal : 0
      ),
      allocTotal: across('allocTotal', portfolioValue > 0 ? bookValue / portfolioValue : 0),
    },
    { bold: true, totalRule: true }
  );
}

/**
 * Plain italic lines under the TOTAL, from row `firstRow`: the statement date,
 * then any disclosure. Written in the Name column, which is wide enough to
 * read and sits beside the figures they qualify.
 */
function addStatementNotes(sheet: ExcelJS.Worksheet, firstRow: number, notes: string[]): void {
  notes.forEach((note, i) => {
    const cell = sheet.getRow(firstRow + i).getCell(NAME_COLUMN_INDEX);
    cell.value = note;
    cell.font = { name: FONT_NAME, size: BODY_SIZE, italic: true };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
  });
}

/**
 * The allocation panel below the TOTAL: Asset Class Summary, Equity Sector,
 * Equity Market Cap, left to right on the same rows, one blank column between
 * each. Deliberately table-only — a pie beside them repeated the same numbers.
 *
 * The panel starts at the Name column rather than A: the narrow 'Sr No' width
 * clipped the labels, whereas Name is wide. Tables further right widen the
 * columns they borrow (minWidths) so their labels read in full.
 */
const SUMMARY_FIRST_COL = NAME_COLUMN_INDEX;
const SECTOR_FIRST_COL = SUMMARY_FIRST_COL + 4;
const MARKET_CAP_FIRST_COL = SECTOR_FIRST_COL + 4;

/**
 * Where an allocation table's lines read from on the holdings block above:
 * each line's value is a SUMIF of `valueColumn` over the rows whose
 * `classColumn` matches the line's label (and, with `filter`, whose `filter`
 * column matches its value too).
 */
interface TableSource {
  /** Holdings column the table classifies by: Asset Class, Sector or Market Cap. */
  classColumn: string;
  valueColumn: string;
  firstRow: number;
  /** Includes the cash line, whose classification reads 'Cash'. */
  lastRow: number;
  /** The absolute reference each line's weight divides by. */
  denominatorRef: string;
  /** A second condition: the equity tables count Asset Class = Equity rows only. */
  filter?: { column: string; value: string };
}

interface AllocationTable {
  title: string;
  /** Header over the label column ('Asset Class', 'Sector', 'Market Cap'). */
  labelHeader: string;
  /** Header over the weight column, naming its denominator ('% of Equity'). */
  weightHeader: string;
  /** Written in the order given. */
  slices: SectorSlice[];
  /** Italic lines under the table's TOTAL. */
  footnotes?: string[];
  /**
   * Minimum widths for the label, value and weight columns. The table borrows
   * columns sized for the positions above; where those are narrower than its
   * own headers, they are widened rather than letting '% of Equity' clip.
   */
  minWidths?: [number, number, number];
}

/**
 * Writes one allocation table — navy heading, navy header band, a row per
 * slice with its soft-blue swatch on the label, and a ruled light-navy TOTAL —
 * with its top-left corner at (`topRow`, `firstCol`). Written cell by cell
 * rather than appended, so two tables can share the same rows.
 *
 * Every figure is a formula: each line's value a SUMIF (SUMIFS, with a
 * filter) over the holdings block on its own label cell, its weight that
 * value over the table's denominator, and the TOTAL a SUM of the lines.
 */
function writeAllocationTable(
  sheet: ExcelJS.Worksheet,
  topRow: number,
  firstCol: number,
  source: TableSource,
  table: AllocationTable
): void {
  const { slices } = table;
  if (slices.length === 0) return;

  const [labelCol, valueCol, weightCol] = [firstCol, firstCol + 1, firstCol + 2];
  const [labelLetter, valueLetter, weightLetter] = [labelCol, valueCol, weightCol].map(columnLetter);
  const range = (column: string) => `$${column}$${source.firstRow}:$${column}$${source.lastRow}`;
  const classRange = range(source.classColumn);
  const valueRange = range(source.valueColumn);
  // An empty sheet has no block to sum over: its lines are plain zeros.
  const hasBlock = source.lastRow >= source.firstRow;
  const lineValue = (r: number, result: number): ExcelJS.CellValue =>
    !hasBlock
      ? result
      : source.filter
        ? formula(
            `SUMIFS(${valueRange},${classRange},${labelLetter}${r},${range(source.filter.column)},"${source.filter.value}")`,
            result
          )
        : formula(`SUMIF(${classRange},${labelLetter}${r},${valueRange})`, result);

  if (table.minWidths) {
    table.minWidths.forEach((min, i) => {
      const column = sheet.getColumn(firstCol + i);
      column.width = Math.max(column.width ?? 0, min);
    });
  }

  const solid = (hex: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${hex}` } });
  const hairline: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: `FF${HAIRLINE}` } };
  const navyRule = (style: ExcelJS.BorderStyle): Partial<ExcelJS.Border> => ({ style, color: { argb: `FF${NAVY}` } });

  type RowStyle = 'header' | 'body' | 'total';
  /**
   * Writes [label, value, weight] across the table's three columns on
   * `rowNumber`. Rules are horizontal only: the navy header carries none, body
   * lines a hairline beneath, and the TOTAL a medium navy rule above and a
   * double navy rule beneath, which closes the table.
   */
  const writeRow = (
    rowNumber: number,
    values: [string, ExcelJS.CellValue, ExcelJS.CellValue],
    style: RowStyle,
    figureFill: string = WHITE
  ) => {
    const row = sheet.getRow(rowNumber);
    values.forEach((value, i) => {
      const col = firstCol + i;
      const cell = row.getCell(col);
      cell.value = value;
      if (style === 'header') {
        cell.font = { name: FONT_NAME, size: EXCEL_HEADER_SIZE, bold: true, color: { argb: `FF${WHITE}` } };
        cell.fill = solid(NAVY);
        cell.border = {};
      } else if (style === 'total') {
        cell.font = { name: FONT_NAME, size: BODY_SIZE, bold: true, color: { argb: `FF${INK}` } };
        cell.fill = solid(LIGHT_NAVY);
        cell.border = { top: navyRule('medium'), bottom: navyRule('double') };
      } else {
        cell.font = { name: FONT_NAME, size: BODY_SIZE, color: { argb: `FF${INK}` } };
        cell.fill = solid(figureFill);
        cell.border = { bottom: hairline };
      }
      cell.alignment = {
        horizontal: col === labelCol ? 'left' : style === 'header' ? 'center' : 'right',
        vertical: 'middle',
      };
      if (style !== 'header' && col === valueCol) cell.numFmt = WHOLE_NUMBER;
      if (style !== 'header' && col === weightCol) cell.numFmt = WEIGHT_FORMAT;
    });
    return row;
  };

  const headingRow = sheet.getRow(topRow);
  const headingCell = headingRow.getCell(labelCol);
  headingCell.value = table.title;
  headingCell.font = { name: FONT_NAME, size: EXCEL_HEADER_SIZE, bold: true, color: { argb: `FF${NAVY}` } };
  headingRow.height = 20;

  const headerRow = writeRow(topRow + 1, [table.labelHeader, 'Value', table.weightHeader], 'header');
  headerRow.height = 22;

  const firstSliceRow = topRow + 2;
  slices.forEach((slice, i) => {
    const r = firstSliceRow + i;
    const row = writeRow(
      r,
      [slice.label, lineValue(r, slice.value), formula(`${valueLetter}${r}/${source.denominatorRef}`, slice.weight)],
      'body',
      i % 2 === 0 ? WHITE : ZEBRA
    );
    // The label cell carries the line's soft-blue tint; the figures stay on white.
    const label = row.getCell(labelCol);
    label.fill = solid(slice.swatch.fill);
    label.font = { name: FONT_NAME, size: BODY_SIZE, color: { argb: `FF${slice.swatch.text}` } };
  });

  const lastSliceRow = firstSliceRow + slices.length - 1;
  const totalRowNumber = lastSliceRow + 1;
  writeRow(
    totalRowNumber,
    [
      'TOTAL',
      formula(
        `SUM(${valueLetter}${firstSliceRow}:${valueLetter}${lastSliceRow})`,
        slices.reduce((s, x) => s + x.value, 0)
      ),
      formula(
        `SUM(${weightLetter}${firstSliceRow}:${weightLetter}${lastSliceRow})`,
        slices.reduce((s, x) => s + x.weight, 0)
      ),
    ],
    'total'
  );

  (table.footnotes ?? []).forEach((note, i) => {
    const cell = sheet.getRow(totalRowNumber + 1 + i).getCell(labelCol);
    cell.value = note;
    cell.font = { name: FONT_NAME, size: BODY_SIZE - 1, italic: true, color: { argb: `FF${SLATE}` } };
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
  });
}

/** Builds the workbook and hands it to the browser as an .xlsx download. */
export async function downloadClientHoldingsWorkbook(
  clientName: string,
  rows: HoldingsExportRow[],
  cashBalance = 0,
  options: StatementOptions = {}
): Promise<void> {
  const withCaps = await withMarketCaps(rows, options);
  const wb = buildClientHoldingsWorkbook(clientName, rows, cashBalance, 'client', withCaps);
  await saveWorkbook(wb, `${slugify(clientName)}-holdings${asOfSuffix(options)}.xlsx`);
}

/**
 * `options` with market caps for every row filled in, unless the caller
 * already supplied them. A failed lookup leaves them out and the workbook
 * drops the size-band table: the holdings are what the advisor came for, and
 * an outage at the quote source shouldn't block the export — nor should it
 * print a table claiming the whole book is unclassified.
 */
async function withMarketCaps(
  rows: HoldingsExportRow[],
  options: StatementOptions
): Promise<StatementOptions> {
  if (options.marketCaps || rows.length === 0) return options;
  try {
    const marketCaps = await marketApi.marketCaps([...new Set(rows.map(capKey))]);
    return { ...options, marketCaps };
  } catch (err) {
    console.warn('Market caps unavailable; exporting without the market-cap table', err);
    return options;
  }
}

/**
 * The merged household portfolio in the firm's reference format — the same
 * sheet an individual client gets (borders, Perpetua, whole numbers, the %PL
 * gain/loss tints, the allocation gradient and the sector and market-cap tables),
 * plus an "Accounts" column showing how many of the household's
 * mandates hold each name.
 *
 * `cashBalance` is the household's combined cash across every member account,
 * so the sheet foots to the same portfolio value the family drawer reports.
 */
export async function downloadFamilyHoldingsWorkbook(
  familyName: string,
  rows: HoldingsExportRow[],
  cashBalance = 0,
  options: StatementOptions = {}
): Promise<void> {
  const withCaps = await withMarketCaps(rows, options);
  const wb = buildClientHoldingsWorkbook(familyName, rows, cashBalance, 'family', withCaps);
  await saveWorkbook(wb, `${slugify(familyName)}-family-holdings${asOfSuffix(options)}.xlsx`);
}

function asOfSuffix(options: StatementOptions): string {
  return options.asOf ? `-as-of-${options.asOf}` : '';
}

function slugify(name: string): string {
  return name.replace(/[\s—–]+/g, '_').toLowerCase();
}

async function saveWorkbook(wb: ExcelJS.Workbook, filename: string): Promise<void> {
  applyWorkbookFont(wb);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

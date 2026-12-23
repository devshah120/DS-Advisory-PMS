import ExcelJS from 'exceljs';
import { applyWorkbookFont } from './excelFont';
import {
  PERCENT,
  RATE,
  fmtDay,
  saveWorkbook,
  writeBodyRow,
  writeHeaderRow,
  writeNote,
  writeSheetHead,
} from './taxExportStyle';
import {
  DISCLAIMER,
  drawAmountsCaption,
  drawBanner,
  drawFooter,
  drawIdentity,
  holdingCell,
  loadPdfFonts,
  newDoc,
  stampPageNumbers,
} from './pdfChrome';
import { houseTable } from './taxReportPdf';
import type { Market } from './market-scope';
import type { ScanRow, UsScanRow } from './market-scanner.api';
import {
  CRORE,
  MILLION,
  TAB_LABEL,
  averageVolume,
  describeFilters,
  heldByLabel,
  isUsRow,
  lookbackFor,
  symbolOf,
  volumeMultiple,
  type AnyScanRow,
  type Lookback,
  type ScanFilters,
  type ScanTab,
} from './marketScan';

/**
 * A scanner tab as a PDF or a workbook, in the house style: Perpetua, navy
 * headers, zebra rows, no currency text in any cell. The rows come in as the
 * screen shows them, filtered, searched and sorted.
 *
 * The US scan exports its own columns (dollar volume and sector in place of
 * rupee turnover and delivery, Held By in place of market cap) with US digit
 * grouping and a dollar caption. Held By is the count only; client names stay
 * out of a list that may be passed around.
 */

export interface ScanExport {
  /** Which book's scan the rows are; India when left out. */
  market?: Market;
  tab: ScanTab;
  filters: ScanFilters;
  asOf: string;
  rows: AnyScanRow[];
}

interface ScanColumn {
  header: string;
  width: number;
  /** Excel number format; left out for text. */
  format?: string;
  /** Percentages are percent figures here (2.5), and become fractions in Excel. */
  value: (r: AnyScanRow) => string | number | null;
}

const VOLUME = '#,##0';
const MULTIPLE = '0.00"x"';

/** The Indian scan's columns; `r` is always an NSE or BSE row here. */
const india = (value: (r: ScanRow) => string | number | null) => (r: AnyScanRow) => (isUsRow(r) ? null : value(r));
const us = (value: (r: UsScanRow) => string | number | null) => (r: AnyScanRow) => (isUsRow(r) ? value(r) : null);

function columnsFor(lookback: Lookback, market: Market): ScanColumn[] {
  if (market === 'US') {
    return [
      { header: 'Company', width: 42, value: (r) => r.name || symbolOf(r) },
      { header: 'Symbol', width: 12, value: symbolOf },
      { header: 'Exchange', width: 11, value: (r) => r.exchange },
      { header: 'Close', width: 12, format: RATE, value: (r) => r.close },
      { header: '1D Change %', width: 11, format: PERCENT, value: (r) => r.dayChangePct },
      { header: '52W High', width: 12, format: RATE, value: (r) => r.high52 },
      { header: '52W Low', width: 12, format: RATE, value: (r) => r.low52 },
      { header: 'From 52W High', width: 12, format: PERCENT, value: (r) => r.pctFromHigh },
      { header: 'Today Vol', width: 15, format: VOLUME, value: (r) => r.volume },
      { header: `Avg Vol (${lookback}D)`, width: 15, format: VOLUME, value: (r) => averageVolume(r, lookback) },
      { header: 'Vol Multiple (x)', width: 12, format: MULTIPLE, value: (r) => volumeMultiple(r, lookback) },
      { header: 'Dollar Vol ($M)', width: 14, format: RATE, value: us((r) => r.dollarVolume / MILLION) },
      { header: 'Sector', width: 22, value: us((r) => r.sector) },
      { header: 'Held By', width: 12, value: heldByLabel },
    ];
  }
  return [
    // The company leads, as on screen; the ticker follows it.
    { header: 'Company', width: 42, value: (r) => r.name || symbolOf(r) },
    { header: 'Symbol', width: 17, value: symbolOf },
    { header: 'Exchange', width: 11, value: (r) => r.exchange },
    { header: 'Market Cap (Cr)', width: 14, format: VOLUME, value: india((r) => (r.marketCapInr ? r.marketCapInr / CRORE : null)) },
    { header: 'Close', width: 12, format: RATE, value: (r) => r.close },
    { header: '1D Change %', width: 11, format: PERCENT, value: (r) => r.dayChangePct },
    { header: '52W High', width: 12, format: RATE, value: (r) => r.high52 },
    { header: '52W Low', width: 12, format: RATE, value: (r) => r.low52 },
    { header: 'From 52W High', width: 12, format: PERCENT, value: (r) => r.pctFromHigh },
    { header: 'Today Vol', width: 15, format: VOLUME, value: (r) => r.volume },
    { header: `Avg Vol (${lookback}D)`, width: 15, format: VOLUME, value: (r) => averageVolume(r, lookback) },
    { header: 'Vol Multiple (x)', width: 12, format: MULTIPLE, value: (r) => volumeMultiple(r, lookback) },
    { header: 'Turnover (Cr)', width: 13, format: RATE, value: india((r) => r.turnoverInr / CRORE) },
    { header: 'Delivery %', width: 11, format: PERCENT, value: india((r) => r.deliveryPct) },
  ];
}

const marketOf = (x: ScanExport): Market => x.market ?? 'INDIA';
const currencyOf = (x: ScanExport) => (marketOf(x) === 'US' ? 'USD' : 'INR');

const fileName = (x: ScanExport, ext: string) =>
  `market-scanner-${marketOf(x) === 'US' ? 'us-' : ''}${TAB_LABEL[x.tab].toLowerCase().replace(/\s+/g, '-')}-${x.asOf}.${ext}`;

export function buildScanWorkbook(x: ScanExport): ExcelJS.Workbook {
  const columns = columnsFor(lookbackFor(x.tab, x.filters), marketOf(x));
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Orbit360';
  wb.created = new Date();
  const sheet = wb.addWorksheet(TAB_LABEL[x.tab], {
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  sheet.columns = columns.map((c) => ({ width: c.width }));

  let row = writeSheetHead(sheet, columns.length, {
    lines: [
      ['Market Scanner', TAB_LABEL[x.tab]],
      ['Prices as at', fmtDay(x.asOf)],
      ['Filters', describeFilters(x.tab, x.filters, marketOf(x))],
    ],
    currency: currencyOf(x),
  });
  // The head merges a line across six columns; the filters in words can run longer.
  const filterRow = row - 2;
  sheet.unMergeCells(filterRow, 2, filterRow, 6);
  sheet.mergeCells(filterRow, 2, filterRow, columns.length);

  const headerRow = row;
  row = writeHeaderRow(
    sheet,
    row,
    columns.map((c) => c.header),
    columns.map((c) => !!c.format),
  );
  x.rows.forEach((r, i) => {
    writeBodyRow(
      sheet,
      row,
      columns.map((c) => {
        const v = c.value(r);
        return c.format === PERCENT && typeof v === 'number' ? v / 100 : v;
      }),
      columns.map((c) => c.format),
      i,
    );
    row += 1;
  });
  sheet.autoFilter = {
    from: { row: headerRow, column: 1 },
    to: { row: Math.max(headerRow, row - 1), column: columns.length },
  };
  sheet.views = [{ state: 'frozen', xSplit: 1, ySplit: headerRow }];
  sheet.pageSetup.printTitlesRow = `${headerRow}:${headerRow}`;

  writeNote(sheet, row + 1, columns.length, DISCLAIMER);
  applyWorkbookFont(wb);
  return wb;
}

export async function downloadScanWorkbook(x: ScanExport): Promise<void> {
  await saveWorkbook(buildScanWorkbook(x), fileName(x, 'xlsx'));
}

/** Lakh grouping on the Indian scan (1,23,45,678), thousands on the US scan (12,345,678). */
const decimals = (dp: number, locale: 'en-IN' | 'en-US') =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp });
const FORMATS = {
  INDIA: { twoDp: decimals(2, 'en-IN'), whole: decimals(0, 'en-IN') },
  US: { twoDp: decimals(2, 'en-US'), whole: decimals(0, 'en-US') },
};

function pdfCell(c: ScanColumn, r: AnyScanRow, market: Market): string {
  const { twoDp, whole } = FORMATS[market];
  const v = c.value(r);
  if (v === null) return '';
  if (typeof v === 'string') return v;
  if (c.format === VOLUME) return whole.format(v);
  if (c.format === PERCENT) return `${twoDp.format(v)}%`;
  if (c.format === MULTIPLE) return `${twoDp.format(v)}x`;
  return twoDp.format(v);
}

export async function downloadScanPdf(x: ScanExport): Promise<void> {
  await loadPdfFonts();
  const market = marketOf(x);
  const columns = columnsFor(lookbackFor(x.tab, x.filters), market);
  const doc = newDoc('landscape');
  let y = drawBanner(doc);
  y = drawIdentity(
    doc,
    `Market Scanner: ${TAB_LABEL[x.tab]}`,
    new Date(`${x.asOf}T00:00:00`),
    describeFilters(x.tab, x.filters, market),
    y,
    'Prices as at',
  );
  y = drawAmountsCaption(doc, currencyOf(x), y) + 8;
  // In the PDF the ticker is set small under the company, as on screen, so
  // the Symbol column folds into the first.
  const shown = columns.filter((c) => c.header !== 'Symbol');
  y = houseTable(
    doc,
    y,
    shown.map((c) => c.header),
    x.rows.map((r) =>
      shown.map((c, i) =>
        i === 0 ? holdingCell(symbolOf(r), r.name, { top: 4, bottom: 4, left: 4, right: 4 }) : pdfCell(c, r, market),
      ),
    ),
    {
      numeric: shown.flatMap((c, i) => (c.format ? [i] : [])),
      // The US list ends in Held By, whose text needs a set width.
      widths: { 0: 150, 1: 40, ...(market === 'US' ? { [shown.length - 1]: 42 } : {}) },
      fontSize: 7.5,
    },
  );
  drawFooter(doc, y, currencyOf(x), []);
  stampPageNumbers(doc);
  doc.save(fileName(x, 'pdf'));
}

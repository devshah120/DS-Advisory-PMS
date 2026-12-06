import type ExcelJS from 'exceljs';
import { EXCEL_BODY_SIZE, EXCEL_FONT, EXCEL_HEADER_SIZE, EXCEL_TITLE_SIZE, HOLDING_ROW_HEIGHT } from './excelFont';
import { BORDER_COLOR, INK, LIGHT_NAVY, MUTED, NAVY, ZEBRA, amountsCaption } from './performanceExport';

/**
 * The house style for the tabular tax workbooks (capital gains, Schedule
 * 112A, Schedule FA): a navy banner carrying the firm's name alone, an
 * identity block, one right-aligned amounts caption, navy column headers with
 * white text, zebra body rows and light-navy totals. Every figure is #0F172A;
 * the sign of a number carries its direction, never its colour.
 *
 * The palette and caption come from performanceExport.ts so the Performance
 * statement and the tax reports cannot drift apart.
 */

const WHITE = 'FFFFFFFF';

export const BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: BORDER_COLOR } },
  bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
  left: { style: 'thin', color: { argb: BORDER_COLOR } },
  right: { style: 'thin', color: { argb: BORDER_COLOR } },
};

/** Amounts to the paisa / cent, plain leading minus, no currency text. */
export const AMOUNT = '#,##0.00;-#,##0.00';
/** Whole units, for headline tiles. */
export const AMOUNT_WHOLE = '#,##0;-#,##0';
/** Exchange rates and per-share prices. */
export const RATE = '#,##0.00';
export const PERCENT = '0.00%';
export const DATE = 'dd-mm-yyyy';
/** Share counts: integers stay integers, fractional US lots keep their decimals. */
export const QUANTITY = 'General';

export const solid = (argb: string): ExcelJS.Fill => ({
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb },
});

/** "FY 2026–27" — the Indian financial year named the way the return names it. */
export function fyLabel(fiscalYear: number): string {
  return `FY ${fiscalYear - 1}–${String(fiscalYear).slice(-2)}`;
}

/** The reporting year's long name for either book. */
export function taxYearLabel(fiscalYear: number, market: string): string {
  return market === 'INDIA' ? fyLabel(fiscalYear) : `CY ${fiscalYear}`;
}

const IST_OFFSET_MS = 330 * 60_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * The Indian calendar day an API date falls on, as YYYY-MM-DD.
 *
 * Ledger instants come in two conventions, UTC midnight and IST midnight
 * (18:30 UTC the day before), so slicing the ISO string would show an
 * IST-midnight trade a day early. A bare YYYY-MM-DD passes through unchanged.
 */
export function istDay(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** "01 Apr 2026", spelled from the Indian calendar day. */
export function fmtDay(iso: string): string {
  const [y, m, d] = istDay(iso).split('-');
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

/** An API date → a Date Excel stores as that Indian calendar day. */
export function excelDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  return new Date(`${istDay(iso)}T00:00:00.000Z`);
}

export interface SheetIdentity {
  /** e.g. ['Client', 'Mrugesh Patel'] */
  lines: Array<[string, string]>;
  currency: string;
}

/**
 * Banner, identity lines and the amounts caption across `width` columns.
 * Returns the first free row.
 */
export function writeSheetHead(
  sheet: ExcelJS.Worksheet,
  width: number,
  identity: SheetIdentity,
): number {
  sheet.mergeCells(1, 1, 1, width);
  const banner = sheet.getCell(1, 1);
  banner.value = 'GIRIRAJ GLOBAL CONSULTANTS';
  banner.font = { name: EXCEL_FONT, size: EXCEL_TITLE_SIZE, bold: true, color: { argb: WHITE } };
  banner.fill = solid(NAVY);
  banner.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sheet.getRow(1).height = 34;
  sheet.getRow(2).height = 7.5;

  let row = 3;
  for (const [label, value] of identity.lines) {
    const l = sheet.getCell(row, 1);
    l.value = label;
    l.font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, color: { argb: MUTED } };
    l.alignment = { horizontal: 'left', vertical: 'middle' };
    sheet.mergeCells(row, 2, row, Math.max(2, Math.min(width, 6)));
    const v = sheet.getCell(row, 2);
    v.value = value;
    v.font = {
      name: EXCEL_FONT,
      size: row === 3 ? EXCEL_HEADER_SIZE : EXCEL_BODY_SIZE,
      bold: true,
      color: { argb: INK },
    };
    v.alignment = { horizontal: 'left', vertical: 'middle' };
    sheet.getRow(row).height = 19.5;
    row += 1;
  }

  const captionFrom = Math.max(1, width - 3);
  sheet.mergeCells(row, captionFrom, row, width);
  const caption = sheet.getCell(row, captionFrom);
  caption.value = amountsCaption(identity.currency);
  caption.font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, italic: true, color: { argb: MUTED } };
  caption.alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getRow(row).height = 18;
  return row + 1;
}

/** A navy section bar across `width` columns. Returns the next row. */
export function writeSectionBar(sheet: ExcelJS.Worksheet, row: number, width: number, title: string): number {
  sheet.mergeCells(row, 1, row, width);
  const cell = sheet.getCell(row, 1);
  cell.value = title;
  cell.font = { name: EXCEL_FONT, size: EXCEL_HEADER_SIZE, bold: true, color: { argb: WHITE } };
  cell.fill = solid(NAVY);
  cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sheet.getRow(row).height = 21.75;
  return row + 1;
}

/** Navy column headers with white text. `rightFrom` right-aligns numeric columns (1-based). */
export function writeHeaderRow(
  sheet: ExcelJS.Worksheet,
  row: number,
  headers: string[],
  numeric: boolean[] = [],
): number {
  headers.forEach((h, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = h;
    cell.font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, bold: true, color: { argb: WHITE } };
    cell.fill = solid(NAVY);
    cell.border = BORDER;
    cell.alignment = {
      horizontal: numeric[i] ? 'right' : 'left',
      vertical: 'middle',
      wrapText: true,
    };
  });
  sheet.getRow(row).height = 32;
  return row + 1;
}

/** A literal, or a live formula carrying its cached result. */
/** Rich text is a holding cell (`holdingRichText`): name, then the ticker beneath it. */
export type CellValue = string | number | Date | null | ExcelJS.CellFormulaValue | ExcelJS.CellRichTextValue;

/**
 * One body row. `formats[i]` is the number format for column i (undefined for
 * text). Zebra-banded by `index`; `total` makes it a bold light-navy row.
 */
export function writeBodyRow(
  sheet: ExcelJS.Worksheet,
  row: number,
  values: CellValue[],
  formats: Array<string | undefined>,
  index: number,
  total = false,
): ExcelJS.Row {
  const fill = total ? solid(LIGHT_NAVY) : solid(index % 2 === 1 ? ZEBRA : WHITE);
  values.forEach((value, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = value;
    cell.font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, bold: total, color: { argb: INK } };
    cell.fill = fill;
    cell.border = BORDER;
    const fmt = formats[i];
    if (fmt) cell.numFmt = fmt;
    const twoLine = !!value && typeof value === 'object' && 'richText' in value;
    cell.alignment = {
      horizontal: fmt && fmt !== DATE ? 'right' : 'left',
      vertical: 'middle',
      wrapText: twoLine || undefined,
    };
    if (twoLine) {
      const r = sheet.getRow(row);
      r.height = Math.max(r.height ?? 0, HOLDING_ROW_HEIGHT);
    }
  });
  return sheet.getRow(row);
}

/** A muted one-line note (a data caveat), merged across `width`. Returns the next row. */
export function writeNote(sheet: ExcelJS.Worksheet, row: number, width: number, text: string): number {
  sheet.mergeCells(row, 1, row, width);
  const cell = sheet.getCell(row, 1);
  cell.value = text;
  cell.font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, italic: true, color: { argb: MUTED } };
  cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
  sheet.getRow(row).height = Math.max(18, Math.ceil(text.length / 150) * 15);
  return row + 1;
}

/** The single closing line every tax workbook carries. */
export const TAX_FOOTER = 'Generated for informational and reporting purposes only.';

/** "01 Apr 2026 – 31 Mar 2027" from two ISO dates. */
export function periodRange(from: string, to: string): string {
  return `${fmtDay(from)} – ${fmtDay(to)}`;
}

/** Triggers a browser download of a built workbook. */
export async function saveWorkbook(wb: ExcelJS.Workbook, filename: string): Promise<void> {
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

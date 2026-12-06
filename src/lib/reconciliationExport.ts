import ExcelJS from 'exceljs';
import type { jsPDF } from 'jspdf';
import { autoTable, type RowInput } from 'jspdf-autotable';
import {
  BORDER,
  INK,
  LIGHT_NAVY,
  MARGIN,
  MUTED,
  NAVY,
  PDF_FONT,
  RULE_W,
  WHITE,
  ZEBRA,
  drawAmountsCaption,
  drawBanner,
  drawFooter,
  drawIdentity,
  drawHoldingCode,
  holdingCell,
  drawSectionTitle,
  loadPdfFonts,
  newDoc,
  stampPageNumbers,
} from './pdfChrome';
import { applyWorkbookFont } from './excelFont';
import {
  AMOUNT,
  AMOUNT_WHOLE,
  QUANTITY,
  RATE,
  TAX_FOOTER,
  fmtDay,
  saveWorkbook,
  solid,
  writeBodyRow,
  writeHeaderRow,
  writeNote,
  writeSectionBar,
  writeSheetHead,
} from './taxExportStyle';
import { LIGHT_NAVY as XL_LIGHT_NAVY, INK as XL_INK, MUTED as XL_MUTED } from './performanceExport';
import { EXCEL_BODY_SIZE, EXCEL_FONT, EXCEL_HEADER_SIZE } from './excelFont';
import {
  STATUS_LABEL,
  type ReconciliationReport,
  type ReconciliationRow,
} from '@/services/reconciliationEngine';

/**
 * The reconciliation report as a PDF and a workbook, on the firm's chrome:
 * Perpetua, the navy banner reading GIRIRAJ GLOBAL CONSULTANTS, one amounts
 * caption instead of a currency prefix on every figure, navy headers, zebra
 * rows and light-navy totals. No colour on figures. A status is a word, not a
 * red or green cell.
 *
 * Both read the same ReconciliationReport the screen renders.
 */

export interface ReconciliationExportMeta {
  /** The uploaded statement's file name. */
  statementName: string;
  /** e.g. "Zerodha Console" when known; otherwise omitted. */
  sheetName?: string;
}

const MATCH_BASIS: Record<NonNullable<ReconciliationRow['matchedBy']>, string> = {
  ISIN: 'ISIN',
  ISIN_SYMBOL: 'ISIN via symbol',
  TICKER: 'Symbol',
};

function numberFormatter(currency: string, dp: number): (n: number | null | undefined) => string {
  const nf = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
  return (n) => {
    if (n === null || n === undefined || !Number.isFinite(n)) return '';
    const body = nf.format(Math.abs(n));
    return n < 0 && body !== nf.format(0) ? `-${body}` : body;
  };
}

/** Whole shares stay whole; fractional US lots keep up to four decimals. Signed when asked. */
function qtyFormatter(currency: string): (n: number, signed?: boolean) => string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return (n, signed = false) => {
    const abs = Math.abs(n);
    if (abs < 1e-9) return '0';
    const body =
      Math.abs(abs - Math.round(abs)) < 1e-9
        ? Math.round(abs).toLocaleString(locale)
        : abs.toLocaleString(locale, { maximumFractionDigits: 4 });
    if (n < 0) return `-${body}`;
    return signed ? `+${body}` : body;
  };
}

function fileStem(report: ReconciliationReport): string {
  const name = report.clientName.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').toLowerCase() || 'client';
  return `${name}-holdings-reconciliation-${report.asOfDate}`;
}

/* ── PDF ─────────────────────────────────────────────────────────────────── */

const contentW = (doc: jsPDF) => doc.internal.pageSize.getWidth() - MARGIN * 2;

function drawKpiBand(doc: jsPDF, y: number, tiles: Array<{ label: string; value: string; sub?: string }>): number {
  const gutter = 10;
  const w = (contentW(doc) - gutter * (tiles.length - 1)) / tiles.length;
  const h = 50;
  tiles.forEach((t, i) => {
    const x = MARGIN + i * (w + gutter);
    doc.setFillColor(...LIGHT_NAVY);
    doc.rect(x, y, w, h, 'F');
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(t.label.toUpperCase(), x + 10, y + 15);
    doc.setFont(PDF_FONT, 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...INK);
    doc.text(t.value, x + 10, y + 34);
    if (t.sub) {
      doc.setFont(PDF_FONT, 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(...MUTED);
      doc.text(t.sub, x + 10, y + 44);
    }
  });
  return y + h + 18;
}

function houseTable(
  doc: jsPDF,
  y: number,
  head: string[],
  body: RowInput[],
  opts: { foot?: RowInput[]; numeric: number[]; widths?: Record<number, number> },
): number {
  const columnStyles: Record<number, any> = {};
  for (const i of opts.numeric) columnStyles[i] = { halign: 'right' };
  for (const [i, w] of Object.entries(opts.widths ?? {})) {
    columnStyles[Number(i)] = { ...(columnStyles[Number(i)] ?? {}), cellWidth: w };
  }
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: MARGIN },
    tableWidth: contentW(doc),
    theme: 'plain',
    head: [head],
    body,
    foot: opts.foot,
    showFoot: 'lastPage',
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 8, valign: 'middle' },
    footStyles: { fillColor: LIGHT_NAVY, textColor: INK, fontStyle: 'bold', fontSize: 8 },
    alternateRowStyles: { fillColor: ZEBRA },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      textColor: INK,
      lineColor: BORDER,
      lineWidth: RULE_W,
      cellPadding: { top: 4, bottom: 4, left: 4, right: 4 },
      overflow: 'linebreak',
    },
    columnStyles,
    didParseCell: (data) => {
      if ((data.section === 'head' || data.section === 'foot') && opts.numeric.includes(data.column.index)) {
        data.cell.styles.halign = 'right';
      }
    },
    didDrawCell: drawHoldingCode,
  });
  return (doc as any).lastAutoTable.finalY + 18;
}

export async function downloadReconciliationPdf(
  report: ReconciliationReport,
  meta: ReconciliationExportMeta,
): Promise<void> {
  await loadPdfFonts();
  const doc = newDoc('landscape');
  const s = report.summary;
  const whole = numberFormatter(report.currency, 0);
  const money = numberFormatter(report.currency, 2);
  const qtyText = qtyFormatter(report.currency);

  let y = drawBanner(doc, 'Holdings Reconciliation');
  y = drawIdentity(
    doc,
    report.clientName,
    new Date(`${report.asOfDate}T00:00:00`),
    `GGC holdings at the ${fmtDay(report.asOfDate)} close against ${meta.statementName}${
      meta.sheetName ? ` (${meta.sheetName})` : ''
    }`,
    y,
  );
  y = drawAmountsCaption(doc, report.currency, y) + 8;

  y = drawKpiBand(doc, y, [
    { label: 'Total Securities Checked', value: String(s.total) },
    { label: 'Matched', value: String(s.matched) },
    {
      label: 'Discrepancies',
      value: String(s.discrepancies),
      sub: `${s.byStatus.QTY_MISMATCH} mismatched · ${s.byStatus.MISSING_IN_GGC} missing in GGC · ${s.byStatus.MISSING_IN_DEMAT} missing in demat`,
    },
    {
      label: 'Net Unreconciled Value',
      value: whole(s.netUnreconciledValue),
      sub: `Gross ${whole(s.grossUnreconciledValue)}${s.unpriced ? ` · ${s.unpriced} unpriced` : ''}`,
    },
  ]);

  // The security leads with its ticker set small beneath it, as on screen.
  const head = ['Security', 'ISIN', 'GGC Qty', 'Demat Qty', 'Difference', 'Price', 'Value Impact', 'Status'];
  const numeric = [2, 3, 4, 5, 6];
  const widths = { 0: 150, 1: 78, 2: 60, 3: 60, 4: 60, 5: 62, 6: 72, 7: 78 };
  const line = (r: ReconciliationRow): RowInput => [
    holdingCell(r.displaySymbol, r.company, { top: 4, bottom: 4, left: 4, right: 4 }),
    r.isin ?? '',
    qtyText(r.ggcQty),
    qtyText(r.dematQty),
    r.status === 'MATCHED' ? '0' : qtyText(r.diff, true),
    money(r.price),
    r.status === 'MATCHED' ? '' : whole(r.valueImpact),
    STATUS_LABEL[r.status],
  ];

  const open = report.rows.filter((r) => r.status !== 'MATCHED');
  const matched = report.rows.filter((r) => r.status === 'MATCHED');

  y = drawSectionTitle(doc, 'Discrepancies', y, 80);
  if (open.length === 0) {
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text('Every security on the statement agrees with the GGC book.', MARGIN, y + 4);
    y += 26;
  } else {
    y = houseTable(doc, y, head, open.map(line), {
      numeric,
      widths,
      foot: [[{ content: 'Net Unreconciled Value', colSpan: 6 }, whole(s.netUnreconciledValue), '']],
    });
  }

  if (matched.length > 0) {
    y = drawSectionTitle(doc, 'Matched', y, 80);
    y = houseTable(doc, y, head, matched.map(line), { numeric, widths });
  }

  drawFooter(doc, y, report.currency, []);
  stampPageNumbers(doc);
  doc.save(`${fileStem(report)}.pdf`);
}

/* ── Workbook ────────────────────────────────────────────────────────────── */

const COLUMNS: Array<{ header: string; width: number; numeric: boolean }> = [
  // The security leads, as on screen; its ticker follows, smaller and grey.
  { header: 'Security', width: 38, numeric: false },
  { header: 'Symbol', width: 16, numeric: false },
  { header: 'ISIN', width: 16, numeric: false },
  { header: 'GGC Qty', width: 13, numeric: true },
  { header: 'Demat Qty', width: 13, numeric: true },
  { header: 'Difference', width: 13, numeric: true },
  { header: 'Price', width: 13, numeric: true },
  { header: 'Value Impact', width: 16, numeric: true },
  { header: 'Status', width: 18, numeric: false },
  { header: 'Matched By', width: 16, numeric: false },
];

/**
 * Difference and Value Impact are live formulas over the quantity and price
 * cells, as the holdings workbook's are. An adviser who corrects a quantity
 * in the sheet sees the gap and the total move with it.
 */
export function buildReconciliationWorkbook(
  report: ReconciliationReport,
  meta: ReconciliationExportMeta,
): ExcelJS.Workbook {
  const s = report.summary;
  const width = COLUMNS.length;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Giriraj Global Consultants';
  wb.created = new Date();
  // exceljs drops a cached result of 0, so the matched rows' formulas would
  // open blank in a viewer that does not recalculate. Excel recalculates on load.
  wb.calcProperties.fullCalcOnLoad = true;

  const sheet = wb.addWorksheet('Reconciliation', { views: [{ showGridLines: false }] });
  sheet.columns = COLUMNS.map((c) => ({ width: c.width }));

  let row = writeSheetHead(sheet, width, {
    lines: [
      ['Client', report.clientName],
      ['Reconciliation Date', fmtDay(report.asOfDate)],
      ['Statement', meta.sheetName ? `${meta.statementName} (${meta.sheetName})` : meta.statementName],
    ],
    currency: report.currency,
  });
  row += 1;

  // Summary band: the four KPIs, label over figure, on light navy.
  const kpis: Array<[string, number, string]> = [
    ['Total Securities Checked', s.total, '0'],
    ['Matched', s.matched, '0'],
    ['Discrepancies', s.discrepancies, '0'],
    ['Net Unreconciled Value', s.netUnreconciledValue, AMOUNT_WHOLE],
  ];
  const span = 2;
  kpis.forEach(([label, value, fmt], i) => {
    const c0 = 1 + i * span;
    sheet.mergeCells(row, c0, row, c0 + span - 1);
    sheet.mergeCells(row + 1, c0, row + 1, c0 + span - 1);
    const l = sheet.getCell(row, c0);
    l.value = label.toUpperCase();
    l.font = { name: EXCEL_FONT, size: 9, color: { argb: XL_MUTED } };
    l.fill = solid(XL_LIGHT_NAVY);
    l.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    const v = sheet.getCell(row + 1, c0);
    v.value = value;
    v.numFmt = fmt;
    v.font = { name: EXCEL_FONT, size: EXCEL_HEADER_SIZE + 2, bold: true, color: { argb: XL_INK } };
    v.fill = solid(XL_LIGHT_NAVY);
    v.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  });
  sheet.getRow(row).height = 18;
  sheet.getRow(row + 1).height = 26;
  row += 3;

  const writeTable = (title: string, rows: ReconciliationRow[], withTotal: boolean) => {
    row = writeSectionBar(sheet, row, width, title);
    row = writeHeaderRow(
      sheet,
      row,
      COLUMNS.map((c) => c.header),
      COLUMNS.map((c) => c.numeric),
    );
    const first = row;
    rows.forEach((r, i) => {
      const values = [
        r.company || r.displaySymbol,
        r.displaySymbol,
        r.isin ?? '',
        r.ggcQty,
        r.dematQty,
        { formula: `E${row}-D${row}`, result: r.diff },
        r.price,
        r.price === null ? null : { formula: `F${row}*G${row}`, result: r.valueImpact ?? 0 },
        STATUS_LABEL[r.status],
        r.matchedBy ? MATCH_BASIS[r.matchedBy] : '',
      ] as Parameters<typeof writeBodyRow>[2];
      writeBodyRow(sheet, row, values, [undefined, undefined, undefined, QUANTITY, QUANTITY, QUANTITY, RATE, AMOUNT], i);
      sheet.getCell(row, 2).font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE - 2, color: { argb: XL_MUTED } };
      row += 1;
    });
    if (withTotal && rows.length > 0) {
      const last = row - 1;
      writeBodyRow(
        sheet,
        row,
        [
          'Net Unreconciled Value',
          '',
          '',
          '',
          '',
          '',
          '',
          { formula: `SUM(H${first}:H${last})`, result: s.netUnreconciledValue },
          '',
          '',
        ],
        [undefined, undefined, undefined, undefined, undefined, undefined, undefined, AMOUNT],
        0,
        true,
      );
      row += 1;
    }
    row += 1;
  };

  const open = report.rows.filter((r) => r.status !== 'MATCHED');
  const matched = report.rows.filter((r) => r.status === 'MATCHED');
  if (open.length > 0) writeTable('Discrepancies', open, true);
  else row = writeNote(sheet, row, width, 'Every security on the statement agrees with the GGC book.') + 1;
  if (matched.length > 0) writeTable('Matched', matched, false);

  if (s.unpriced > 0) {
    row = writeNote(
      sheet,
      row,
      width,
      `${s.unpriced} discrepanc${s.unpriced === 1 ? 'y has' : 'ies have'} no market price and ${
        s.unpriced === 1 ? 'is' : 'are'
      } excluded from the net unreconciled value.`,
    );
  }
  const footer = sheet.getCell(row, 1);
  footer.value = TAX_FOOTER;
  footer.font = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, italic: true, color: { argb: XL_MUTED } };

  return wb;
}

export async function downloadReconciliationWorkbook(
  report: ReconciliationReport,
  meta: ReconciliationExportMeta,
): Promise<void> {
  const wb = buildReconciliationWorkbook(report, meta);
  applyWorkbookFont(wb);
  await saveWorkbook(wb, `${fileStem(report)}.xlsx`);
}

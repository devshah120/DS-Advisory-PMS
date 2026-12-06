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
  drawHoldingCode,
  holdingCell,
  drawIdentity,
  drawSectionTitle,
  loadPdfFonts,
  newDoc,
  stampPageNumbers,
} from './pdfChrome';
import { CapitalGainsReport, ScheduleFaReport } from '@/types/reports';
import { SCHEDULE_112A_COLUMNS, capitalGainsCaveats, capitalGainsFileStem, rowNotes, termLabel } from './capitalGainsExport';
import { fmtDay, periodRange, taxYearLabel } from './taxExportStyle';
import { SCHEDULE_FA_COLUMNS, scheduleFaCaveats, scheduleFaFileStem, scheduleFaPeriod } from './scheduleFaExport';

/**
 * The two tax reports as PDFs, on the firm's chrome: Perpetua throughout, the
 * navy banner with the firm's name alone, one amounts caption, navy table
 * headers, zebra rows and light-navy totals. Landscape, because Schedule 112A
 * and Table A3 are wide schedules and wrapping their figures would make them
 * harder to transcribe, not easier.
 *
 * Every figure comes from the same report object the screen and the workbook
 * use, so the three cannot disagree.
 */

const contentW = (doc: jsPDF) => doc.internal.pageSize.getWidth() - MARGIN * 2;

const lots = (n: number) => `${n} lot${n === 1 ? '' : 's'}`;

/** Grouped figure with a plain leading minus; never "-0.00". */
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

const qty = (n: number) =>
  Number.isInteger(n) ? n.toLocaleString('en-IN') : n.toLocaleString('en-US', { maximumFractionDigits: 6 });

/** The KPI band: equal light-navy tiles, label over figure. Returns the y below it. */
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

/** The house table: navy header, zebra body, light-navy foot. Returns the y below it. */
export function houseTable(
  doc: jsPDF,
  y: number,
  head: string[],
  body: RowInput[],
  opts: { foot?: RowInput[]; numeric?: number[]; widths?: Record<number, number>; fontSize?: number } = {},
): number {
  const fontSize = opts.fontSize ?? 8;
  const columnStyles: Record<number, any> = {};
  for (const i of opts.numeric ?? []) columnStyles[i] = { halign: 'right' };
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
    headStyles: {
      fillColor: NAVY,
      textColor: WHITE,
      fontStyle: 'bold',
      fontSize,
      valign: 'middle',
    },
    footStyles: { fillColor: LIGHT_NAVY, textColor: INK, fontStyle: 'bold', fontSize },
    alternateRowStyles: { fillColor: ZEBRA },
    styles: {
      font: 'helvetica',
      fontSize,
      textColor: INK,
      lineColor: BORDER,
      lineWidth: RULE_W,
      cellPadding: { top: 4, bottom: 4, left: 4, right: 4 },
      overflow: 'linebreak',
    },
    columnStyles,
    didParseCell: (data) => {
      // Numeric headers sit over their figures.
      if (data.section === 'head' && (opts.numeric ?? []).includes(data.column.index)) {
        data.cell.styles.halign = 'right';
      }
      if (data.section === 'foot' && (opts.numeric ?? []).includes(data.column.index)) {
        data.cell.styles.halign = 'right';
      }
    },
    // Prints the ticker under any holdingCell; a no-op on every other cell.
    didDrawCell: drawHoldingCode,
  });
  return (doc as any).lastAutoTable.finalY + 18;
}

/* ── Capital gains & Schedule 112A ───────────────────────────────────────── */

export async function downloadCapitalGainsPdf(report: CapitalGainsReport): Promise<void> {
  await loadPdfFonts();
  const doc = newDoc('landscape');
  const s = report.summary;
  const money = numberFormatter(report.currency, 2);
  const whole = numberFormatter(report.currency, 0);

  let y = drawBanner(doc);
  const period = s
    ? `${taxYearLabel(s.fiscalYear, report.market)} · ${periodRange(s.periodStart, s.periodEnd)}`
    : 'No realized activity';
  y = drawIdentity(doc, report.clientName, new Date(), `Capital Gains Statement · ${period} · FIFO cost basis`, y);
  y = drawAmountsCaption(doc, report.currency, y) + 8;

  if (!s) {
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text('No shares were sold in this period.', MARGIN, y + 10);
    drawFooter(doc, y + 20, report.currency, []);
    stampPageNumbers(doc);
    doc.save(`${capitalGainsFileStem(report)}.pdf`);
    return;
  }

  const est = report.taxEstimate;
  y = drawKpiBand(doc, y, [
    { label: 'Realized STCG', value: whole(s.shortTerm.net), sub: lots(s.shortTerm.transactions) },
    { label: 'Realized LTCG', value: whole(s.longTerm.net), sub: lots(s.longTerm.transactions) },
    { label: 'Intraday P&L', value: whole(s.intraday.net), sub: lots(s.intraday.transactions) },
    est
      ? { label: 'Estimated Tax Liability', value: whole(est.estimatedTax), sub: 'Before surcharge and cess' }
      : { label: 'Net Capital Gains', value: whole(s.capitalGains.net), sub: 'Short + long term' },
  ]);

  if (est) {
    y = drawSectionTitle(doc, 'Estimated Tax', y, 80);
    y = houseTable(
      doc,
      y,
      ['Head', 'Section', 'Rate', 'Gains', 'Set-off', 'Exemption', 'Taxable', 'Tax'],
      est.lines.map((l) => [
        l.label,
        l.section,
        l.rate === null ? 'Slab' : `${(l.rate * 100).toFixed(2)}%`,
        money(l.gains),
        money(l.setOff),
        money(l.exemption),
        money(l.taxable),
        l.tax === null ? 'Slab' : money(l.tax),
      ]),
      {
        numeric: [2, 3, 4, 5, 6, 7],
        foot: [
          ['Estimated tax, before surcharge and cess', '', '', '', '', money(est.exemptionUsed), '', money(est.estimatedTax)],
          ['Income taxed at slab rate (not included above)', '', '', '', '', '', '', money(est.slabIncome)],
        ],
      },
    );
  }

  y = drawSectionTitle(doc, 'Realized Gains', y, 80);
  y = houseTable(
    doc,
    y,
    ['Holding', 'ISIN', 'Buy Date', 'Sell Date', 'Qty', 'Buy Price', 'Sell Price', 'Holding Days', 'Type', 'Realized Gain', 'Notes'],
    s.rows.map((r) => [
      holdingCell(r.ticker, report.instruments[r.ticker]?.name, { top: 4, bottom: 4, left: 4, right: 4 }),
      report.instruments[r.ticker]?.isin ?? '',
      fmtDay(r.acquiredOn),
      fmtDay(r.soldOn),
      qty(r.quantity),
      money(r.costPerShare),
      money(r.proceedsPerShare),
      String(r.holdingDays),
      termLabel(r),
      money(r.gain),
      rowNotes(r).join('; '),
    ]),
    {
      numeric: [4, 5, 6, 7, 9],
      widths: { 0: 120, 10: 150 },
      fontSize: 7.5,
      foot: [['Total', '', '', '', '', '', '', '', '', money(s.total.net), '']],
    },
  );

  const s112 = report.schedule112A;
  if (s112 && s112.rows.length > 0) {
    y = drawSectionTitle(doc, 'Schedule 112A', y, 90);
    y = houseTable(
      doc,
      y,
      [...SCHEDULE_112A_COLUMNS],
      s112.rows.map((r) => [
        r.isin ?? '',
        r.name,
        qty(r.quantity),
        money(r.salePricePerShare),
        money(r.fullValueOfConsideration),
        money(r.costWithoutIndexation),
        money(r.costOfAcquisition),
        r.fmvPerShare === null ? (r.fmvRequired ? 'Required' : '') : money(r.fmvPerShare),
        r.totalFmv === null ? '' : money(r.totalFmv),
        money(r.transferExpenditure),
        money(r.totalDeductions),
        money(r.balance),
      ]),
      {
        numeric: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        // The expenditure header is the longest; pinned so it wraps instead of
        // taking the width the figures need.
        widths: { 0: 66, 1: 104, 9: 78 },
        fontSize: 7,
        foot: [
          [
            'Total',
            '',
            qty(s112.totals.quantity),
            '',
            money(s112.totals.fullValueOfConsideration),
            money(s112.totals.costWithoutIndexation),
            money(s112.totals.costOfAcquisition),
            '',
            money(s112.totals.totalFmv),
            money(s112.totals.transferExpenditure),
            money(s112.totals.totalDeductions),
            money(s112.totals.balance),
          ],
        ],
      },
    );
  }

  drawFooter(doc, y - 10, report.currency, capitalGainsCaveats(report));
  stampPageNumbers(doc);
  doc.save(`${capitalGainsFileStem(report)}.pdf`);
}

/* ── Schedule FA, Table A3 ───────────────────────────────────────────────── */

export async function downloadScheduleFaPdf(report: ScheduleFaReport): Promise<void> {
  await loadPdfFonts();
  const doc = newDoc('landscape');
  const money = numberFormatter('INR', 0);

  let y = drawBanner(doc);
  y = drawIdentity(
    doc,
    report.clientName,
    new Date(),
    `Schedule FA · Table A3 · ${scheduleFaPeriod(report)} · SBI TT buying rate on each event date`,
    y,
  );
  y = drawAmountsCaption(doc, 'INR', y) + 8;

  y = drawKpiBand(doc, y, [
    { label: 'Entities', value: String(report.rows.length) },
    { label: 'Initial Value', value: money(report.totals.initialValueInr) },
    { label: 'Closing Balance', value: money(report.totals.closingValueInr), sub: report.provisional ? `As of ${fmtDay(report.periodEnd)}` : '31 Dec' },
    { label: 'Dividends + Proceeds', value: money(report.totals.dividendsInr + report.totals.proceedsInr) },
  ]);

  y = drawSectionTitle(doc, 'Table A3 · Foreign Equity and Debt Interest', y, 80);
  y = houseTable(
    doc,
    y,
    [...SCHEDULE_FA_COLUMNS],
    report.rows.map((r) => [
      `${r.countryName} (${r.countryCode})`,
      r.entityName,
      r.acquiredOn ? fmtDay(r.acquiredOn) : '',
      money(r.initialValueInr),
      r.peakValueInr === null ? 'Not available' : money(r.peakValueInr),
      money(r.closingValueInr),
      money(r.dividendsInr),
      money(r.proceedsInr),
    ]),
    {
      numeric: [3, 4, 5, 6, 7],
      widths: { 0: 112, 1: 170 },
      foot: [
        [
          'Total',
          '',
          '',
          money(report.totals.initialValueInr),
          '',
          money(report.totals.closingValueInr),
          money(report.totals.dividendsInr),
          money(report.totals.proceedsInr),
        ],
      ],
    },
  );

  drawFooter(doc, y - 10, 'INR', scheduleFaCaveats(report));
  stampPageNumbers(doc);
  doc.save(`${scheduleFaFileStem(report)}.pdf`);
}

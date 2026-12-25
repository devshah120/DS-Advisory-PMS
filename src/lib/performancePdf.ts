import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import type { PeriodReturn, PortfolioAsOf } from './portfolio-history.api';
import type { FamilyPeriodReturn } from './family-performance.api';
import {
  BORDER,
  COL_W,
  CONTENT_W,
  drawAmountsCaption,
  drawBanner,
  drawIdentity,
  drawRupee,
  drawHoldingCode,
  holdingCell,
  amountFormatter,
  GUTTER,
  INK,
  LIGHT_NAVY,
  loadPdfFonts,
  MARGIN,
  MUTED,
  NAVY,
  newDoc,
  PAGE_H,
  PAGE_W,
  PDF_FONT,
  RULE_W,
  stampPageNumbers,
  WHITE,
  ZEBRA,
} from './pdfChrome';
import {
  familyLeftPanels,
  familyRightLines,
  familyTimeFrameLabel,
  fmtLongDate,
  headlineLabel,
  memberReturn,
  NOT_AVAILABLE,
  periodLeftPanels,
  periodNotes,
  periodRightLines,
  periodTimeFrameLabel,
  scopedFileLabel,
  STATEMENT_FOOTER,
  type Line,
} from './performanceExport';
import { returnBasis, signedPct } from './returnBasis';
import { formatPct } from './utils';
import { ATTRIBUTION_COLUMNS, bridgeText, tableTotal } from './attributionView';
import { isMutualFundSymbol } from './asset-class';
import { equityCurveImage } from './equityCurveChart';
import { CHART_NAVY, CHART_SLATE } from './chartTheme';
import {
  CLAMP_MARK,
  EMPTY_CELL,
  type EquityCurve,
  type PerformanceInsights,
  type PerformanceMatrix,
  type SecurityAttribution,
  type SecurityAttributionRow,
  benchmarkRowLabel,
  matrixCell,
  matrixNotes,
} from './performance-insights.api';

/**
 * The Performance Summary as a PDF — the client-facing rendering of the exact
 * statement `performanceExport.ts` builds as a workbook.
 *
 * `performanceExport.ts` owns WHAT the statement says (which figures, in which
 * order, under which labels) and this file owns only HOW that is drawn. The
 * frame — Perpetua, the navy palette, the banner and the page footer — comes
 * from `pdfChrome.ts`, shared with every other client document.
 */

type Money = (n: number) => string;

/** Signed, two decimals, everywhere a rate is printed. */
const rateText = (v: number) => signedPct(v, 2);
/** Unsigned two decimals, for weights and other shares. */
const shareText = (v: number) => formatPct(v * 100);

/** Shared table styling: Perpetua, ink text, 0.5pt slate rules. */
const TABLE_STYLES = {
  font: PDF_FONT,
  fontSize: 9.5,
  cellPadding: { top: 4.5, bottom: 4.5, left: 6, right: 6 },
  lineColor: BORDER,
  lineWidth: RULE_W,
  textColor: INK,
  overflow: 'linebreak' as const,
};

const HEAD_STYLES = {
  fillColor: NAVY,
  textColor: WHITE,
  fontStyle: 'bold' as const,
  fontSize: 9.5,
  lineColor: NAVY,
  lineWidth: RULE_W,
};

const FOOT_STYLES = {
  fillColor: LIGHT_NAVY,
  textColor: INK,
  fontStyle: 'bold' as const,
  fontSize: 9.5,
  lineColor: BORDER,
  lineWidth: RULE_W,
};

/** Renders one panel line's value the way its `kind` says it should read. */
function lineValue(line: Line, money: Money): string {
  const { value, kind } = line;
  if (value === null || value === undefined) return NOT_AVAILABLE;
  if (typeof value === 'string') return value;
  if (value instanceof Date) return fmtLongDate(value);
  switch (kind) {
    case 'money':
      return money(value);
    case 'percent':
      return rateText(value);
    case 'percentPlain':
      return shareText(value);
    default:
      return String(value);
  }
}

/** One titled panel of label/value rows: navy header, zebra rows, light-navy totals. */
function drawPanel(
  doc: jsPDF,
  opts: { title: string; lines: Line[]; x: number; y: number; width: number; money: Money },
): number {
  const { title, lines, x, y, width, money } = opts;

  autoTable(doc, {
    startY: y,
    margin: { left: x, right: PAGE_W - x - width },
    tableWidth: width,
    theme: 'plain',
    head: [[{ content: title, colSpan: 2 }]],
    body: lines.map((l) => [l.label, lineValue(l, money)]),
    headStyles: { ...HEAD_STYLES, cellPadding: { top: 5, bottom: 5, left: 6, right: 6 } },
    styles: TABLE_STYLES,
    columnStyles: {
      0: { cellWidth: width * 0.56 },
      1: { cellWidth: width * 0.44, halign: 'right' },
    },
    didParseCell: (data) => {
      if (data.section !== 'body') return;
      const line = lines[data.row.index];
      if (!line) return;

      if (line.total) {
        data.cell.styles.fillColor = LIGHT_NAVY;
        data.cell.styles.fontStyle = 'bold';
      } else {
        data.cell.styles.fillColor = data.row.index % 2 === 0 ? WHITE : ZEBRA;
      }

      // A reason string is prose, not a figure: left-aligned and smaller.
      if (data.column.index === 1 && line.kind === 'text' && typeof line.value === 'string' && line.value.length > 24) {
        data.cell.styles.halign = 'left';
        data.cell.styles.fontSize = 8.5;
        data.cell.styles.fontStyle = 'italic';
      }
    },
  });

  return (doc as any).lastAutoTable.finalY as number;
}

/**
 * The KPI band: the headline return, the benchmark and alpha, all on the same
 * basis from `returnBasis()` — period figures under a year, per-annum at a year
 * or more — so the three always reconcile (return − benchmark = alpha).
 */
function drawHeadline(
  doc: jsPDF,
  r: PeriodReturn | FamilyPeriodReturn,
  y: number,
): number {
  const b = returnBasis(r);
  const h = 62;
  const third = CONTENT_W / 3;

  doc.setFillColor(...LIGHT_NAVY);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(RULE_W);
  doc.rect(MARGIN, y, CONTENT_W, h, 'FD');
  doc.line(MARGIN + third, y + 10, MARGIN + third, y + h - 10);
  doc.line(MARGIN + third * 2, y + 10, MARGIN + third * 2, y + h - 10);

  const caption = (x: number, text: string) => {
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(text.toUpperCase(), x, y + 16);
  };
  const figure = (x: number, v: number | null, size: number) => {
    doc.setFont(PDF_FONT, 'bold');
    if (v === null) {
      // Never 0.00%: a zero claims "measured, and flat", which is false here.
      doc.setFontSize(12);
      doc.setTextColor(...MUTED);
      doc.text(NOT_AVAILABLE, x, y + 38);
      return;
    }
    doc.setFontSize(size);
    doc.setTextColor(...INK);
    doc.text(`${rateText(v)}${b.suffix}`, x, y + 40);
  };
  const sub = (x: number, text: string) => {
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(text, third - 24)[0], x, y + 53);
  };

  const x1 = MARGIN + 12;
  const x2 = MARGIN + third + 12;
  const x3 = MARGIN + third * 2 + 12;

  caption(x1, headlineLabel(r));
  figure(x1, b.portfolio, 22);
  if (b.portfolio === null && r.returnReason) sub(x1, r.returnReason);

  caption(x2, 'Benchmark');
  figure(x2, b.benchmark, 16);
  sub(x2, r.benchmark?.name ?? r.benchmark?.code ?? 'No benchmark configured');

  caption(x3, 'Alpha');
  figure(x3, b.alpha, 16);
  sub(x3, 'Portfolio less benchmark');

  return y + h + 14;
}

/** Lays the two panel columns side by side and returns the lower of the two. */
function drawTwoColumns(
  doc: jsPDF,
  y: number,
  leftPanels: Array<{ title: string; lines: Line[] }>,
  rightLines: Line[],
  money: Money,
): number {
  let leftY = y;
  leftPanels.forEach((panel, i) => {
    leftY = drawPanel(doc, {
      title: panel.title,
      lines: panel.lines,
      x: MARGIN,
      y: i === 0 ? y : leftY + 12,
      width: COL_W,
      money,
    });
  });

  const rightY = drawPanel(doc, {
    title: 'PERFORMANCE METRICS',
    lines: rightLines,
    x: MARGIN + COL_W + GUTTER,
    y,
    width: COL_W,
    money,
  });

  return Math.max(leftY, rightY);
}

/** Material caveats, if any, set small beneath the panels. */
function drawNotes(doc: jsPDF, y: number, notes: string[]): void {
  if (!notes.length) return;
  doc.setFont(PDF_FONT, 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  let cursor = y + 16;
  for (const note of notes) {
    const wrapped = doc.splitTextToSize(note, CONTENT_W) as string[];
    doc.text(wrapped, MARGIN, cursor);
    cursor += wrapped.length * 10;
  }
}

/**
 * A full-width detail table on the same portrait page as the summary, under a
 * navy title bar, with its column headers in light navy beneath. A long table
 * continues onto further portrait pages, repeating both header rows, so the
 * document never switches orientation part-way through.
 */
function detailHead(title: string, columns: string[], firstNumericCol: number) {
  return [
    [{ content: title, colSpan: columns.length, styles: { ...HEAD_STYLES, halign: 'left' as const } }],
    columns.map((c, i) => ({
      content: c,
      styles: {
        fillColor: LIGHT_NAVY,
        textColor: INK,
        fontStyle: 'bold' as const,
        lineColor: BORDER,
        lineWidth: RULE_W,
        halign: i >= firstNumericCol ? ('right' as const) : ('left' as const),
      },
    })),
  ];
}

/** Space between the summary panels and the detail table below them. */
const SECTION_GAP = 22;
/** Room kept clear above the page footer stamp. */
const FOOTER_CLEARANCE = 44;

/** The growth chart's plot size in points, full content width. */
const CURVE_W = CONTENT_W;
const CURVE_H = 120;

/**
 * Cumulative growth of 100, between the KPI band and the matrix on page 1. The
 * plot is a picture; the title and the legend with both closing values are
 * live text, so they stay sharp and searchable.
 */
function drawGrowth(doc: jsPDF, curve: EquityCurve, image: string, currency: string, y: number): number {
  const barH = 19;
  doc.setFillColor(...NAVY);
  doc.rect(MARGIN, y, CONTENT_W, barH, 'F');
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...WHITE);
  const base = y + 12.5;
  let x = MARGIN + 6;
  const head = 'CUMULATIVE GROWTH OF ';
  doc.text(head, x, base);
  x += doc.getTextWidth(head);
  if (currency === 'INR') {
    doc.setDrawColor(...WHITE);
    x += drawRupee(doc, x + 2, base, 9.5) + 2;
    doc.text('100', x, base);
  } else {
    doc.text(currency === 'USD' ? '$100' : `${currency} 100`, x, base);
  }

  const last = curve.points[curve.points.length - 1];
  const legendY = y + barH + 13;
  let cursor = MARGIN + 6;
  const entry = (label: string, value: number, color: string, width: number, dash: number[]) => {
    doc.setDrawColor(color);
    doc.setLineWidth(width);
    doc.setLineDashPattern(dash, 0);
    doc.line(cursor, legendY - 2.6, cursor + 20, legendY - 2.6);
    doc.setLineDashPattern([], 0);
    cursor += 25;
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(label, cursor, legendY);
    cursor += doc.getTextWidth(label) + 5;
    doc.setFont(PDF_FONT, 'bold');
    doc.setTextColor(...INK);
    doc.text(value.toFixed(2), cursor, legendY);
    cursor += doc.getTextWidth(value.toFixed(2)) + 20;
  };
  entry('Portfolio', last.portfolio, CHART_NAVY, 2, []);
  if (last.benchmark !== null) {
    entry(curve.benchmark?.name ?? 'Benchmark', last.benchmark, CHART_SLATE, 1.5, [4, 2.5]);
  }

  const top = legendY + 5;
  doc.addImage(image, 'PNG', MARGIN, top, CURVE_W, CURVE_H, undefined, 'FAST');

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(RULE_W);
  doc.rect(MARGIN, y, CONTENT_W, top + CURVE_H - y, 'S');
  return top + CURVE_H + 12;
}

/**
 * The multi-period matrix, full width under the KPI band on page 1: one column
 * per horizon, Portfolio / Benchmark / Net Alpha down the side. Each column is
 * on its own basis (period MWRR under a year, XIRR p.a. at a year or more, the
 * latter headed "p.a."); a horizon older than the mandate prints "—".
 */
function drawMatrix(doc: jsPDF, m: PerformanceMatrix, y: number): number {
  const cells = m.columns.map(matrixCell);
  const cellText = (v: number | null) => (v === null ? EMPTY_CELL : rateText(v));
  const labelW = CONTENT_W * 0.22;
  const colW = (CONTENT_W - labelW) / m.columns.length;

  const rows: Array<[string, (i: number) => number | null]> = [
    ['Portfolio Return', (i) => cells[i].portfolio],
    [benchmarkRowLabel(m), (i) => cells[i].benchmark],
    ['Net Alpha', (i) => cells[i].alpha],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'plain',
    head: [
      [
        { content: 'MULTI-PERIOD PERFORMANCE', styles: { halign: 'left' as const } },
        ...m.columns.map((c, i) => ({
          content: `${c.label}${cells[i].clamped ? CLAMP_MARK : ''}${cells[i].annual ? ' p.a.' : ''}`,
          styles: { halign: 'right' as const },
        })),
      ],
    ],
    body: rows.map(([label, pick]) => [label, ...m.columns.map((_, i) => cellText(pick(i)))]),
    headStyles: { ...HEAD_STYLES, fontSize: 8.5, cellPadding: { top: 5, bottom: 5, left: 5, right: 5 } },
    styles: { ...TABLE_STYLES, fontSize: 9, cellPadding: { top: 4, bottom: 4, left: 5, right: 5 } },
    columnStyles: Object.fromEntries([
      [0, { cellWidth: labelW }],
      ...m.columns.map((_, i) => [i + 1, { cellWidth: colW, halign: 'right' as const }]),
    ]),
    didParseCell: (data) => {
      if (data.section !== 'body') return;
      const alpha = data.row.index === rows.length - 1;
      data.cell.styles.fillColor = alpha ? LIGHT_NAVY : data.row.index % 2 === 0 ? WHITE : ZEBRA;
      if (alpha) data.cell.styles.fontStyle = 'bold';
      if (data.column.index > 0 && data.cell.raw === EMPTY_CELL) data.cell.styles.textColor = MUTED;
    },
  });

  let cursor = (doc as any).lastAutoTable.finalY as number;
  doc.setFont(PDF_FONT, 'italic');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  for (const note of matrixNotes(m)) {
    cursor += 10;
    doc.text(note, MARGIN, cursor);
  }
  return cursor + 12;
}

/**
 * Top 5 Contributors and Bottom 5 Detractors, side by side under a navy bar
 * each, then the one line that ties them to the statement: every security's
 * gain, the account-level charges, and the Net Gain they sum to.
 */
function drawAttribution(doc: jsPDF, a: SecurityAttribution, money: Money, y: number): number {
  // A row carries the name, possibly wrapped, and the ticker beneath it.
  const tableH = 16 * 3 + 26 * Math.max(1, a.top.length, a.bottom.length) + 42;
  let top = y + SECTION_GAP;
  if (top + tableH > PAGE_H - FOOTER_CLEARANCE) {
    doc.addPage();
    top = MARGIN;
  }

  const ret = (v: number | null) => (v === null ? EMPTY_CELL : rateText(v));
  const weight = (v: number | null) => (v === null ? EMPTY_CELL : shareText(v));
  const pad = { top: 3.5, bottom: 3.5, left: 4, right: 4 };

  const side = (title: string, rows: SecurityAttributionRow[], x: number, empty: string) => {
    const total = tableTotal(rows);
    autoTable(doc, {
      startY: top,
      margin: { left: x, right: PAGE_W - x - COL_W, bottom: FOOTER_CLEARANCE },
      tableWidth: COL_W,
      theme: 'plain',
      pageBreak: 'avoid',
      head: detailHead(title, [...ATTRIBUTION_COLUMNS], 1),
      body: rows.length
        ? rows.map((r) => [
            holdingCell(r.symbol, r.name, pad, { suffix: r.status === 'sold' ? '(sold)' : undefined }),
            weight(r.avgWeight),
            ret(r.returnPct),
            money(r.gain),
            ret(r.contribution),
          ])
        : [[{ content: empty, colSpan: 5, styles: { halign: 'center' as const, textColor: MUTED } }]],
      foot: rows.length
        ? [[{ content: `Total of ${rows.length} shown`, colSpan: 3 }, money(total.gain), ret(total.contribution)]]
        : undefined,
      footStyles: { fillColor: LIGHT_NAVY, textColor: INK, fontStyle: 'bold', fontSize: 8, halign: 'right' },
      styles: { ...TABLE_STYLES, fontSize: 8, cellPadding: pad },
      headStyles: { fontSize: 8 },
      didDrawCell: drawHoldingCode,
      columnStyles: {
        // Contribution gets the room its one-word heading needs; the two-word
        // headings wrap between their words.
        0: { cellWidth: COL_W * 0.3, fontStyle: 'bold' },
        1: { cellWidth: COL_W * 0.14, halign: 'right' },
        2: { cellWidth: COL_W * 0.16, halign: 'right' },
        3: { cellWidth: COL_W * 0.18, halign: 'right' },
        4: { cellWidth: COL_W * 0.22, halign: 'right' },
      },
      alternateRowStyles: { fillColor: ZEBRA },
    });
    return (doc as any).lastAutoTable.finalY as number;
  };

  const leftY = side('TOP 5 CONTRIBUTORS', a.top, MARGIN, 'No security gained over this period');
  const rightY = side('BOTTOM 5 DETRACTORS', a.bottom, MARGIN + COL_W + GUTTER, 'No security lost over this period');

  let cursor = Math.max(leftY, rightY) + 12;
  const parts = [`All ${a.rows.length} securities ${money(a.securitiesGain)}`];
  if (Math.round(a.unattributedGain) !== 0) parts.push(`Fees & charges ${money(a.unattributedGain)}`);
  parts.push(`Net Gain ${money(a.portfolioGain)}`);
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(parts.join('   ·   '), MARGIN, cursor);
  if (a.bridge) {
    cursor += 12;
    doc.text(bridgeText(a.bridge, money), MARGIN, cursor);
  }
  cursor += 4;
  return cursor;
}

const HOLDINGS_PAD = { top: 4, bottom: 4, left: 4, right: 4 };

/** The holdings detail, under the summary, ranked by market value. */
function drawHoldingsTable(doc: jsPDF, asOf: PortfolioAsOf, money: Money, y: number): number {
  const positions = [...asOf.positions].sort((a, b) => b.marketValue - a.marketValue);
  // A NAV is often under 100, where whole rupees would hide the gain per unit.
  const unitPrice = (ticker: string, n: number) =>
    isMutualFundSymbol(ticker)
      ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : money(n);

  autoTable(doc, {
    startY: y + SECTION_GAP,
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: FOOTER_CLEARANCE },
    theme: 'plain',
    showHead: 'everyPage',
    head: detailHead(
      `HOLDINGS AS AT ${fmtLongDate(asOf.asOfDate).toUpperCase()}`,
      ['Holding', 'Sector', 'Quantity', 'Avg Cost', 'Close', 'Market Value', 'Cost Basis', 'Unrealized', 'Weight'],
      2,
    ),
    body: positions.map((p) => [
      holdingCell(p.ticker, p.name, HOLDINGS_PAD),
      p.sector || '—',
      p.quantity.toLocaleString('en-IN', { maximumFractionDigits: 4 }),
      unitPrice(p.ticker, p.averageCost),
      unitPrice(p.ticker, p.closingPrice),
      money(p.marketValue),
      money(p.costBasisTotal),
      money(p.unrealizedGain),
      shareText(p.weight),
    ]),
    foot: [[
      'TOTAL',
      '',
      '',
      '',
      '',
      money(asOf.holdingsValue),
      money(asOf.totalCost),
      money(asOf.unrealizedGain),
      shareText(positions.reduce((s, p) => s + p.weight, 0)),
    ]],
    footStyles: FOOT_STYLES,
    styles: { ...TABLE_STYLES, fontSize: 8.5, cellPadding: HOLDINGS_PAD },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: CONTENT_W * 0.24 },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
    },
    alternateRowStyles: { fillColor: ZEBRA },
    didParseCell: (data) => {
      if (data.section === 'foot' && data.column.index >= 2) data.cell.styles.halign = 'right';
    },
    didDrawCell: drawHoldingCode,
  });
  return (doc as any).lastAutoTable.finalY as number;
}

/**
 * The per-account breakdown, under the household summary. Member returns are
 * each account's own figure and deliberately do not average to the
 * household's; Net Gain is the column that sums.
 */
function drawMembersTable(doc: jsPDF, fr: FamilyPeriodReturn, money: Money, y: number): number {
  const members = [...fr.members].sort((a, b) => b.closingValue - a.closingValue);
  const ret = (v: number | null) => (v === null ? NOT_AVAILABLE : rateText(v));

  autoTable(doc, {
    startY: y + SECTION_GAP,
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: FOOTER_CLEARANCE },
    theme: 'plain',
    showHead: 'everyPage',
    head: detailHead(
      `ACCOUNTS IN ${fr.familyName.toUpperCase()}`,
      ['Account', 'Opening', 'Net Flows', 'Closing', 'Net Gain', 'Return', 'Weight'],
      1,
    ),
    body: members.map((m) => [
      m.entryDate ? `${m.clientName} · joined ${fmtLongDate(m.entryDate)}` : m.clientName,
      money(m.openingValue),
      money(m.netFlows),
      money(m.closingValue),
      money(m.gain),
      ret(memberReturn(m)),
      shareText(m.weight),
    ]),
    foot: [[
      'HOUSEHOLD',
      money(fr.openingValue),
      money(fr.netFlows),
      money(fr.closingValue),
      money(fr.closingValue - fr.openingValue - fr.netFlows),
      ret(fr.returnPct),
      shareText(1),
    ]],
    footStyles: FOOT_STYLES,
    styles: TABLE_STYLES,
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: CONTENT_W * 0.25 },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
    alternateRowStyles: { fillColor: ZEBRA },
    didParseCell: (data) => {
      if (data.section === 'foot' && data.column.index >= 1) data.cell.styles.halign = 'right';
    },
  });
  return (doc as any).lastAutoTable.finalY as number;
}

/** Builds the client period statement as a PDF document. Fonts must be loaded. */
export function buildPeriodPerformancePdf(
  clientName: string,
  pr: PeriodReturn,
  asOf: PortfolioAsOf | null,
  currency: string,
  insights?: PerformanceInsights,
  /** The growth chart from `equityCurveImage`, drawn ahead because it is asynchronous. */
  curveImage?: string | null,
): jsPDF {
  const doc = newDoc();
  doc.setProperties({
    title: `Performance Summary — ${clientName} — ${periodTimeFrameLabel(pr)}`,
    author: 'Orbit360',
    subject: 'Performance Summary',
  });

  const money = amountFormatter(currency);

  let y = drawBanner(doc);
  y = drawIdentity(doc, clientName, new Date(pr.to), periodTimeFrameLabel(pr), y);
  y = drawHeadline(doc, pr, y);
  if (insights?.curve && curveImage) y = drawGrowth(doc, insights.curve, curveImage, currency, y);
  if (insights?.matrix) y = drawMatrix(doc, insights.matrix, y);
  y = drawAmountsCaption(doc, currency, y);
  y = drawTwoColumns(doc, y, periodLeftPanels(pr, asOf), periodRightLines(pr), money);
  if (insights?.attribution) y = drawAttribution(doc, insights.attribution, money, y);
  if (asOf && asOf.positions.length) y = drawHoldingsTable(doc, asOf, money, y);
  drawNotes(doc, y, periodNotes(pr, asOf));

  stampPageNumbers(doc, STATEMENT_FOOTER);
  return doc;
}

/** Builds the household period statement as a PDF document. Fonts must be loaded. */
export function buildFamilyPerformancePdf(
  fr: FamilyPeriodReturn,
  currency: string,
  insights?: PerformanceInsights,
  /** The growth chart from `equityCurveImage`, drawn ahead because it is asynchronous. */
  curveImage?: string | null,
): jsPDF {
  const doc = newDoc();
  doc.setProperties({
    title: `Performance Summary — ${fr.familyName} — ${familyTimeFrameLabel(fr)}`,
    author: 'Orbit360',
    subject: 'Household Performance Summary',
  });

  const money = amountFormatter(currency);

  let y = drawBanner(doc);
  y = drawIdentity(doc, fr.familyName, new Date(fr.to), familyTimeFrameLabel(fr), y);
  y = drawHeadline(doc, fr, y);
  if (insights?.curve && curveImage) y = drawGrowth(doc, insights.curve, curveImage, currency, y);
  if (insights?.matrix) y = drawMatrix(doc, insights.matrix, y);
  y = drawAmountsCaption(doc, currency, y);
  y = drawTwoColumns(doc, y, familyLeftPanels(fr), familyRightLines(fr), money);
  if (insights?.attribution) y = drawAttribution(doc, insights.attribution, money, y);
  if (fr.members.length) drawMembersTable(doc, fr, money, y);

  stampPageNumbers(doc, STATEMENT_FOOTER);
  return doc;
}

/**
 * Filenames carry the WINDOW as well as the date: two statements struck the
 * same day for different periods are different documents.
 */
function fileSlug(name: string, label: string, to: string): string {
  const subject = name.replace(/\s+/g, '_').toLowerCase();
  const period = label.replace(/[^\w]+/g, '-').toLowerCase();
  return `${subject}-performance-${period}-${to.slice(0, 10)}`;
}

/** The statement is worth having without its picture, so a failed render only omits it. */
async function growthImage(insights?: PerformanceInsights): Promise<string | null> {
  try {
    return await equityCurveImage(insights?.curve, CURVE_W, CURVE_H);
  } catch (err) {
    console.error('Growth chart could not be drawn for the PDF', err);
    return null;
  }
}

export async function downloadPeriodPerformancePdf(
  clientName: string,
  pr: PeriodReturn,
  asOf: PortfolioAsOf | null,
  currency: string,
  insights?: PerformanceInsights,
): Promise<void> {
  await loadPdfFonts();
  const doc = buildPeriodPerformancePdf(clientName, pr, asOf, currency, insights, await growthImage(insights));
  doc.save(`${fileSlug(clientName, scopedFileLabel(pr), pr.to)}.pdf`);
}

export async function downloadFamilyPerformancePdf(
  fr: FamilyPeriodReturn,
  currency: string,
  insights?: PerformanceInsights,
): Promise<void> {
  await loadPdfFonts();
  const doc = buildFamilyPerformancePdf(fr, currency, insights, await growthImage(insights));
  doc.save(`${fileSlug(`${fr.familyName}-household`, scopedFileLabel(fr), fr.to)}.pdf`);
}

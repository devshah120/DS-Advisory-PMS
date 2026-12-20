import ExcelJS from 'exceljs';
import { applyWorkbookFont, holdingRichText } from './excelFont';
import { CapitalGainsReport, RealizedGainRow } from '@/types/reports';
import {
  AMOUNT,
  DATE,
  PERCENT,
  QUANTITY,
  RATE,
  TAX_FOOTER,
  excelDate,
  fmtDay,
  periodRange,
  saveWorkbook,
  taxYearLabel,
  writeBodyRow,
  writeHeaderRow,
  writeNote,
  writeSectionBar,
  writeSheetHead,
} from './taxExportStyle';

/**
 * The capital-gains workbook — the file a client forwards to their CA.
 *
 * Laid out to be RECONCILED, not merely read: per-share prices sit beside the
 * gain they produce, and the acquisition date beside the holding period it
 * decides. Sheets, in the order a reader needs them:
 *
 *   Summary         the STCG / LTCG / intraday split, and (India) the tax estimate
 *   Realized Gains  one row per lot depletion, the same columns as the screen
 *   Schedule_112A   (India) the ITR schedule in the portal's column order
 *   Unmatched Sales sales with no defensible cost basis, shown not hidden
 *   Open Lots       the unrealized side, each lot with its own clock
 *
 * Figures are FIFO; see the API's analytics/calculators/tax-lots.ts.
 */

/** The portal's Schedule 112A columns, in its order. */
export const SCHEDULE_112A_COLUMNS = [
  'ISIN Code',
  'Name of the Share / Unit',
  'No. of Shares / Units',
  'Sale Price per Share',
  'Full Value of Consideration',
  'Cost of Acquisition without Indexation',
  'Cost of Acquisition (Actual)',
  'FMV per Share as on 31-01-2018',
  'Total FMV',
  'Expenditure Wholly and Exclusively in Connection with Transfer',
  'Total Deductions',
  'Balance (LTCG)',
] as const;

export function termLabel(row: Pick<RealizedGainRow, 'term'>): string {
  if (row.term === 'INTRADAY') return 'Intraday';
  return row.term === 'LONG' ? 'LTCG' : 'STCG';
}

/** The facts that change how a lot line should be read. */
export function rowNotes(r: RealizedGainRow): string[] {
  const notes: string[] = [];
  if (r.fromBonus) notes.push('Bonus issue, nil cost');
  if (r.lotSource === 'DEMERGER') notes.push('Demerger lot, original acquisition date');
  if (r.deemedShortTerm) notes.push('s.50AA, deemed short-term');
  if (r.grandfathered) notes.push(`s.112A grandfathered; actual cost ${r.originalCostPerShare.toFixed(2)}`);
  if (r.fmvRequired) notes.push('31-Jan-2018 FMV required');
  return notes;
}

function identity(report: CapitalGainsReport, statement: string) {
  const s = report.summary;
  const year = s ? taxYearLabel(s.fiscalYear, report.market) : '';
  return {
    currency: report.currency,
    lines: [
      ['Client', report.clientName],
      ['Statement', statement],
      ['Period', s ? `${year} · ${periodRange(s.periodStart, s.periodEnd)}` : 'No realized activity'],
      ['Cost basis', 'FIFO; same-day trades matched first as intraday'],
    ] as Array<[string, string]>,
  };
}

/** The data caveats that affect a figure on the page, one line each. */
export function capitalGainsCaveats(report: CapitalGainsReport): string[] {
  const out: string[] = [];
  if (report.hasSyntheticAcquisitionDates) {
    out.push(
      'Some lots carry the 1-July-2026 bulk-import date, not a contract-note date; their short / long-term split may be wrong.',
    );
  }
  if (report.unmatchedSales.length > 0) {
    out.push(
      `${report.unmatchedSales.length} sale(s) have no recorded purchase and are excluded from the totals (see Unmatched Sales).`,
    );
  }
  if (report.fmvRequired.length > 0) {
    out.push(
      `31-Jan-2018 FMV not yet entered for ${report.fmvRequired.map((f) => f.ticker).join(', ')}; those lots are costed at actual cost.`,
    );
  }
  if (report.market === 'INDIA' && report.schedule112A && report.schedule112A.rows.length > 0) {
    out.push('Transfer expenditure is nil: the ledger records trades at quantity × rate, excluding charges.');
  }
  return out;
}

function summarySheet(wb: ExcelJS.Workbook, report: CapitalGainsReport): void {
  const sheet = wb.addWorksheet('Summary', {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
  });
  const WIDTH = 8;
  sheet.columns = [{ width: 36 }, { width: 30 }, { width: 10 }, { width: 17 }, { width: 17 }, { width: 17 }, { width: 17 }, { width: 17 }];

  let row = writeSheetHead(sheet, WIDTH, identity(report, 'Capital Gains Statement'));
  const s = report.summary;
  if (!s) {
    writeNote(sheet, row + 1, WIDTH, 'No shares were sold in this period.');
    return;
  }

  row = writeSectionBar(sheet, row + 1, WIDTH, 'REALIZED GAINS');
  // The term table reads across: label in A, the four buckets in D–G.
  const head = ['', '', '', 'Short Term', 'Long Term', 'Intraday', 'Total'];
  row = writeHeaderRow(sheet, row, head, [false, false, false, true, true, true, true]);
  const buckets = [s.shortTerm, s.longTerm, s.intraday, s.total];
  const lines: Array<[string, (b: (typeof buckets)[number]) => number, string, boolean?]> = [
    ['Sale consideration', (b) => b.proceeds, AMOUNT],
    ['Cost of acquisition', (b) => b.costBasis, AMOUNT],
    ['Gross gains', (b) => b.gains, AMOUNT],
    ['Gross losses', (b) => -b.losses, AMOUNT],
    ['Lots', (b) => b.transactions, QUANTITY],
    ['Net gain', (b) => b.net, AMOUNT, true],
  ];
  lines.forEach(([label, pick, fmt, total], i) => {
    writeBodyRow(sheet, row, [label, '', '', ...buckets.map(pick)], [undefined, undefined, undefined, fmt, fmt, fmt, fmt], i, total);
    sheet.mergeCells(row, 1, row, 3);
    row += 1;
  });

  const est = report.taxEstimate;
  if (est) {
    row = writeSectionBar(sheet, row + 1, WIDTH, 'ESTIMATED TAX');
    row = writeHeaderRow(
      sheet,
      row,
      ['Head', 'Section', 'Rate', 'Gains', 'Set-off', 'Exemption', 'Taxable', 'Tax'],
      [false, false, true, true, true, true, true, true],
    );
    est.lines.forEach((l, i) => {
      writeBodyRow(
        sheet,
        row,
        [l.label, l.section, l.rate ?? 'Slab', l.gains, l.setOff, l.exemption, l.taxable, l.tax ?? 'Slab'],
        [undefined, undefined, l.rate === null ? undefined : PERCENT, AMOUNT, AMOUNT, AMOUNT, AMOUNT, l.tax === null ? undefined : AMOUNT],
        i,
      );
      row += 1;
    });
    if (est.lines.length === 0) {
      writeBodyRow(sheet, row, ['No taxable capital gains', '', '', '', '', '', '', 0], Array(7).fill(undefined).concat([AMOUNT]), 0);
      row += 1;
    }
    writeBodyRow(
      sheet,
      row,
      ['Estimated tax, before surcharge and cess', '', '', '', '', est.exemptionUsed, '', est.estimatedTax],
      [undefined, undefined, undefined, undefined, undefined, AMOUNT, undefined, AMOUNT],
      0,
      true,
    );
    row += 1;

    const extra: Array<[string, number]> = [
      ['Income taxed at slab rate (not included above)', est.slabIncome],
      ['Short-term capital loss carried forward', est.carryForward.shortTermLoss],
      ['Long-term capital loss carried forward', est.carryForward.longTermLoss],
      ['Speculative loss carried forward', est.speculative.lossCarriedForward],
    ];
    extra
      .filter(([, v], i) => i === 0 || v > 0)
      .forEach(([label, value], i) => {
        writeBodyRow(sheet, row, [label, '', '', '', '', '', '', value], [undefined, undefined, undefined, undefined, undefined, undefined, undefined, AMOUNT], i + 1);
        sheet.mergeCells(row, 1, row, 7);
        row += 1;
      });
  }

  row += 1;
  for (const caveat of capitalGainsCaveats(report)) row = writeNote(sheet, row, WIDTH, caveat);
  writeNote(sheet, row + 1, WIDTH, TAX_FOOTER);
}

const REALIZED_COLUMNS = [
  'Holding',
  'ISIN',
  'Buy Date',
  'Sell Date',
  'Qty',
  'Buy Price',
  'Sell Price',
  'Holding Days',
  'Type',
  'Realized Gain',
  'Notes',
];

function realizedSheet(wb: ExcelJS.Workbook, report: CapitalGainsReport): void {
  const sheet = wb.addWorksheet('Realized Gains', {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
  });
  const WIDTH = REALIZED_COLUMNS.length;
  sheet.columns = [30, 16, 13, 13, 11, 13, 13, 10, 10, 16, 40].map((width) => ({ width }));

  let row = writeSheetHead(sheet, WIDTH, identity(report, 'Realized Gains, lot by lot'));
  row = writeHeaderRow(sheet, row + 1, REALIZED_COLUMNS, [false, false, false, false, true, true, true, true, false, true, false]);
  const headerRow = row - 1;

  const rows = report.summary?.rows ?? [];
  const formats = [undefined, undefined, DATE, DATE, QUANTITY, RATE, RATE, QUANTITY, undefined, AMOUNT, undefined];
  rows.forEach((r, i) => {
    writeBodyRow(
      sheet,
      row,
      [
        holdingRichText(r.ticker, report.instruments[r.ticker]?.name),
        report.instruments[r.ticker]?.isin ?? '',
        excelDate(r.acquiredOn),
        excelDate(r.soldOn),
        r.quantity,
        r.costPerShare,
        r.proceedsPerShare,
        r.holdingDays,
        termLabel(r),
        r.gain,
        rowNotes(r).join('; '),
      ],
      formats,
      i,
    );
    row += 1;
  });

  if (rows.length === 0) {
    row = writeNote(sheet, row, WIDTH, 'No shares were sold in this period.');
  } else if (report.summary) {
    writeBodyRow(
      sheet,
      row,
      ['Total', '', '', '', '', '', '', '', '', report.summary.total.net, ''],
      formats,
      0,
      true,
    );
    row += 1;
  }

  sheet.views = [{ state: 'frozen', ySplit: headerRow, showGridLines: false }];
}

/**
 * Schedule 112A, paste-ready: the portal's twelve columns from row 1, one
 * row per lot, no banner and no totals row, so the block can go straight into
 * the e-filing utility's 112A template. Typeface and header colours stay the
 * house's. A lot whose 31-Jan-2018 FMV is missing carries a cell note on that
 * column rather than an extra column the portal would reject.
 */
function schedule112ASheet(wb: ExcelJS.Workbook, report: CapitalGainsReport): void {
  const s112 = report.schedule112A;
  if (!s112) return;

  const sheet = wb.addWorksheet('Schedule_112A', {
    views: [{ state: 'frozen', ySplit: 1, showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
  });
  sheet.columns = [16, 36, 12, 14, 18, 20, 18, 16, 16, 22, 18, 18].map((width) => ({ width }));
  writeHeaderRow(sheet, 1, [...SCHEDULE_112A_COLUMNS], [false, false, true, true, true, true, true, true, true, true, true, true]);
  sheet.getRow(1).height = 46;

  /**
   * Live formulas, so a CA can trace every derived column back to its inputs
   * (the same choice as the holdings export). Inputs are the ledger's facts:
   * units (C), sale price (D), actual cost (G), 31-Jan-2018 FMV (H, blank when
   * the lot was acquired on or after 1-Feb-2018) and expenditure (J). Each
   * formula is the portal's own definition of its column, and its cached
   * result is computed the same way, so the sheet reads correctly even where
   * Excel has not recalculated yet.
   */
  const formats = [undefined, undefined, QUANTITY, RATE, AMOUNT, AMOUNT, AMOUNT, RATE, AMOUNT, AMOUNT, AMOUNT, AMOUNT];
  s112.rows.forEach((r, i) => {
    const n = i + 2;
    const fullValue = r.quantity * r.salePricePerShare;
    const totalFmv = r.fmvPerShare === null ? null : r.quantity * r.fmvPerShare;
    const costNoIndexation =
      totalFmv === null ? r.costOfAcquisition : Math.max(r.costOfAcquisition, Math.min(fullValue, totalFmv));
    const deductions = costNoIndexation + r.transferExpenditure;
    writeBodyRow(
      sheet,
      n,
      [
        r.isin ?? '',
        r.name,
        r.quantity,
        r.salePricePerShare,
        { formula: `C${n}*D${n}`, result: fullValue },
        // Higher of actual cost and (lower of full value and total FMV) when grandfathered.
        { formula: `IF(H${n}="",G${n},MAX(G${n},MIN(E${n},I${n})))`, result: costNoIndexation },
        r.costOfAcquisition,
        r.fmvPerShare,
        { formula: `IF(H${n}="","",C${n}*H${n})`, result: totalFmv ?? '' },
        r.transferExpenditure,
        { formula: `F${n}+J${n}`, result: deductions },
        { formula: `E${n}-K${n}`, result: fullValue - deductions },
      ],
      formats,
      i,
    );
    if (r.fmvRequired) {
      sheet.getCell(i + 2, 8).note = `Acquired ${fmtDay(r.acquiredOn)}: enter the 31-Jan-2018 FMV in D-Profit and re-export.`;
    }
  });
}

function unmatchedSheet(wb: ExcelJS.Workbook, report: CapitalGainsReport): void {
  if (report.unmatchedSales.length === 0) return;
  const sheet = wb.addWorksheet('Unmatched Sales', { views: [{ showGridLines: false }] });
  const WIDTH = 5;
  sheet.columns = [30, 16, 12, 14, 18].map((width) => ({ width }));
  let row = writeSheetHead(sheet, WIDTH, identity(report, 'Sales with no recorded purchase'));
  row = writeNote(sheet, row + 1, WIDTH, 'No cost basis can be defended for these sales; they are excluded from every gain figure.');
  row = writeHeaderRow(sheet, row, ['Holding', 'ISIN', 'Qty', 'Sell Date', 'Sale Consideration'], [false, false, true, false, true]);
  report.unmatchedSales.forEach((u, i) => {
    writeBodyRow(
      sheet,
      row,
      [holdingRichText(u.ticker, report.instruments[u.ticker]?.name), report.instruments[u.ticker]?.isin ?? '', u.quantity, excelDate(u.date), u.proceeds],
      [undefined, undefined, QUANTITY, DATE, AMOUNT],
      i,
    );
    row += 1;
  });
}

function openLotsSheet(wb: ExcelJS.Workbook, report: CapitalGainsReport): void {
  if (report.openLots.length === 0) return;
  const sheet = wb.addWorksheet('Open Lots', { views: [{ showGridLines: false }] });
  const WIDTH = 7;
  sheet.columns = [30, 16, 12, 13, 13, 12, 18].map((width) => ({ width }));
  let row = writeSheetHead(sheet, WIDTH, identity(report, 'Open lots, oldest first'));
  row = writeHeaderRow(
    sheet,
    row + 1,
    ['Holding', 'ISIN', 'Qty', 'Buy Date', 'Buy Price', 'Days Held', 'Cost of Acquisition'],
    [false, false, true, false, true, true, true],
  );
  const today = Date.now();
  report.openLots.forEach((lot, i) => {
    const days = Math.floor((today - Date.parse(lot.acquiredOn)) / 86_400_000);
    writeBodyRow(
      sheet,
      row,
      [
        holdingRichText(lot.ticker, report.instruments[lot.ticker]?.name),
        report.instruments[lot.ticker]?.isin ?? '',
        lot.quantity,
        excelDate(lot.acquiredOn),
        lot.unitCost,
        days,
        lot.unitCost * lot.quantity,
      ],
      [undefined, undefined, QUANTITY, DATE, RATE, QUANTITY, AMOUNT],
      i,
    );
    row += 1;
  });
}

export function buildCapitalGainsWorkbook(report: CapitalGainsReport): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Giriraj Global Consultants';
  wb.created = new Date();
  // Schedule_112A carries live formulas; recalculate them when the file opens.
  wb.calcProperties.fullCalcOnLoad = true;

  summarySheet(wb, report);
  realizedSheet(wb, report);
  schedule112ASheet(wb, report);
  unmatchedSheet(wb, report);
  openLotsSheet(wb, report);

  return wb;
}

export function capitalGainsFileStem(report: CapitalGainsReport): string {
  const name = report.clientName.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').toLowerCase();
  const year = report.summary ? taxYearLabel(report.summary.fiscalYear, report.market) : 'all';
  // "FY 2026–27" → "fy2026-27"; "CY 2026" → "cy2026".
  return `capital-gains-${name}-${year.replace(/\s+/g, '').replace('–', '-').toLowerCase()}`;
}

export async function downloadCapitalGainsWorkbook(report: CapitalGainsReport): Promise<void> {
  const wb = buildCapitalGainsWorkbook(report);
  applyWorkbookFont(wb);
  await saveWorkbook(wb, `${capitalGainsFileStem(report)}.xlsx`);
}

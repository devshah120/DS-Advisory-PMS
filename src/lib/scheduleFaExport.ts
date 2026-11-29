import ExcelJS from 'exceljs';
import { applyWorkbookFont } from './excelFont';
import { ScheduleFaReport, ScheduleFaWorkingKind } from '@/types/reports';
import {
  AMOUNT,
  DATE,
  QUANTITY,
  RATE,
  TAX_FOOTER,
  excelDate,
  fmtDay,
  saveWorkbook,
  writeBodyRow,
  writeHeaderRow,
  writeNote,
  writeSheetHead,
} from './taxExportStyle';

/**
 * ITR Schedule FA, Table A3, as a workbook: the table itself, then the
 * workings behind every rupee figure in it (the USD amount, the event date,
 * the SBI TT buying rate and the card it came from), so a CA can trace each
 * cell without re-deriving it.
 */

/** Table A3's columns, in the order the schedule lists them. */
export const SCHEDULE_FA_COLUMNS = [
  'Country Name & Code',
  'Name of Entity',
  'Date of Acquiring Interest',
  'Initial Value of Investment (INR)',
  'Peak Value of Investment during CY (INR)',
  'Closing Balance on 31 Dec (INR)',
  'Total Gross Amount Paid / Credited (INR)',
  'Total Gross Proceeds from Sale / Redemption (INR)',
] as const;

const WORKING_LABEL: Record<ScheduleFaWorkingKind, string> = {
  INITIAL: 'Initial value (lot cost)',
  PEAK: 'Peak value',
  CLOSING: 'Closing balance',
  DIVIDEND: 'Dividend (gross)',
  PROCEEDS: 'Sale proceeds',
};

/** "CY 2026: 01 Jan 2026 – 31 Dec 2026", noting an open year. */
export function scheduleFaPeriod(report: ScheduleFaReport): string {
  const base = `CY ${report.calendarYear}: ${fmtDay(report.periodStart)} – ${fmtDay(`${report.calendarYear}-12-31`)}`;
  return report.provisional ? `${base} (provisional, to ${fmtDay(report.periodEnd)})` : base;
}

const tickersWith = (report: ScheduleFaReport, flag: keyof ScheduleFaReport['rows'][number]['flags']) =>
  report.rows.filter((r) => r.flags[flag]).map((r) => r.ticker);

/** The data caveats that affect a figure in the table, one line each. */
export function scheduleFaCaveats(report: ScheduleFaReport): string[] {
  const out: string[] = [];
  if (report.provisional) {
    out.push(
      `The year has not ended: closing balances are valued at ${fmtDay(report.periodEnd)}, and peaks may still rise.`,
    );
  }
  if (report.hasSyntheticAcquisitionDates) {
    out.push(
      'Positions opened by the 1-July-2026 bulk import show that date and the imported cost; the ledger holds no earlier history, so peaks before July are not measured.',
    );
  }
  const missingFx = tickersWith(report, 'missingFx');
  if (missingFx.length) out.push(`No SBI TT rate on or before an event date for ${missingFx.join(', ')}; those figures are incomplete.`);
  const missingPrices = tickersWith(report, 'missingPrices');
  if (missingPrices.length) out.push(`No closing prices found for ${missingPrices.join(', ')}; peak or closing value could not be measured.`);
  const stale = tickersWith(report, 'staleFx');
  if (stale.length) out.push(`An SBI card more than 7 days old was used for ${stale.join(', ')} (see Workings).`);
  return out;
}

export function scheduleFaFileStem(report: ScheduleFaReport): string {
  const name = report.clientName.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').toLowerCase();
  return `schedule-fa-a3-${name}-cy${report.calendarYear}`;
}

function tableSheet(wb: ExcelJS.Workbook, report: ScheduleFaReport): void {
  const sheet = wb.addWorksheet('Table A3', {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
  });
  const WIDTH = SCHEDULE_FA_COLUMNS.length;
  sheet.columns = [30, 36, 16, 20, 22, 20, 22, 24].map((width) => ({ width }));

  let row = writeSheetHead(sheet, WIDTH, {
    currency: 'INR',
    lines: [
      ['Client', report.clientName],
      ['Statement', 'Schedule FA · Table A3 · Foreign Equity and Debt Interest'],
      ['Period', scheduleFaPeriod(report)],
      ['Conversion', 'SBI TT buying rate on each event date (last prior card on a non-banking day)'],
    ],
  });

  row = writeHeaderRow(sheet, row + 1, [...SCHEDULE_FA_COLUMNS], [false, false, false, true, true, true, true, true]);
  const headerRow = row - 1;
  const formats = [undefined, undefined, DATE, AMOUNT, AMOUNT, AMOUNT, AMOUNT, AMOUNT];

  report.rows.forEach((r, i) => {
    writeBodyRow(
      sheet,
      row,
      [
        `${r.countryName} (${r.countryCode})`,
        r.entityName,
        excelDate(r.acquiredOn),
        r.initialValueInr,
        r.peakValueInr ?? 'Not available',
        r.closingValueInr,
        r.dividendsInr,
        r.proceedsInr,
      ],
      formats,
      i,
    );
    row += 1;
  });

  if (report.rows.length === 0) {
    row = writeNote(sheet, row, WIDTH, `No foreign equity was held in CY ${report.calendarYear}.`);
  } else {
    writeBodyRow(
      sheet,
      row,
      [
        'Total',
        '',
        null,
        report.totals.initialValueInr,
        null,
        report.totals.closingValueInr,
        report.totals.dividendsInr,
        report.totals.proceedsInr,
      ],
      formats,
      0,
      true,
    );
    row += 1;
  }

  row += 1;
  for (const caveat of scheduleFaCaveats(report)) row = writeNote(sheet, row, WIDTH, caveat);
  writeNote(sheet, row + 1, WIDTH, TAX_FOOTER);
  sheet.views = [{ state: 'frozen', ySplit: headerRow, showGridLines: false }];
}

function workingsSheet(wb: ExcelJS.Workbook, report: ScheduleFaReport): void {
  if (report.workings.length === 0) return;
  const sheet = wb.addWorksheet('Workings', { views: [{ showGridLines: false }] });
  const WIDTH = 9;
  sheet.columns = [12, 24, 13, 12, 14, 16, 12, 13, 18].map((width) => ({ width }));

  let row = writeSheetHead(sheet, WIDTH, {
    currency: 'INR',
    lines: [
      ['Client', report.clientName],
      ['Statement', 'Schedule FA · Workings'],
      ['Period', scheduleFaPeriod(report)],
    ],
  });
  row = writeHeaderRow(
    sheet,
    row + 1,
    ['Symbol', 'Figure', 'Event Date', 'Qty', 'Price (USD)', 'Amount (USD)', 'SBI TT Rate', 'Rate Date', 'Amount (INR)'],
    [false, false, false, true, true, true, true, false, true],
  );
  const headerRow = row - 1;

  report.workings.forEach((w, i) => {
    writeBodyRow(
      sheet,
      row,
      [
        w.ticker,
        WORKING_LABEL[w.kind],
        excelDate(w.date),
        w.quantity,
        w.price,
        w.usd,
        w.rate,
        excelDate(w.rateDate),
        w.inr,
      ],
      [undefined, undefined, DATE, QUANTITY, RATE, AMOUNT, RATE, DATE, AMOUNT],
      i,
    );
    row += 1;
  });
  sheet.views = [{ state: 'frozen', ySplit: headerRow, showGridLines: false }];
}

export function buildScheduleFaWorkbook(report: ScheduleFaReport): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Giriraj Global Consultants';
  wb.created = new Date();
  tableSheet(wb, report);
  workingsSheet(wb, report);
  return wb;
}

export async function downloadScheduleFaWorkbook(report: ScheduleFaReport): Promise<void> {
  const wb = buildScheduleFaWorkbook(report);
  applyWorkbookFont(wb);
  await saveWorkbook(wb, `${scheduleFaFileStem(report)}.xlsx`);
}

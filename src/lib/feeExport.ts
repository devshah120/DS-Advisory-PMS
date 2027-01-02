import ExcelJS from 'exceljs';
import { applyWorkbookFont } from './excelFont';
import {
  ClientFeeRow,
  FamilyFeeInvoice,
  feeSegments,
  proratedTrancheCount,
} from '@/types/reports';
import { formatDate } from './utils';
import { FEE_FORMULA, feeFromAverage, feeNotes } from './feeFormula';
import { INK, LIGHT_NAVY, MUTED, NAVY, ZEBRA } from './performanceExport';
import { BORDER, PERCENT, saveWorkbook, solid } from './taxExportStyle';

/**
 * Where the OPENING book came from — the base the fee prorates forward from.
 * ('live' is retained for fee rows frozen before proration shipped, which
 * valued an open quarter on live holdings.)
 */
const VALUATION_SOURCE_LABEL: Record<string, string> = {
  snapshot: 'Opening snapshot (recorded on the day)',
  reconstruction: 'Reconstructed from baseline + transactions',
  live: 'Live holdings (quarter still open)',
  unavailable: 'Unavailable — no baseline to value from',
};
const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
};

/**
 * Excel number formats and locales, per reporting currency.
 *
 * The rupee format uses Excel's Indian digit grouping (`#,##,##0.00`), not the
 * western one — an Indian client's statement reads ₹1,25,00,000, and a western
 * grouping in a fee document sent to them is simply wrong. `₹` is written
 * as an escape so the format string survives any file-encoding round trip.
 */
const CURRENCY_FORMATS: Record<string, { numFmt: string; locale: string }> = {
  USD: { numFmt: '"$"#,##0.00', locale: 'en-US' },
  INR: { numFmt: '"₹"#,##,##0.00', locale: 'en-IN' },
  EUR: { numFmt: '"€"#,##0.00', locale: 'de-DE' },
  GBP: { numFmt: '"£"#,##0.00', locale: 'en-GB' },
};

function currencyFormat(currency: string | undefined) {
  return CURRENCY_FORMATS[currency ?? 'USD'] ?? CURRENCY_FORMATS.USD;
}

/**
 * The day-count to show for one account.
 *
 * `daysBilled` describes the OPENING book only. Once capital has been deployed
 * mid-quarter, each tranche carries its own day-count, and printing the
 * opening figure alone would state that the whole fee was billed over those
 * days — the precise misreading this proration exists to correct. So an
 * account with flows is marked as having several, and the Account Detail tab
 * carries the breakdown.
 */
function daysBilledLabel(line: ClientFeeRow): string {
  const flows = proratedTrancheCount(line);
  const base = `${line.daysBilled} / ${line.daysInQuarter}`;
  return flows > 0 ? `${base} +${flows} tranche${flows === 1 ? '' : 's'}` : base;
}

/**
 * The proration the account was ACTUALLY charged at, back-solved from the fee.
 *
 * Not days ÷ days-in-quarter: with capital deployed mid-quarter the fee is a
 * sum over tranches with different day-counts, and no single ratio of days
 * produces it. Dividing the billed fee by what a full quarter on the same
 * capital would have cost gives the one number that reconciles.
 */
function effectiveProration(line: ClientFeeRow): number | string {
  const fullQuarter = line.portfolioValue * (line.feeRatePercent / 100 / 4);
  if (fullQuarter <= 0) return '';
  return line.feeAmount / fullQuarter;
}

const WHITE = 'FFFFFFFF';
const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  ...BORDER,
  top: { style: 'medium', color: { argb: NAVY } },
};

function newWorkbook(): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Orbit360';
  wb.created = new Date();
  return wb;
}

/**
 * The top of both client-facing documents: what it is, for which quarter, and,
 * while the quarter is open, that it is an estimate. That is said before the
 * figures because a bill mistaken for a final one gets paid.
 */
function writeFeeHead(
  sheet: ExcelJS.Worksheet,
  width: number,
  heading: string,
  period: { quarterLabel: string; quarterStart: string; quarterEnd: string; isEstimate: boolean },
): void {
  const title = sheet.addRow([heading]);
  title.font = { bold: true, size: 16, color: { argb: INK } };
  title.height = 24;
  sheet.mergeCells(title.number, 1, title.number, width);

  const subtitle = sheet.addRow([
    `${period.quarterLabel} · ${formatDate(period.quarterStart)} to ${formatDate(period.quarterEnd)}`,
  ]);
  subtitle.font = { size: 11, color: { argb: MUTED } };
  sheet.mergeCells(subtitle.number, 1, subtitle.number, width);

  if (period.isEstimate) {
    const banner = sheet.addRow(['Estimate: this quarter is still open, so these figures will change.']);
    banner.font = { bold: true, size: 11, color: { argb: INK } };
    banner.getCell(1).fill = solid(LIGHT_NAVY);
    sheet.mergeCells(banner.number, 1, banner.number, width);
  }

  sheet.addRow([]);
}

/** The short notes under the figures, one per line. `charsPerLine` sizes the wrapped rows. */
function writeFeeNotes(
  sheet: ExcelJS.Worksheet,
  width: number,
  charsPerLine: number,
  notes: string[],
): void {
  sheet.addRow([]);
  for (const text of notes) {
    const row = sheet.addRow([text]);
    row.font = { size: 11, color: { argb: MUTED } };
    row.alignment = { wrapText: true, vertical: 'top' };
    row.height = 16 * Math.ceil(text.length / charsPerLine);
    sheet.mergeCells(row.number, 1, row.number, width);
  }
}

/** One A4 page wide, so a printed or PDF'd bill is never split across pages. */
function fitToPage(sheet: ExcelJS.Worksheet): void {
  sheet.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

/**
 * One client's fee statement: the average capital, the rate and the fee.
 *
 * Deliberately nothing else. Those three figures multiply out to the amount
 * charged, so the client can check it; tranches, day-counts and proration are
 * the firm's working and live in `buildClientFeeWorkingWorkbook`, which is sent
 * only when a client asks for it.
 */
export async function buildClientFeeWorkbook(fee: ClientFeeRow): Promise<ExcelJS.Workbook> {
  // The unit this mandate is billed in: an Indian client's statement is in
  // rupees, with Indian digit grouping, not dollars.
  const money = currencyFormat(fee.currency);

  const wb = newWorkbook();
  const sheet = wb.addWorksheet('Fee Statement', { views: [{ showGridLines: false }] });
  sheet.columns = [{ width: 36 }, { width: 26 }];
  fitToPage(sheet);

  writeFeeHead(sheet, 2, `Fee Statement — ${fee.clientName}`, fee);

  const rows: Array<[string, string | number, string?]> = [
    ['Average daily AUM', fee.averageDailyAum ?? '—', money.numFmt],
    ['Annual fee rate', fee.feeRatePercent / 100, PERCENT],
  ];
  // Said only when it changes the fee: a full quarter needs no day-count.
  if (fee.daysBilled < fee.daysInQuarter) {
    rows.push(['Days charged', `${fee.daysBilled} of ${fee.daysInQuarter}`]);
  }

  for (const [label, value, format] of rows) {
    const row = sheet.addRow([label, value]);
    row.height = 20;
    row.eachCell((cell, col) => {
      cell.font = { size: 11, color: { argb: INK } };
      cell.border = BORDER;
      cell.alignment = { horizontal: col === 1 ? 'left' : 'right', vertical: 'middle' };
    });
    if (format) row.getCell(2).numFmt = format;
  }

  const total = sheet.addRow([fee.isEstimate ? 'Fee to date' : 'Fee for the quarter', fee.feeAmount]);
  total.height = 24;
  total.eachCell((cell, col) => {
    cell.font = { bold: true, size: 12, color: { argb: INK } };
    cell.fill = solid(LIGHT_NAVY);
    cell.border = TOTAL_BORDER;
    cell.alignment = { horizontal: col === 1 ? 'left' : 'right', vertical: 'middle' };
  });
  total.getCell(2).numFmt = money.numFmt;

  writeFeeNotes(sheet, 2, 62, feeNotes([fee]));

  return wb;
}

/**
 * The line-by-line calculation behind one client's fee, as a file of its own.
 * For the firm, and for a client who asks how the fee was worked out.
 */
export async function buildClientFeeWorkingWorkbook(fee: ClientFeeRow): Promise<ExcelJS.Workbook> {
  const wb = newWorkbook();
  writeClientWorkingSheet(wb, fee, currencyFormat(fee.currency));
  return wb;
}

/**
 * One client's full working.
 *
 * Never part of the statement: that answers "what do I owe". This answers "how
 * was that worked out" for the client who does ask, and it is written to be
 * read by the CLIENT, because the dispute it prevents is the client believing
 * a late deposit was charged for the whole quarter.
 */
function writeClientWorkingSheet(
  wb: ExcelJS.Workbook,
  fee: ClientFeeRow,
  money: { numFmt: string; locale: string },
): void {
  const sheet = wb.addWorksheet('Fee Calculation', { views: [{ showGridLines: false }] });
  sheet.columns = [
    { width: 30 }, // What was billed
    { width: 18 }, // Capital
    { width: 14 }, // Days
    { width: 13 }, // Quarterly rate
    { width: 16 }, // Fee
    { width: 46 }, // Calculation
  ];

  const title = sheet.addRow([`How this fee was calculated — ${fee.clientName}`]);
  title.font = { bold: true, size: 13 };
  sheet.mergeCells(title.number, 1, title.number, 6);

  const subtitle = sheet.addRow([
    `${fee.quarterLabel} · ${formatDate(fee.quarterStart)} to ${formatDate(fee.quarterEnd)} · ` +
      `${fee.daysInQuarter} days in the quarter`,
  ]);
  subtitle.font = { size: 10, color: { argb: 'FF6B7280' } };
  sheet.mergeCells(subtitle.number, 1, subtitle.number, 6);

  sheet.addRow([]);

  // Absent on a row billed under the old single-NAV basis, which then falls
  // through to the single-line working below.
  const segments = feeSegments(fee);

  /**
   * The method in plain words, before any numbers.
   *
   * This is the paragraph the client actually reads. It states the rule that
   * governs their money — charged from the day it is invested — rather than
   * describing the formula, because a client disputing a fee is disputing the
   * rule, not the arithmetic.
   */
  const methodTitle = sheet.addRow(['Method']);
  methodTitle.font = { bold: true, size: 11 };

  const methodLines =
    segments.length > 0
      ? [
          'Your management fee is charged at the annual rate shown, divided by four for the quarter.',
          'Capital is charged only for the days it was actually invested. Money invested at the start ' +
            'of the quarter is charged for the full quarter; money invested part-way through is charged ' +
            'only from that date to the end of the quarter.',
          'Each line below is one tranche of capital, with the exact number of days it was charged for. ' +
            'The fee is the sum of those lines.',
        ]
      : [
          'Your management fee is charged at the annual rate shown, divided by four for the quarter, ' +
            'and prorated for the days your mandate was active.',
        ];

  for (const text of methodLines) {
    const row = sheet.addRow([text]);
    row.font = { size: 10 };
    row.alignment = { wrapText: true, vertical: 'top' };
    sheet.mergeCells(row.number, 1, row.number, 6);
    sheet.getRow(row.number).height = 28;
  }

  sheet.addRow([]);

  if (segments.length > 0) {
    const header = sheet.addRow([
      'What was billed',
      'Capital',
      'Days charged',
      'Quarterly rate',
      'Fee',
      'Calculation',
    ]);
    header.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    header.eachCell((cell, col) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
    });

    const asMoney = (n: number) =>
      n.toLocaleString(money.locale, {
        style: 'currency',
        currency: fee.currency ?? 'USD',
      });

    segments.forEach((seg, i) => {
      /**
       * The label carries the WHY, not just the date. "Invested 11 Sep 2026"
       * is what a client recognises as their own deposit; "flow" is not.
       */
      const label =
        seg.kind === 'opening'
          ? `Held from ${formatDate(seg.from)} (start of quarter)`
          : seg.amount >= 0
            ? `Invested ${formatDate(seg.from)}`
            : `Withdrawn ${formatDate(seg.from)}`;

      const row = sheet.addRow([
        label,
        seg.amount,
        `${seg.days} of ${fee.daysInQuarter}`,
        fee.feeRatePercent / 100 / 4,
        seg.fee,
        `${asMoney(seg.amount)} × ${(fee.feeRatePercent / 4).toFixed(4)}% × ` +
          `(${seg.days} ÷ ${fee.daysInQuarter})`,
      ]);

      row.getCell(2).numFmt = money.numFmt;
      row.getCell(4).numFmt = '0.0000%';
      row.getCell(5).numFmt = money.numFmt;
      row.getCell(6).font = { size: 9, color: { argb: 'FF6B7280' } };
      row.eachCell((cell, col) => {
        cell.border = THIN_BORDER;
        cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
        if (i % 2 === 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
        }
      });
    });

    const total = sheet.addRow([
      'Total fee',
      fee.portfolioValue,
      '',
      '',
      fee.feeAmount,
      '',
    ]);
    total.font = { bold: true, size: 11 };
    total.getCell(2).numFmt = money.numFmt;
    total.getCell(5).numFmt = money.numFmt;
    total.eachCell((cell, col) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      cell.border = { ...THIN_BORDER, top: { style: 'medium', color: { argb: 'FF111827' } } };
      cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
    });

    /**
     * The worked comparison — the single most useful thing on the sheet.
     *
     * A client who added money late in the quarter wants to know what they
     * were SAVED, not only what they were charged. Stating both numbers side
     * by side turns the proration from a claim into something they can check.
     */
    const lateTranches = segments.filter((s) => s.kind === 'flow' && s.amount > 0);
    if (lateTranches.length > 0) {
      sheet.addRow([]);
      const compareTitle = sheet.addRow(['Effect of charging by days invested']);
      compareTitle.font = { bold: true, size: 11 };

      for (const seg of lateTranches) {
        const fullQuarter = seg.amount * (fee.feeRatePercent / 100 / 4);
        const row = sheet.addRow([
          `Capital invested ${formatDate(seg.from)}`,
          seg.amount,
          `${seg.days} of ${fee.daysInQuarter}`,
          '',
          seg.fee,
          `Charged ${asMoney(seg.fee)} for ${seg.days} day${seg.days === 1 ? '' : 's'} ` +
            `instead of ${asMoney(fullQuarter)} for the full quarter`,
        ]);
        row.getCell(2).numFmt = money.numFmt;
        row.getCell(5).numFmt = money.numFmt;
        row.getCell(6).font = { size: 9, italic: true, color: { argb: 'FF047857' } };
        row.eachCell((cell, col) => {
          cell.border = THIN_BORDER;
          cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
        });
      }
    }
  } else {
    // A row billed before segmented proration shipped: one capital figure,
    // one day-count. Shown as it was billed rather than dressed up as a
    // breakdown that never existed.
    const header = sheet.addRow([
      'What was billed',
      'Portfolio value',
      'Days charged',
      'Quarterly rate',
      'Fee',
      'Calculation',
    ]);
    header.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    header.eachCell((cell, col) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
    });

    const row = sheet.addRow([
      'Quarter fee',
      fee.portfolioValue,
      `${fee.daysBilled} of ${fee.daysInQuarter}`,
      fee.feeRatePercent / 100 / 4,
      fee.feeAmount,
      `${fee.portfolioValue.toLocaleString(money.locale, {
        style: 'currency',
        currency: fee.currency ?? 'USD',
      })} × ${(fee.feeRatePercent / 4).toFixed(4)}% × (${fee.daysBilled} ÷ ${fee.daysInQuarter})`,
    ]);
    row.getCell(2).numFmt = money.numFmt;
    row.getCell(4).numFmt = '0.0000%';
    row.getCell(5).numFmt = money.numFmt;
    row.getCell(6).font = { size: 9, color: { argb: 'FF6B7280' } };
    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
    });
  }

  // --- the same fee in one line, live so it can be checked in place ---------
  const checked = feeFromAverage(fee);
  if (checked !== null) {
    sheet.addRow([]);
    const at = sheet.rowCount + 1;
    const row = sheet.addRow([
      'Check: average daily AUM',
      fee.averageDailyAum,
      `${fee.daysBilled} of ${fee.daysInQuarter}`,
      fee.feeRatePercent / 100 / 4,
      { formula: `B${at}*D${at}*${fee.daysBilled}/${fee.daysInQuarter}`, result: checked },
      FEE_FORMULA,
    ]);
    row.getCell(2).numFmt = money.numFmt;
    row.getCell(4).numFmt = '0.0000%';
    row.getCell(5).numFmt = money.numFmt;
    row.getCell(6).font = { size: 9, color: { argb: 'FF6B7280' } };
    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: col === 1 || col === 6 ? 'left' : 'right' };
    });
  }

  // --- provenance, for whoever audits rather than reads --------------------
  sheet.addRow([]);
  const statusRow = sheet.addRow([
    'Status',
    fee.isEstimate
      ? 'Estimate — this quarter has not closed. Days charged increase until the quarter ends.'
      : 'Final — billed',
  ]);
  statusRow.getCell(1).font = { size: 9, bold: true, color: { argb: 'FF6B7280' } };
  statusRow.getCell(2).font = { size: 9, color: { argb: 'FF6B7280' } };
  sheet.mergeCells(statusRow.number, 2, statusRow.number, 6);

  const sourceRow = sheet.addRow([
    'Valuation source',
    VALUATION_SOURCE_LABEL[fee.valuationSource] ?? fee.valuationSource,
  ]);
  sourceRow.getCell(1).font = { size: 9, bold: true, color: { argb: 'FF6B7280' } };
  sourceRow.getCell(2).font = { size: 9, color: { argb: 'FF6B7280' } };
  sheet.mergeCells(sourceRow.number, 2, sourceRow.number, 6);
}

const fileSlug = (text: string) => text.replace(/\s+/g, '_').toLowerCase();

async function download(wb: ExcelJS.Workbook, kind: string, subject: string, quarterLabel: string) {
  applyWorkbookFont(wb);
  await saveWorkbook(wb, `${kind}-${fileSlug(subject)}-${fileSlug(quarterLabel)}.xlsx`);
}

export async function downloadClientFeeWorkbook(fee: ClientFeeRow): Promise<void> {
  await download(await buildClientFeeWorkbook(fee), 'fee-statement', fee.clientName, fee.quarterLabel);
}

export async function downloadClientFeeWorkingWorkbook(fee: ClientFeeRow): Promise<void> {
  await download(await buildClientFeeWorkingWorkbook(fee), 'fee-working', fee.clientName, fee.quarterLabel);
}

/**
 * The HOUSEHOLD invoice: one bill for the family, one line per account.
 *
 * Each line is the average capital, the rate and the fee, and the first two
 * multiply out to the third. The figures are the members' own fee rows
 * unchanged, so a line here and that member's individual statement always
 * agree. The tranche-level calculation is not in this file; see
 * `buildFamilyFeeWorkingWorkbook`.
 */
export async function buildFamilyInvoiceWorkbook(
  invoice: FamilyFeeInvoice,
): Promise<ExcelJS.Workbook> {
  const money = currencyFormat(invoice.currency);

  const wb = newWorkbook();
  const sheet = wb.addWorksheet('Invoice', { views: [{ showGridLines: false }] });
  sheet.columns = [
    { width: 34 }, // Account
    { width: 24 }, // Average daily AUM
    { width: 16 }, // Annual rate
    { width: 22 }, // Fee
  ];
  const width = sheet.columns.length;
  fitToPage(sheet);

  writeFeeHead(sheet, width, `Fee Invoice — ${invoice.familyName}`, invoice);

  const header = sheet.addRow([
    'Account',
    'Average daily AUM',
    'Annual rate',
    invoice.isEstimate ? 'Fee to date' : 'Fee',
  ]);
  header.height = 22;
  header.eachCell((cell, col) => {
    cell.font = { bold: true, size: 12, color: { argb: WHITE } };
    cell.fill = solid(NAVY);
    cell.border = BORDER;
    cell.alignment = { horizontal: col === 1 ? 'left' : 'right', vertical: 'middle' };
  });

  invoice.lines.forEach((line, i) => {
    const row = sheet.addRow([
      line.clientName,
      line.averageDailyAum ?? '—',
      line.feeRatePercent / 100,
      line.feeAmount,
    ]);
    row.height = 20;
    row.eachCell((cell, col) => {
      cell.font = { size: 11, color: { argb: INK } };
      cell.fill = solid(i % 2 === 1 ? ZEBRA : WHITE);
      cell.border = BORDER;
      cell.alignment = { horizontal: col === 1 ? 'left' : 'right', vertical: 'middle' };
    });
    row.getCell(2).numFmt = money.numFmt;
    row.getCell(3).numFmt = PERCENT;
    row.getCell(4).numFmt = money.numFmt;
  });

  // No rate on this line: members can sit on different ones, and a blended
  // figure would be read as a rate somebody was charged.
  const total = sheet.addRow([
    invoice.isEstimate ? 'Total to date' : 'Total due',
    invoice.totals.averageDailyAum ?? '—',
    '',
    invoice.totals.feeAmount,
  ]);
  total.height = 24;
  total.eachCell((cell, col) => {
    cell.font = { bold: true, size: 12, color: { argb: INK } };
    cell.fill = solid(LIGHT_NAVY);
    cell.border = TOTAL_BORDER;
    cell.alignment = { horizontal: col === 1 ? 'left' : 'right', vertical: 'middle' };
  });
  total.getCell(2).numFmt = money.numFmt;
  total.getCell(4).numFmt = money.numFmt;

  /**
   * Listed on the invoice itself, not omitted.
   *
   * A household bill that silently drops an account still reads as a complete
   * bill for the family, and the client is the party least able to notice. Any
   * excluded member is named with the reason.
   */
  if (invoice.unbilled.length > 0) {
    sheet.addRow([]);
    const heading = sheet.addRow(['Accounts not billed this quarter']);
    heading.font = { bold: true, size: 11, color: { argb: INK } };
    sheet.mergeCells(heading.number, 1, heading.number, width);

    for (const u of invoice.unbilled) {
      const row = sheet.addRow([u.clientName, u.reason]);
      row.getCell(1).font = { size: 11, color: { argb: INK } };
      row.getCell(2).font = { size: 11, color: { argb: MUTED } };
      sheet.mergeCells(row.number, 2, row.number, width);
    }
  }

  writeFeeNotes(sheet, width, 100, feeNotes(invoice.lines));

  return wb;
}

/**
 * The line-by-line calculation behind a household's invoice, as a file of its
 * own. For the firm, and for a family that asks how the fee was worked out.
 */
export async function buildFamilyFeeWorkingWorkbook(
  invoice: FamilyFeeInvoice,
): Promise<ExcelJS.Workbook> {
  const wb = newWorkbook();
  writeAccountDetailSheet(wb, invoice, currencyFormat(invoice.currency));
  return wb;
}

/**
 * The full per-account working.
 *
 * The invoice is what the family reads; this is what someone auditing it
 * reads: the method, the valuation provenance and the tranche-level
 * arithmetic, which is what a family querying a late deposit needs.
 */
function writeAccountDetailSheet(
  wb: ExcelJS.Workbook,
  invoice: FamilyFeeInvoice,
  money: { numFmt: string; locale: string },
): void {
  const sheet = wb.addWorksheet('Account Detail', { views: [{ showGridLines: false }] });
  sheet.columns = [
    { width: 32 },
    { width: 20 },
    { width: 13 },
    { width: 24 }, // holds "92 / 92 +10 tranches"
    { width: 13 },
    { width: 18 },
    { width: 40 },
    { width: 34 },
  ];

  const title = sheet.addRow([
    `How these fees were calculated — ${invoice.familyName}, ${invoice.quarterLabel}`,
  ]);
  title.font = { bold: true, size: 12 };
  sheet.mergeCells(title.number, 1, title.number, 8);
  sheet.addRow([]);

  /**
   * The method, stated before the numbers — this sheet has to stand on its own
   * for a family member who opens it without reading the invoice page first.
   */
  const methodTitle = sheet.addRow(['Method']);
  methodTitle.font = { bold: true, size: 11 };

  for (const text of [
    'Each account is charged at its own annual rate, divided by four for the quarter.',
    'Capital is charged only for the days it was actually invested. Money held from the start of ' +
      'the quarter is charged for the full quarter; money invested part-way through is charged ' +
      'only from that date to the end of the quarter.',
    'Indented rows below each account are the individual tranches of capital, with the exact ' +
      'number of days each was charged for. An account’s fee is the sum of its tranches.',
  ]) {
    const row = sheet.addRow([text]);
    row.font = { size: 10 };
    row.alignment = { wrapText: true, vertical: 'top' };
    sheet.mergeCells(row.number, 1, row.number, 8);
    sheet.getRow(row.number).height = 24;
  }

  sheet.addRow([]);

  const header = sheet.addRow([
    'Account',
    'Capital',
    'Annual rate',
    'Days at work',
    'Proration',
    'Fee',
    'Calculation',
    'Valuation source',
  ]);
  header.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
  header.eachCell((cell, col) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
    cell.border = THIN_BORDER;
    cell.alignment = { horizontal: col === 1 || col >= 7 ? 'left' : 'right' };
  });

  const asMoney = (n: number) =>
    n.toLocaleString(money.locale, {
      style: 'currency',
      currency: invoice.currency ?? 'USD',
    });

  for (const line of invoice.lines) {
    const lineSegments = feeSegments(line);
    const row = sheet.addRow([
      line.clientName,
      line.portfolioValue,
      line.feeRatePercent / 100,
      daysBilledLabel(line),
      effectiveProration(line),
      line.feeAmount,
      lineSegments.length > 0
        ? `Σ of ${lineSegments.length} tranche${lineSegments.length === 1 ? '' : 's'} below`
        : `${asMoney(line.portfolioValue)} × (${line.feeRatePercent}% ÷ 4) × ` +
          `(${line.daysBilled} ÷ ${line.daysInQuarter})`,
      VALUATION_SOURCE_LABEL[line.valuationSource] ?? line.valuationSource,
    ]);
    row.getCell(2).numFmt = money.numFmt;
    row.getCell(3).numFmt = '0.00%';
    row.getCell(5).numFmt = '0.00%';
    row.getCell(6).numFmt = money.numFmt;
    row.getCell(7).font = { size: 9, color: { argb: 'FF6B7280' } };
    row.getCell(8).font = { size: 9, color: { argb: 'FF6B7280' } };
    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.alignment = { horizontal: col === 1 || col >= 7 ? 'left' : 'right' };
    });

    /**
     * One indented row per tranche — this is the audit trail. A client who
     * added money mid-quarter can point at the line and see the day-count it
     * was actually billed over.
     */
    for (const seg of lineSegments) {
      const detail = sheet.addRow([
        seg.kind === 'opening'
          ? `      opening book, from ${formatDate(seg.from)}`
          : `      ${seg.amount >= 0 ? 'deployed' : 'withdrawn'} ${formatDate(seg.from)}`,
        seg.amount,
        line.feeRatePercent / 100 / 4,
        `${seg.days} / ${line.daysInQuarter}`,
        seg.days / line.daysInQuarter,
        seg.fee,
        `${asMoney(seg.amount)} × (${line.feeRatePercent}% ÷ 4) × (${seg.days} ÷ ${line.daysInQuarter})`,
        '',
      ]);
      detail.getCell(2).numFmt = money.numFmt;
      detail.getCell(3).numFmt = '0.0000%';
      detail.getCell(5).numFmt = '0.00%';
      detail.getCell(6).numFmt = money.numFmt;
      detail.eachCell((cell, col) => {
        cell.font = { size: 9, color: { argb: 'FF6B7280' } };
        cell.border = THIN_BORDER;
        cell.alignment = { horizontal: col === 1 || col >= 7 ? 'left' : 'right' };
      });
    }
  }

  const total = sheet.addRow([
    'Total',
    invoice.totals.portfolioValue,
    '',
    '',
    '',
    invoice.totals.feeAmount,
  ]);
  total.font = { bold: true };
  total.getCell(2).numFmt = money.numFmt;
  total.getCell(6).numFmt = money.numFmt;
  total.eachCell((cell, col) => {
    cell.border = { ...THIN_BORDER, top: { style: 'medium', color: { argb: 'FF111827' } } };
    cell.alignment = { horizontal: col === 1 ? 'left' : 'right' };
  });
}

export async function downloadFamilyInvoiceWorkbook(invoice: FamilyFeeInvoice): Promise<void> {
  await download(
    await buildFamilyInvoiceWorkbook(invoice),
    'fee-invoice',
    invoice.familyName,
    invoice.quarterLabel,
  );
}

export async function downloadFamilyFeeWorkingWorkbook(invoice: FamilyFeeInvoice): Promise<void> {
  await download(
    await buildFamilyFeeWorkingWorkbook(invoice),
    'fee-working',
    invoice.familyName,
    invoice.quarterLabel,
  );
}

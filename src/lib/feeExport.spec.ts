import type ExcelJS from 'exceljs';
import {
  buildClientFeeWorkbook,
  buildClientFeeWorkingWorkbook,
  buildFamilyFeeWorkingWorkbook,
  buildFamilyInvoiceWorkbook,
} from './feeExport';
import type { ClientFeeRow, FamilyFeeInvoice } from '@/types/reports';

const line: ClientFeeRow = {
  clientId: 'a', clientName: 'Asha', feeRatePercent: 2, portfolioValue: 150_000,
  averageDailyAum: (100_000 * 92 + 50_000 * 46) / 92, openingValue: 100_000,
  segments: [
    { from: '2026-10-01', kind: 'opening', amount: 100_000, days: 92, fee: 500 },
    { from: '2026-11-16', kind: 'flow', amount: 50_000, days: 46, fee: 125 },
  ],
  quarter: 'Q4-CY26', quarterLabel: 'Q4 CY26', quarterStart: '2026-10-01', quarterEnd: '2026-12-31',
  daysBilled: 92, daysInQuarter: 92, isEstimate: false, feeAmount: 625, valuationSource: 'snapshot', currency: 'USD',
};

const invoice: FamilyFeeInvoice = {
  familyId: 'f', familyName: 'Shah', market: 'US', currency: 'USD', quarter: 'Q4-CY26', quarterLabel: 'Q4 CY26',
  quarterStart: '2026-10-01', quarterEnd: '2026-12-31', isEstimate: false, lines: [line], unbilled: [],
  totals: { memberCount: 1, billedCount: 1, portfolioValue: 150_000, averageDailyAum: 125_000, feeAmount: 625, effectiveAnnualRatePercent: 2 },
};

const names = (wb: ExcelJS.Workbook) => wb.worksheets.map((s) => s.name);
const rowsOf = (sheet: ExcelJS.Worksheet) => {
  const rows: any[][] = [];
  sheet.eachRow((r) => rows.push((r.values as any[]).slice(1)));
  return rows;
};

describe('the fee documents a client receives', () => {
  it('bill a household on one sheet, each line multiplying out to its fee', async () => {
    const wb = await buildFamilyInvoiceWorkbook(invoice);
    expect(names(wb)).toEqual(['Invoice']);
    const rows = rowsOf(wb.worksheets[0]);
    expect(rows).toContainEqual(['Account', 'Average daily AUM', 'Annual rate', 'Fee']);
    expect(rows).toContainEqual(['Asha', 125_000, 0.02, 625]);
    expect(rows).toContainEqual(['Total due', 125_000, '', 625]);
    expect((125_000 * 0.02) / 4).toBe(625);
  });

  it('state one client’s fee on one sheet', async () => {
    const wb = await buildClientFeeWorkbook(line);
    expect(names(wb)).toEqual(['Fee Statement']);
    const rows = rowsOf(wb.worksheets[0]);
    expect(rows).toContainEqual(['Average daily AUM', 125_000]);
    expect(rows).toContainEqual(['Annual fee rate', 0.02]);
    expect(rows).toContainEqual(['Fee for the quarter', 625]);
  });

  it('carry none of the working', async () => {
    for (const wb of [await buildFamilyInvoiceWorkbook(invoice), await buildClientFeeWorkbook(line)]) {
      const text = JSON.stringify(rowsOf(wb.worksheets[0]));
      expect(text).not.toMatch(/tranche|proration|billable capital|days billed|valuation source|Σ/i);
    }
  });

  it('give a day-count only to an account charged for part of the quarter', async () => {
    const part = { ...line, segments: [], averageDailyAum: 150_000, daysBilled: 46, feeAmount: 375 };
    expect(rowsOf((await buildClientFeeWorkbook(part)).worksheets[0])).toContainEqual(['Days charged', '46 of 92']);
    expect(JSON.stringify(rowsOf((await buildClientFeeWorkbook(line)).worksheets[0]))).not.toContain('Days charged');
  });

  it('name an account that was not billed, and call an open quarter an estimate', async () => {
    const rows = rowsOf((await buildFamilyInvoiceWorkbook({
      ...invoice, isEstimate: true, unbilled: [{ clientId: 'b', clientName: 'Bela', reason: 'Mandate is closed' }],
    })).worksheets[0]);
    expect(rows.some((r) => String(r[0]).startsWith('Estimate'))).toBe(true);
    expect(rows.some((r) => r[0] === 'Bela' && r[1] === 'Mandate is closed')).toBe(true);
    expect(rows.some((r) => r[0] === 'Total to date')).toBe(true);
  });
});

describe('the detailed calculation, a file of its own', () => {
  it('proves a client’s fee from its average daily AUM, with a live formula', async () => {
    const sheet = (await buildClientFeeWorkingWorkbook(line)).getWorksheet('Fee Calculation')!;
    let check: any;
    sheet.eachRow((r) => { if (String(r.getCell(1).value).startsWith('Check')) check = r; });
    expect(check.getCell(2).value).toBe(125_000);
    expect(check.getCell(5).value).toEqual({ formula: `B${check.number}*D${check.number}*92/92`, result: 625 });
  });

  it('lists every tranche of a household’s accounts', async () => {
    const rows = rowsOf((await buildFamilyFeeWorkingWorkbook(invoice)).getWorksheet('Account Detail')!);
    expect(rows.filter((r) => /opening book|deployed/.test(String(r[0]))).map((r) => r[5])).toEqual([500, 125]);
  });
});

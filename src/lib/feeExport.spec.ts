import { buildClientFeeWorkbook, buildFamilyInvoiceWorkbook } from './feeExport';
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

describe('fee exports', () => {
  it('prove a client’s fee from its average daily AUM, with a live formula', async () => {
    const sheet = (await buildClientFeeWorkbook(line)).getWorksheet('Fee Calculation')!;
    let check: any;
    sheet.eachRow((r) => { if (String(r.getCell(1).value).startsWith('Check')) check = r; });
    expect(check.getCell(2).value).toBe(125_000);
    expect(check.getCell(5).value).toEqual({ formula: `B${check.number}*D${check.number}*92/92`, result: 625 });
  });

  it('keep every invoice figure under its own heading', async () => {
    const invoice: FamilyFeeInvoice = {
      familyId: 'f', familyName: 'Shah', market: 'US', currency: 'USD', quarter: 'Q4-CY26', quarterLabel: 'Q4 CY26',
      quarterStart: '2026-10-01', quarterEnd: '2026-12-31', isEstimate: false, lines: [line], unbilled: [],
      totals: { memberCount: 1, billedCount: 1, portfolioValue: 150_000, averageDailyAum: 125_000, feeAmount: 625, effectiveAnnualRatePercent: 2 },
    };
    const sheet = (await buildFamilyInvoiceWorkbook(invoice)).getWorksheet('Invoice')!;
    const rows: any[][] = [];
    sheet.eachRow((r) => rows.push((r.values as any[]).slice(1)));
    const header = rows.find((r) => r[0] === 'Account')!;
    const at = (name: string) => header.indexOf(name);
    for (const r of [rows.find((x) => x[0] === 'Asha')!, rows.find((x) => x[0] === 'Total due')!]) {
      expect(r[at('Billable capital')]).toBe(150_000);
      expect(r[at('Avg daily AUM')]).toBe(125_000);
      expect(r[at('Annual rate')]).toBe(0.02);
      expect(r[at('Fee')]).toBe(625);
    }
  });
});

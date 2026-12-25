import { feeFromAverage, feeWorking } from './feeFormula';

const row = { averageDailyAum: 160_000, feeRatePercent: 2, daysBilled: 46, daysInQuarter: 92, feeAmount: 400, currency: 'USD' };

describe('the fee a schedule row can be checked by', () => {
  it('is average × annual rate ÷ 4 × days billed ÷ days in quarter', () => {
    expect(feeFromAverage(row)).toBeCloseTo(160_000 * 0.005 * 0.5, 10);
    expect(feeWorking(row)).toBe('$160,000.00 × 2% ÷ 4 × 46 ÷ 92 days = $400.00');
  });

  it('reproduces a fee whose capital moved mid-quarter', () => {
    // 100,000 held all 92 days and 50,000 added for the last 30.
    const averageDailyAum = (100_000 * 92 + 50_000 * 30) / 92;
    const billed = 100_000 * 0.005 + 50_000 * 0.005 * (30 / 92);
    expect(feeFromAverage({ ...row, averageDailyAum, daysBilled: 92 })).toBeCloseTo(billed, 8);
  });

  it('states both figures when the fee on record is not what the working gives', () => {
    expect(feeWorking({ ...row, feeAmount: 410 })).toContain('against $410.00 on record');
  });

  it('claims nothing for a row without an average', () => {
    expect(feeWorking({ ...row, averageDailyAum: null })).toBeNull();
  });
});

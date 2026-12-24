import { ACCOUNTS, AS_OF, ASSET_CLASSES, HOUSEHOLD, PORTFOLIOS, TOTAL, YEAR } from './demo-book';
import { xirr } from './xirr';

const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;

describe('the sample household', () => {
  it('adds up to one total however it is cut', () => {
    expect(TOTAL).toBe(48.8);
    expect(sum(PORTFOLIOS.map((p) => p.value))).toBe(TOTAL);
    expect(sum(ACCOUNTS.map((a) => a.value))).toBe(TOTAL);
    expect(sum(ASSET_CLASSES.map((a) => a.value))).toBe(TOTAL);
    expect(sum([YEAR.opening, YEAR.added, YEAR.gain])).toBe(TOTAL);
    expect(sum([HOUSEHOLD.invested, HOUSEHOLD.gain])).toBe(TOTAL);
  });

  it('shows returns its own cash flows produce', () => {
    for (const p of PORTFOLIOS) expect(xirr(p.flows, p.value, AS_OF)!.toFixed(1)).toBe(p.xirr.toFixed(1));
    const flows = PORTFOLIOS.flatMap((p) => p.flows);
    expect(xirr(flows, TOTAL, AS_OF)!.toFixed(1)).toBe(HOUSEHOLD.xirr.toFixed(1));
    expect(sum(flows.map((f) => f.amount))).toBe(HOUSEHOLD.invested);
    expect(sum(flows.filter((f) => f.t > Date.UTC(2025, 11, 18)).map((f) => f.amount))).toBe(YEAR.added);
  });
});

describe('xirr', () => {
  it('matches a hand-checked case and refuses an empty one', () => {
    expect(xirr([{ t: Date.UTC(2025, 0, 1), amount: 100 }], 110, Date.UTC(2026, 0, 1))).toBeCloseTo(10, 6);
    expect(xirr([], 100, AS_OF)).toBeNull();
  });

  it('backs the worked example in the XIRR guide', () => {
    const flows = [{ t: Date.UTC(2025, 0, 1), amount: 10 }, { t: Date.UTC(2025, 6, 1), amount: 10 }];
    expect(xirr(flows, 22, Date.UTC(2026, 0, 1))).toBeCloseTo(13.4, 1);
  });
});

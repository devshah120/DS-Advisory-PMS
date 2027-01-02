import { classSummary, classValues, overviewAum, roundedShares, totalOf, usCountryAllocation, weightsByBasis, type AssetClass } from './allocation';

/** The US book as it stood on 2026-12-25, one line per class. */
const ROWS: Array<{ assetClass: AssetClass; value: number }> = [
  { assetClass: 'EQUITY', value: 572_927.59 },
  { assetClass: 'COMMODITIES', value: 35_233.24 },
];
const CASH = 47_500;
const AUM = 655_660.83;

describe('total AUM is holdings plus cash', () => {
  it('counts cash in the total and in every class weight', () => {
    const values = classValues(ROWS, (r) => r, CASH);
    expect(totalOf(values)).toBeCloseTo(AUM, 2);

    const weight = Object.fromEntries(classSummary(values).map((l) => [l.assetClass, l.weight]));
    expect(weight.CASH).toBeCloseTo(7.24, 2);
    expect(weight.COMMODITIES).toBeCloseTo(5.37, 2);
    expect(weight.EQUITY).toBeCloseTo(87.38, 2);
    expect(classSummary(values).reduce((s, l) => s + l.weight, 0)).toBeCloseTo(100, 8);
  });

  it('counts a money-market fund as cash, once', () => {
    const values = classValues([...ROWS, { assetClass: 'CASH' as AssetClass, value: 2_500 }], (r) => r, CASH);
    expect(values.CASH).toBe(50_000);
    expect(totalOf(values)).toBeCloseTo(AUM + 2_500, 2);
  });

  it('reads the same AUM from an API that includes cash and one that does not', () => {
    const holdings = AUM - CASH;
    expect(overviewAum({ totalAUM: AUM, holdingsValue: holdings, totalCash: CASH })).toBeCloseTo(AUM, 2);
    expect(overviewAum({ totalAUM: holdings, totalCash: CASH })).toBeCloseTo(AUM, 2);
  });

  it('weighs an Asset View against the whole AUM on the "total" basis, its own class on "sleeve"', () => {
    const equities = [ROWS[0]];
    expect(weightsByBasis(equities, (r) => r, 0, 'total', AUM)[0]).toBeCloseTo(87.38, 2);
    expect(weightsByBasis(equities, (r) => r, 0, 'sleeve', AUM)[0]).toBe(100);
  });
});

describe('the Performance allocation cards add up', () => {
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0).toFixed(1);
  const rows = (weights: number[]) => weights.map((weight, i) => ({ key: `Sector ${i}`, weight }));

  it('prints shares that total exactly 100.0', () => {
    // Rounded one by one these print 33.3 × 3 = 99.9 and 16.7 × 6 = 100.2.
    expect(sum(roundedShares(rows([1 / 3, 1 / 3, 1 / 3])))).toBe('100.0');
    expect(sum(roundedShares(rows(Array(6).fill(1 / 6))))).toBe('100.0');
  });

  it('never moves a share by a tenth or more, and leaves exact ones alone', () => {
    const weights = [0.2534, 0.1371, 0.1192, 0.1058, 0.0861, 0.0813, 0.0746, 0.0652, 0.0412, 0.0361];
    const shares = roundedShares(rows(weights));
    expect(sum(shares)).toBe('100.0');
    shares.forEach((s, i) => expect(Math.abs(s - weights[i] * 100)).toBeLessThan(0.1));
    expect(roundedShares(rows([0.57, 0.29, 0.14]))).toEqual([57, 29, 14]);
  });

  it('prints the same cash share whatever it sits beside', () => {
    const cash = { key: 'Cash', weight: 0.07357 };
    for (const others of [[0.73559, 0.19084], [0.92643], [0.4, 0.3, 0.2, 0.02643]]) {
      const shares = roundedShares([...rows(others), cash]);
      expect(shares[shares.length - 1]).toBe(7.4);
      expect(sum(shares)).toBe('100.0');
    }
  });

  it('does not dress up rows that fall short as 100', () => {
    expect(sum(roundedShares(rows([0.5, 0.422])))).toBe('92.2');
    expect(roundedShares([])).toEqual([]);
  });
});

describe('country allocation of a US book', () => {
  it('is all United States when the book holds no cash', () => {
    expect(usCountryAllocation({ holdingsValue: 155_458.52, cash: 0 })).toEqual([
      { key: 'United States', value: 155_458.52, weight: 1 },
    ]);
  });

  it('keeps cash as its own line, and is empty for an empty book', () => {
    const slices = usCountryAllocation({ holdingsValue: 900, cash: 100 });
    expect(slices.map((s) => [s.key, s.weight])).toEqual([['United States', 0.9], ['Cash', 0.1]]);
    expect(usCountryAllocation({ holdingsValue: 0, cash: 0 })).toEqual([]);
  });
});

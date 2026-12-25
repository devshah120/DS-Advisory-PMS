import { classSummary, classValues, overviewAum, totalOf, weightsByBasis, type AssetClass } from './allocation';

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

import { aumWeightedXirr, weightedXirrNote } from './aumWeighted';

describe('AUM-weighted XIRR', () => {
  it('weights each account by its assets', () => {
    const w = aumWeightedXirr([
      { portfolioValue: 300_000, xirr: 10 },
      { portfolioValue: 100_000, xirr: 30 },
    ]);
    expect(w.percent).toBeCloseTo(15, 10);
    expect(weightedXirrNote(w)).toBe('AUM-weighted across 2 eligible accounts');
  });

  it('leaves an account whose XIRR is n/a out of the rate and the weights', () => {
    const w = aumWeightedXirr([
      { portfolioValue: 200_000, xirr: 12 },
      { portfolioValue: 800_000, xirr: null }, // under 30 days old
    ]);
    expect(w).toEqual({ percent: 12, eligible: 1 });
    expect(weightedXirrNote(w)).toBe('AUM-weighted across 1 eligible account');
  });

  it('has no rate when no account is eligible', () => {
    expect(aumWeightedXirr([{ portfolioValue: 5_000, xirr: null }, { portfolioValue: 0, xirr: 8 }])).toEqual({
      percent: null,
      eligible: 0,
    });
  });
});

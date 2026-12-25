/**
 * The book's XIRR as the average of its accounts' own, each counted by its
 * share of assets. An account whose XIRR is withheld (n/a) is left out of both
 * the numerator and the weights: counted at 0% it would drag the figure down.
 */
export interface WeightedXirr {
  /** Percent, or null when no account has an XIRR to average. */
  percent: number | null;
  /** Accounts the figure covers. */
  eligible: number;
}

export function aumWeightedXirr(
  accounts: readonly { portfolioValue: number; xirr: number | null }[],
): WeightedXirr {
  let weighted = 0;
  let assets = 0;
  let eligible = 0;
  for (const { portfolioValue, xirr } of accounts) {
    if (xirr === null || !(portfolioValue > 0)) continue;
    weighted += xirr * portfolioValue;
    assets += portfolioValue;
    eligible += 1;
  }
  return { percent: assets > 0 ? weighted / assets : null, eligible };
}

export function weightedXirrNote({ eligible }: WeightedXirr): string {
  return `AUM-weighted across ${eligible} eligible account${eligible === 1 ? '' : 's'}`;
}

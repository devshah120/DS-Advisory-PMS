const DAY = 86400000;

/** Money put in (positive) on a date. */
export type Flow = { t: number; amount: number };

/**
 * The yearly rate at which every flow, compounded from its own date, adds up
 * to the closing value. Bisection: the sum rises with the rate, so there is
 * one answer and no starting guess to get wrong.
 */
export function xirr(flows: Flow[], value: number, end: number): number | null {
  const live = flows.filter((f) => f.amount > 0);
  if (!live.length || value <= 0) return null;
  let lo = -0.99;
  let hi = 10;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const sum = live.reduce((s, f) => s + f.amount * Math.pow(1 + mid, (end - f.t) / DAY / 365), 0);
    if (sum > value) hi = mid;
    else lo = mid;
  }
  return ((lo + hi) / 2) * 100;
}

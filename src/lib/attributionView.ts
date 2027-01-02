import type { GainBridge, SecurityAttributionRow } from './performance-insights.api';

/**
 * The totals under the contributors and draggers tables, read by the screen,
 * the PDF and the workbook, and the walk from unrealized P&L to the period's
 * Net Gain, which only the workbook shows.
 *
 * Every figure is totalled as it is PRINTED. Rounding each row and then the
 * exact sum separately leaves a table whose rows add up to one more or less
 * than its own total, and a reader with a calculator finds it.
 */

/** Percentages print at two decimals, so a printed fraction is a whole number of these. */
const PRINTED = 1e4;

export interface TableTotal {
  /** Whole currency units. */
  gain: number;
  /** Fraction. Null when no row carries one. */
  contribution: number | null;
}

export function tableTotal(rows: ReadonlyArray<Pick<SecurityAttributionRow, 'gain' | 'contribution'>>): TableTotal {
  const shares = rows.flatMap((r) => (r.contribution === null ? [] : [Math.round(r.contribution * PRINTED)]));
  return {
    gain: rows.reduce((s, r) => s + Math.round(r.gain), 0),
    contribution: shares.length ? shares.reduce((s, v) => s + v, 0) / PRINTED : null,
  };
}

export interface BridgePart {
  label: string;
  /** Whole currency units, signed as it adds to the Net Gain. */
  value: number;
}

export interface BridgeLine {
  parts: BridgePart[];
  /** The sum of `parts`. */
  netGain: number;
}

/**
 * Unrealized P&L + Realized P&L + Dividends/Income − Fees/FX/Cash Adj = Net Gain.
 * The unit or two that rounding leaves goes to the largest part.
 */
export function bridgeLine(b: GainBridge): BridgeLine {
  const parts = [
    { label: 'Unrealized P&L', value: Math.round(b.unrealizedChange) },
    { label: 'Realized P&L', value: Math.round(b.realized) },
    { label: 'Dividends/Income', value: Math.round(b.income) },
    { label: 'Fees/FX/Cash Adj', value: Math.round(b.adjustments - b.fees) },
  ];
  const netGain = Math.round(b.netGain);
  const largest = parts.reduce((max, p) => (Math.abs(p.value) > Math.abs(max.value) ? p : max));
  largest.value += netGain - parts.reduce((s, p) => s + p.value, 0);
  return { parts, netGain };
}

/** Column headings, in table order. "Security Return" is the holding's own; "% Contribution" is its share of the book's. */
export const ATTRIBUTION_COLUMNS = ['Holding', 'Avg Weight', 'Security Return', 'Net Gain', '% Contribution'] as const;

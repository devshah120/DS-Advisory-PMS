import type { GainBridge, SecurityAttributionRow } from './performance-insights.api';

/**
 * The totals under the contributors and detractors tables, and the line that
 * walks from unrealized P&L to the period's Net Gain. The sheet, the PDF and
 * the workbook all read them from here.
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

/** The bridge in words: "Unrealized P&L 1,200 + Realized P&L -150 + Dividends/Income 40 - Fees/FX/Cash Adj 25 = Net Gain 1,065". */
export function bridgeText(b: GainBridge, money: (n: number) => string): string {
  const { parts, netGain } = bridgeLine(b);
  const costs = parts[parts.length - 1];
  const sources = parts.slice(0, -1).map((p) => `${p.label} ${money(p.value)}`);
  // `|| 0`: a book with no costs subtracts 0, not -0.
  return `${sources.join(' + ')} - ${costs.label} ${money(-costs.value || 0)} = Net Gain ${money(netGain)}`;
}

/** Column headings, in table order. "Security Return" is the holding's own; "% Contribution" is its share of the book's. */
export const ATTRIBUTION_COLUMNS = ['Holding', 'Avg Weight', 'Security Return', 'Net Gain', '% Contribution'] as const;

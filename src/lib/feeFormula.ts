import type { ClientFeeRow } from '@/types/reports';
import { formatCurrency } from './utils';

type Audited = Pick<
  ClientFeeRow,
  'averageDailyAum' | 'feeRatePercent' | 'daysBilled' | 'daysInQuarter' | 'feeAmount' | 'currency'
>;

/** How every fee on the schedule is worked out, whatever moved during the quarter. */
export const FEE_FORMULA = 'Avg Daily AUM × annual rate ÷ 4 × days billed ÷ days in quarter';

/** The fee a row's printed figures give, or null when it carries no average to work from. */
export function feeFromAverage(row: Omit<Audited, 'feeAmount' | 'currency'>): number | null {
  if (row.averageDailyAum == null || row.daysInQuarter <= 0) return null;
  return row.averageDailyAum * (row.feeRatePercent / 100 / 4) * (row.daysBilled / row.daysInQuarter);
}

/**
 * One row's working, with its own numbers in it. Should the fee on record not
 * be what the working gives, both are stated rather than one passed off as the
 * other.
 */
export function feeWorking(row: Audited): string | null {
  const fee = feeFromAverage(row);
  if (fee === null) return null;
  const money = (v: number) => formatCurrency(v, row.currency);
  const working =
    `${money(row.averageDailyAum!)} × ${row.feeRatePercent}% ÷ 4 × ` +
    `${row.daysBilled} ÷ ${row.daysInQuarter} days = ${money(fee)}`;
  return Math.abs(fee - row.feeAmount) < 0.01 ? working : `${working}, against ${money(row.feeAmount)} on record`;
}

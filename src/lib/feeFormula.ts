import { proratedTrancheCount, type ClientFeeRow } from '@/types/reports';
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

type Noted = Pick<
  ClientFeeRow,
  'clientName' | 'daysBilled' | 'daysInQuarter' | 'isEstimate' | 'segments'
>;

/**
 * What a client is told under the figures, on screen and in the download: how
 * the fee follows from them, and only what else applies to these accounts.
 * Each sentence is its own entry.
 */
export function feeNotes(rows: Noted[]): string[] {
  if (rows.length === 0) return [];

  const quarter = rows[0].daysInQuarter;
  // Days an account held throughout was charged for: the whole quarter once it
  // has closed, the days elapsed while it is open.
  const charged = Math.max(...rows.map((r) => r.daysBilled));
  const formula = 'Fee = average daily AUM × annual rate ÷ 4';

  const notes = [
    charged >= quarter
      ? `${formula}.`
      : `${formula}, for ${charged} of ${quarter} days${rows[0].isEstimate ? ' so far' : ''}.`,
  ];
  if (rows.some((r) => proratedTrancheCount(r) > 0)) {
    notes.push('Money added or withdrawn during the quarter is charged only for the days it was invested.');
  }
  for (const r of rows) {
    if (r.daysBilled < charged) {
      notes.push(`${r.clientName} joined during the quarter and is charged for ${r.daysBilled} of ${quarter} days.`);
    }
  }
  return notes;
}

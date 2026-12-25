import type { Market } from './market-scope';
import type { PeriodOption } from './portfolio-history.api';
import { DEFAULT_INCEPTION_ISO, todayIso } from './custom-range';

/**
 * The windows a review pack can be asked for.
 *
 * Six are always offered: month, quarter and year to date, the last calendar
 * quarter, since inception and a custom range. They need no answer from the
 * server, so the picker is never empty while the account's own list (its older
 * quarters and closed years) is loading, or when that request fails.
 *
 * Codes are the API's (portfolio-reconstruction/periods.ts).
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The calendar quarter closed most recently before `today`, coded on the book's own calendar. */
export function lastCalendarQuarter(market: Market, today = todayIso()): { code: string; label: string } {
  const month = Number(today.slice(5, 7)) - 1;
  const running = Math.floor(month / 3);
  const quarter = (running + 3) % 4; // 0 = January to March
  const year = Number(today.slice(0, 4)) - (running === 0 ? 1 : 0);
  const yy = (y: number) => String(y % 100).padStart(2, '0');
  // India's year runs April to March and is named for the year it ends in, so
  // January to March is the fourth quarter of the year just named.
  const code =
    market === 'INDIA'
      ? `Q${((quarter + 3) % 4) + 1}-FY${yy(quarter === 0 ? year : year + 1)}`
      : `Q${quarter + 1}-CY${yy(year)}`;
  return { code, label: `Last calendar quarter (${MONTHS[quarter * 3]} to ${MONTHS[quarter * 3 + 2]} ${year})` };
}

/** `server` is the subject's own list, or null while it is loading or when it could not be read. */
export function reviewPeriods(market: Market, server: readonly PeriodOption[] | null, today = todayIso()): PeriodOption[] {
  const inceptionIso = server?.[0]?.inceptionIso ?? DEFAULT_INCEPTION_ISO;
  const last = lastCalendarQuarter(market, today);
  const standard = (
    [
      ['MTD', 'Month to date', 'Current'],
      ['QTD', 'Quarter to date', 'Current'],
      ['FYTD', market === 'INDIA' ? 'Financial year to date' : 'Year to date', 'Current'],
      [last.code, last.label, 'Quarters'],
      ['INCEPTION', 'Since inception', 'Current'],
      ['CUSTOM', 'Custom date range', 'Custom'],
    ] as const
  ).map(([code, label, group]) => ({
    code,
    label,
    group,
    hint: server?.find((p) => p.code === code)?.hint ?? '',
    inceptionIso,
  }));

  const offered = new Set(standard.map((p) => p.code));
  // The US year to date is the calendar year to date: one window, listed once.
  if (market === 'US') offered.add('CYTD');
  return [...standard, ...(server ?? []).filter((p) => !offered.has(p.code))];
}

/**
 * The window the dialog opens on: the last closed quarter, this being a
 * quarterly document, or the running one for an account too new to have closed any.
 */
export function defaultReviewPeriod(market: Market, server: readonly PeriodOption[] | null, today = todayIso()): string {
  if (!server) return lastCalendarQuarter(market, today).code;
  return server.find((p) => p.group === 'Quarters')?.code ?? 'QTD';
}

import { formatSignedPct } from './utils';

/**
 * The reporting convention shared by the client and household sheets AND their
 * PDF/XLSX exports.
 *
 * XIRR is an annualized rate by definition, so quoting it over a 45-day window
 * misnames the figure. Windows shorter than a year lead with the absolute
 * money-weighted return over the window (period MWRR); a year or longer leads
 * with XIRR per annum. The benchmark and alpha always follow the headline's
 * basis, so the spread is like-for-like.
 *
 * Lives in lib (not beside the React component) so the export builders bind to
 * the same function the dashboard does. They previously read `benchmark.xirr`
 * directly, which on a 45-day window put an annualized +98.00% benchmark beside
 * a de-annualized -0.61% portfolio return - an alpha that did not reconcile.
 */
export const ANNUALIZE_FROM_DAYS = 365;

/** Why an XIRR is withheld. Mirrors the API's measured-xirr.ts. */
export type XirrGap = 'SHORT_HISTORY' | 'INCOMPLETE_LEDGER' | 'NO_CAPITAL' | 'NO_SOLUTION';

export interface ReturnFigures {
  periodDays: number;
  from: string;
  to: string;
  openingValue: number;
  closingValue: number;
  netFlows: number;
  returnPct: number | null;
  annualizedReturnPct: number | null;
  /** Why there is no XIRR, in the API's words: too short a history, or an incomplete ledger. */
  xirrNote?: string | null;
  /** The same reason as a code. */
  xirrGap?: XirrGap | null;
  benchmark: { code: string; xirr: number | null; interim: number | null } | null;
  alpha: number | null;
  annualizedAlpha: number | null;
}

export interface ReturnBasis {
  annual: boolean;
  /** Headline portfolio figure on the active basis. */
  portfolio: number | null;
  benchmark: number | null;
  alpha: number | null;
  /** " p.a." on the annualized basis, empty otherwise. */
  suffix: string;
  headlineLabel: string;
}

export function returnBasis(r: ReturnFigures): ReturnBasis {
  const annual = r.periodDays >= ANNUALIZE_FROM_DAYS;
  return annual
    ? {
        annual,
        portfolio: r.annualizedReturnPct,
        benchmark: r.benchmark?.xirr ?? null,
        alpha: r.annualizedAlpha,
        suffix: ' p.a.',
        headlineLabel: 'Annualized return (XIRR)',
      }
    : {
        annual,
        portfolio: r.returnPct,
        benchmark: r.benchmark?.interim ?? null,
        alpha: r.alpha,
        suffix: '',
        headlineLabel: 'Money-weighted period return',
      };
}

/**
 * An XIRR (fraction) as every screen prints it: the rate, or "n/a" with the
 * reason as its tooltip. Never 0.00%, which claims it was measured and flat.
 */
export function xirrText(rate: number | null, note?: string | null): { text: string; title?: string } {
  return rate === null ? { text: 'n/a', title: note ?? undefined } : { text: signedPct(rate) };
}

const GAP_TEXT: Record<XirrGap, string> = {
  SHORT_HISTORY: 'n/a (under 30 days)',
  INCOMPLETE_LEDGER: 'n/a (incomplete cash ledger)',
  NO_CAPITAL: 'n/a',
  NO_SOLUTION: 'n/a',
};

/** The reason in the few words a printed statement has room for, having no tooltip. */
export function xirrGapText(gap: XirrGap | null | undefined): string | null {
  return gap ? GAP_TEXT[gap] : null;
}

/** A fraction as a signed percentage: 0.018 -> "+1.80%". */
export const signedPct = (v: number, dp = 2) => formatSignedPct(v * 100, dp);

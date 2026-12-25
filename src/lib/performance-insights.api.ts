import { apiClient } from './api';
import { returnBasis } from './returnBasis';
import { AssetScope, scopeParams } from './asset-class';

/**
 * The Performance sheet's analytical panels — the multi-period matrix and the
 * security-level attribution — for a client or a household.
 *
 * This file also owns how both are READ (which basis a matrix cell is on, what
 * the footnotes say, which rows are listed) so the sheet, the PDF and the
 * workbook print the same thing. Rendering lives with each surface.
 */

export type MatrixHorizon = '1M' | '3M' | '6M' | 'FYTD' | '1Y' | '3Y' | 'SI';

/** One horizon, with the engine's raw figures; `matrixCell()` puts it on its basis. */
export interface MatrixColumn {
  key: MatrixHorizon;
  /** "1M" … "FYTD" (India) / "YTD" (US) … "Since Inception". */
  label: string;
  /** False when the horizon starts before inception: printed as "—". */
  available: boolean;
  reason?: string;
  from: string | null;
  to: string;
  clampedToInception: boolean;
  daysClamped: number;
  periodDays: number;
  openingValue: number;
  closingValue: number;
  netFlows: number;
  returnPct: number | null;
  annualizedReturnPct: number | null;
  /** Why there is no XIRR p.a. */
  xirrNote?: string | null;
  returnReason?: string;
  benchmark: { code: string; name: string; xirr: number | null; interim: number | null } | null;
  alpha: number | null;
  annualizedAlpha: number | null;
}

export interface PerformanceMatrix {
  asOf: string;
  market: string;
  benchmark: { code: string; name: string } | null;
  /** The day the money arrived. A horizon that opens before it is blank. */
  fundedOn?: string | null;
  columns: MatrixColumn[];
}

export interface SecurityAttributionRow {
  symbol: string;
  /** The scheme name, on a mutual fund (its symbol is an ISIN). */
  name?: string;
  sector: string | null;
  openingValue: number;
  closingValue: number;
  /** Buys − sale proceeds inside the window. */
  netPurchases: number;
  /** Dividends received inside the window. */
  income: number;
  /** (Closing − Opening) − Net Purchases + Income. */
  gain: number;
  /** Time-weighted share of the book's capital, as a fraction. */
  avgWeight: number | null;
  /** Money-weighted return over the span held, as a fraction. */
  returnPct: number | null;
  /** Gain ÷ the book's capital base, as a fraction. */
  contribution: number | null;
  status: 'held' | 'bought' | 'sold';
}

/** The window's Net Gain by source. */
export interface GainBridge {
  /** Unrealized P&L at the close less unrealized P&L at the open. */
  unrealizedChange: number;
  realized: number;
  income: number;
  /** Positive amount. */
  fees: number;
  /** Cost restated between the two valuations. */
  adjustments: number;
  netGain: number;
}

export interface SecurityAttribution {
  from: string;
  to: string;
  periodDays: number;
  capitalBase: number | null;
  /** The window's Net Gain: closing − opening − net flows. */
  portfolioGain: number;
  securitiesGain: number;
  /** Account-level fees and charges booked without a symbol. */
  unattributedGain: number;
  /** portfolioGain − securitiesGain − unattributedGain; zero when the books tie. */
  residual: number;
  /** Null, or absent from an older API, when a valuation carries no cost. */
  bridge?: GainBridge | null;
  totalContribution: number | null;
  rows: SecurityAttributionRow[];
  top: SecurityAttributionRow[];
  bottom: SecurityAttributionRow[];
}

/** One session on the growth-of-100 line. */
export interface EquityCurvePoint {
  /** YYYY-MM-DD. */
  date: string;
  portfolio: number;
  benchmark: number | null;
}

/**
 * Growth of 100 over the window. Money-weighted like every other figure on the
 * sheet: the last point is 100 × (1 + the period return), and the benchmark's
 * is the cash-flow matched index on the same basis.
 */
export interface EquityCurve {
  from: string;
  to: string;
  benchmark: { code: string; name: string } | null;
  points: EquityCurvePoint[];
  /** Why there is no line, when `points` is empty. */
  reason?: string;
}

/** What the sheet hands the exports alongside the period figures. */
export interface PerformanceInsights {
  curve: EquityCurve | null;
  matrix: PerformanceMatrix | null;
  attribution: SecurityAttribution | null;
}

const day = (iso: string) => iso.slice(0, 10);

/**
 * Every panel for the window on screen.
 *
 * The attribution is asked for over the loaded window's own dates (a custom
 * range from its opening valuation to its close), so it measures exactly the
 * window the headline does, whatever period code produced it. The matrix runs
 * to the window's close against the index the headline used. Any one failing
 * leaves the others, and the sheet, intact.
 */
export async function loadInsights(
  subject: { kind: 'client' | 'family'; id: string },
  window: { from: string; to: string; benchmark: { code: string } | null },
  /** Measure one sleeve only; the whole book when omitted. */
  scope?: AssetScope,
): Promise<PerformanceInsights> {
  const base =
    subject.kind === 'client'
      ? `/clients/${subject.id}/portfolio-history`
      : `/families/${subject.id}/performance`;
  const http = apiClient.getClient();

  const [curve, matrix, attribution] = await Promise.all([
    http
      .get<EquityCurve>(`${base}/equity-curve`, {
        params: {
          from: day(window.from),
          to: day(window.to),
          ...(window.benchmark ? { benchmark: window.benchmark.code } : {}),
          ...scopeParams(scope),
        },
      })
      .then((r) => r.data)
      .catch(() => null),
    http
      .get<PerformanceMatrix>(`${base}/matrix`, {
        params: {
          asOf: day(window.to),
          ...(window.benchmark ? { benchmark: window.benchmark.code } : {}),
          ...scopeParams(scope),
        },
      })
      .then((r) => r.data)
      .catch(() => null),
    http
      .get<SecurityAttribution>(`${base}/attribution`, {
        params: { from: day(window.from), to: day(window.to), ...scopeParams(scope) },
      })
      .then((r) => r.data)
      .catch(() => null),
  ]);
  return { curve, matrix, attribution };
}

/* ── Reading the matrix ─────────────────────────────────────────────────── */

export interface MatrixCell {
  available: boolean;
  /** True on a horizon of a year or more: XIRR per annum. */
  annual: boolean;
  portfolio: number | null;
  benchmark: number | null;
  alpha: number | null;
  /** FYTD opened on inception rather than on the fiscal year's own start. */
  clamped: boolean;
}

/**
 * One column on its reporting basis, through the same `returnBasis()` the
 * headline uses: under 365 days the absolute period MWRR (portfolio, benchmark
 * interim, alpha), at 365 or more XIRR p.a. on both sides.
 */
export function matrixCell(c: MatrixColumn): MatrixCell {
  if (!c.available) {
    return { available: false, annual: false, portfolio: null, benchmark: null, alpha: null, clamped: false };
  }
  const b = returnBasis({ ...c, from: c.from ?? c.to });
  return {
    available: true,
    annual: b.annual,
    portfolio: b.portfolio,
    benchmark: b.benchmark,
    alpha: b.alpha,
    clamped: c.key === 'FYTD' && c.clampedToInception && c.daysClamped > 0,
  };
}

/** The matrix's standing footnote, as the spec words it. */
export const MATRIX_BASIS_NOTE =
  'Returns < 1 year are absolute period MWRR; returns ≥ 1 year are annualized XIRR.';

/** The marker on a FYTD column that opened at inception. Perpetua has no dagger. */
export const CLAMP_MARK = '*';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const longDate = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/** Every footnote the matrix needs: the basis line, then the clamp caveat when one applies. */
export function matrixNotes(m: PerformanceMatrix): string[] {
  const notes = [MATRIX_BASIS_NOTE];
  const clamped = m.columns.find((c) => matrixCell(c).clamped);
  if (clamped?.from) {
    notes.push(
      `${CLAMP_MARK} ${clamped.label} is measured from inception (${longDate(clamped.from)}), ` +
        `${clamped.daysClamped} days after the year opened.`,
    );
  }
  const unfunded = m.columns.some((c) => !c.available && c.reason?.startsWith('Not funded'));
  if (unfunded && m.fundedOn) {
    notes.push(`${EMPTY_CELL} The account was funded on ${longDate(m.fundedOn)}, after this period opened.`);
  }
  return notes;
}

/** Row label for the benchmark line: the index's own name. */
export function benchmarkRowLabel(m: PerformanceMatrix): string {
  return m.benchmark ? `${m.benchmark.name} Return` : 'Benchmark Return';
}

/** The empty-cell mark, for a horizon the mandate is too young for. */
export const EMPTY_CELL = '—';

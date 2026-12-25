import { apiClient } from './api';
import type { XirrGap } from './returnBasis';
import type { PeriodOption, PerformancePeriod } from './portfolio-history.api';
import { AssetScope, scopeParams } from './asset-class';

/**
 * Household-level performance — the same engine, the same windows and the same
 * money-weighted method as a single mandate, with a family as the subject.
 *
 * The family is measured AS ONE ACCOUNT: one combined cash-flow series, one
 * XIRR solved over it, one benchmark priced on those same flows. It is not an
 * average of the members' returns — see the service doc on the backend for why
 * a weighted mean of member XIRRs would not be a household return at all.
 */

/** One member account's contribution to the household figure. */
export interface FamilyMemberPerformance {
  clientId: string;
  clientName: string;
  openingValue: number;
  closingValue: number;
  netFlows: number;
  /**
   * The account's own period money-weighted return — the same figure its
   * individual sheet shows. An account funded mid-window is measured from its
   * first purchase. Null only when it had neither an opening value nor a
   * recorded inflow (a late entrant imputed at its closing value).
   */
  returnPct: number | null;
  /** The same rate per annum; null under 30 invested days. */
  annualizedReturnPct: number | null;
  /** Why `annualizedReturnPct` is null: under 30 days of history, or an incomplete ledger. */
  xirrNote?: string | null;
  xirrGap?: XirrGap | null;
  returnReason?: string;
  /** Value change over the window, net of that account's own flows. Sums to the household's. */
  gain: number;
  /** Set when the account joins after the window opens. */
  entryDate?: string;
  /** When this account's capital first arrived, if after the window opened. */
  sinceDate?: string;
  /** Share of the household's closing value. */
  weight: number;
}

export interface FamilyPeriodReturn {
  familyId: string;
  familyName: string;
  market: string;
  currency: string;

  period: PerformancePeriod;
  label: string;
  from: string;
  to: string;
  clampedToInception: boolean;
  nominalFrom?: string;
  daysClamped: number;
  openPeriod: boolean;
  periodDays: number;

  openingValue: number;
  closingValue: number;
  /** Net external money into the household, including any account that joined. */
  netFlows: number;

  /** THE headline: money-weighted (XIRR) return for the household. */
  returnPct: number | null;
  annualizedReturnPct: number | null;
  /** Why `annualizedReturnPct` is null: under 30 days of history, or an incomplete ledger. */
  xirrNote?: string | null;
  xirrGap?: XirrGap | null;
  /** The day the first of its accounts was funded. */
  fundedOn?: string | null;
  returnReason?: string;
  /** Reconciliation line only — counts deposits as return. */
  simpleReturnPct: number | null;

  benchmark: {
    code: string;
    name: string;
    xirr: number | null;
    interim: number | null;
    reason?: string;
  } | null;
  alpha: number | null;
  /** XIRR p.a. − benchmark XIRR p.a.; the headline alpha on windows of a year or more. */
  annualizedAlpha: number | null;
  /** The household's own index; differs from `benchmark.code` while comparing. */
  assignedBenchmarkCode: string | null;
  /**
   * The Asset View this window was measured on. Set by the sheet that loaded
   * it, so an export states which slice of the book its figures cover.
   */
  scope?: AssetScope;

  memberCount: number;
  members: FamilyMemberPerformance[];
  lateEntrants: Array<{ clientId: string; clientName: string; entryDate: string }>;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export const familyPerformanceApi = {
  /**
   * The household's selectable windows, generated from the FAMILY'S market
   * calendar — so an Indian household is offered fiscal quarters (Q2 FY27)
   * rather than calendar ones, exactly as its members are.
   */
  async periods(familyId: string): Promise<PeriodOption[]> {
    const res = await apiClient
      .getClient()
      .get<PeriodOption[]>(`/families/${familyId}/performance/periods`);
    return res.data;
  },

  /** `benchmark` compares against another index in the family's book; nothing is saved. */
  async periodReturn(
    familyId: string,
    period: PerformancePeriod,
    benchmark?: string,
    scope?: AssetScope,
  ): Promise<FamilyPeriodReturn> {
    const res = await apiClient
      .getClient()
      .get<FamilyPeriodReturn>(`/families/${familyId}/performance/return`, {
        params: { period, ...(benchmark ? { benchmark } : {}), ...scopeParams(scope) },
      });
    return res.data;
  },

  async customReturn(
    familyId: string,
    from: Date,
    to: Date,
    benchmark?: string,
    scope?: AssetScope,
  ): Promise<FamilyPeriodReturn> {
    const res = await apiClient
      .getClient()
      .get<FamilyPeriodReturn>(`/families/${familyId}/performance/return`, {
        params: { from: iso(from), to: iso(to), ...(benchmark ? { benchmark } : {}), ...scopeParams(scope) },
      });
    return res.data;
  },
};

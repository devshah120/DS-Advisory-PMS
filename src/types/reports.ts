/**
 * One billed component of a fee: the opening book, or one day's net capital
 * deployment. Together they explain the total.
 */
export interface FeeSegment {
  /** ISO date this component started billing from. */
  from: string;
  kind: 'opening' | 'flow';
  /** Capital billed. Negative for a net sell day, which reduces the fee. */
  amount: number;
  days: number;
  fee: number;
}

export interface ClientFeeRow {
  clientId: string;
  clientName: string;
  feeRatePercent: number;
  /**
   * The capital the fee was charged against: the opening book plus capital
   * deployed during the quarter. Not quarter-end NAV — market movement on
   * already-billed capital does not change the base.
   */
  portfolioValue: number;
  /**
   * Capital billed on the average day: each part of the book weighted by the
   * days it was charged for. The fee is this × annual rate ÷ 4 × days billed ÷
   * days in quarter (lib/feeFormula.ts). Null when no day was billed.
   */
  averageDailyAum?: number | null;
  /**
   * The book at quarter start. Null on rows frozen before proration shipped.
   *
   * Optional because an API deployed before segmented proration omits the
   * field entirely — see `segments`.
   */
  openingValue?: number | null;
  /**
   * Why the fee is the number it is. Empty on rows frozen before segmented
   * proration shipped — those carry only a total.
   *
   * OPTIONAL, and it must stay optional. An API that predates this feature
   * sends no such field, and a non-optional type told the compiler it was
   * always present — which is exactly how `segments.some(...)` shipped and
   * crashed the whole fee table against an older server. Read it through
   * `feeSegments()` rather than touching it directly.
   */
  segments?: FeeSegment[];
  /** Canonical quarter code, e.g. "Q3-CY26". */
  quarter: string;
  quarterLabel: string;
  quarterStart: string;
  quarterEnd: string;
  /**
   * Days the OPENING book was billed for. Capital deployed later carries its
   * own day-count in `segments` — this number does not describe it, so it
   * must never be shown as though it were the whole story.
   */
  daysBilled: number;
  daysInQuarter: number;
  /**
   * True for a quarter still in progress — the figures run to today and will
   * change. False means the row came from a frozen fee record: the amount
   * actually billed for that closed quarter.
   */
  isEstimate: boolean;
  feeAmount: number;
  /** 'snapshot' | 'reconstruction' | 'live' | 'unavailable'. */
  valuationSource: string;
  /** The client's own reporting currency — the unit this fee was billed in. */
  currency: string;
}

/**
 * A fee row's segments, safe to iterate.
 *
 * The ONLY way this field should be read. A fee row can arrive without it —
 * from an API deployed before segmented proration, or as a frozen row billed
 * on the old single-NAV basis — and an absent breakdown means "billed as one
 * amount", which an empty list expresses correctly at every call site.
 */
export function feeSegments(row: {
  segments?: FeeSegment[] | null;
}): FeeSegment[] {
  return row.segments ?? [];
}

/** How many separately prorated tranches a fee row carries. */
export function proratedTrancheCount(row: { segments?: FeeSegment[] | null }): number {
  return feeSegments(row).filter((s) => s.kind === 'flow').length;
}

/** One member account that could not be billed this quarter, and why. */
export interface UnbilledMember {
  clientId: string;
  clientName: string;
  reason: string;
}

/**
 * A household's fee invoice for one quarter.
 *
 * `lines` are the members' OWN fee rows, unchanged — the household total is
 * their sum, never a recomputation from a combined portfolio value. That is
 * what guarantees this invoice and each member's individual statement agree.
 */
export interface FamilyFeeInvoice {
  familyId: string;
  familyName: string;
  market: string;
  /** The single unit every figure is in — a family lives in one book. */
  currency: string;

  quarter: string;
  quarterLabel: string;
  quarterStart: string;
  quarterEnd: string;
  /** True while the quarter is open: the invoice is an estimate, not a bill. */
  isEstimate: boolean;

  lines: ClientFeeRow[];
  /** Members not billable this quarter, named rather than silently dropped. */
  unbilled: UnbilledMember[];

  totals: {
    memberCount: number;
    billedCount: number;
    portfolioValue: number;
    /** The members' own averages, summed. */
    averageDailyAum?: number;
    feeAmount: number;
    /**
     * Back-solved from what was billed, against the value-weighted proration.
     * Null when nothing was billable. Members can sit on different rates, so no
     * single member's rate describes the household.
     */
    effectiveAnnualRatePercent: number | null;
  };
}

/** One entry in the household selector on the fee page. */
export interface InvoiceableFamily {
  id: string;
  name: string;
  memberCount: number;
}

/** One entry in the quarter dropdown. */
export interface FeeQuarterOption {
  code: string;
  label: string;
  closed: boolean;
}

/**
 * Short-term or long-term, decided per lot by its own holding period — or
 * INTRADAY, a same-day squared-off trade (speculative income, not a capital gain).
 */
export type GainTerm = 'SHORT' | 'LONG' | 'INTRADAY';

/**
 * How an instrument is taxed: Indian listed equity (s.111A / s.112A), other
 * Indian-listed units (gold, silver, international ETFs: s.112), debt ETFs
 * (s.50AA, always short-term), or foreign shares (24 months, s.112).
 */
export type TaxCategory = 'EQUITY' | 'NON_EQUITY' | 'SPECIFIED_MF' | 'FOREIGN_EQUITY';

export type LotSource = 'BUY' | 'TRANSFER' | 'BONUS' | 'DEMERGER';

/**
 * One depletion of one tax lot by one sale — a single line of the capital-gains
 * statement, and the unit that ties to a broker contract note.
 *
 * A sale spanning several lots produces several of these, which is exactly what
 * a broker statement itemises and what an average-cost figure cannot express.
 */
export interface RealizedGainRow {
  ticker: string;
  quantity: number;
  /** ISO date. The lot's own acquisition date — this decides the term. */
  acquiredOn: string;
  soldOn: string;
  holdingDays: number;
  term: GainTerm;
  costPerShare: number;
  proceedsPerShare: number;
  costBasis: number;
  proceeds: number;
  gain: number;
  /** Zero-cost shares from a bonus issue. */
  fromBonus: boolean;
  lotSource: LotSource;
  taxCategory: TaxCategory;
  /** s.50AA: a debt-ETF unit taxed short-term whatever its age. */
  deemedShortTerm: boolean;
  /** True when India s.112A grandfathering raised the basis. */
  grandfathered: boolean;
  /** Cost before grandfathering — kept so the working is auditable. */
  originalCostPerShare: number;
  /** Acquired before 1-Feb-2018 and sold long-term: s.112A grandfathering applies. */
  grandfatherEligible: boolean;
  /** 31-Jan-2018 FMV per share of this lot (split-adjusted); null when not applied. */
  fmvPerShare: number | null;
  /** Grandfathering applies but no FMV is on file — costed at actual cost for now. */
  fmvRequired: boolean;
}

/**
 * Gains and losses are carried separately, not just netted.
 *
 * Set-off rules treat them differently — an Indian short-term loss may offset
 * either term, a long-term loss only long-term gains — so a statement that only
 * showed the net could not support the working a CA actually files.
 */
export interface GainBucket {
  gains: number;
  losses: number;
  net: number;
  proceeds: number;
  costBasis: number;
  transactions: number;
}

export interface CapitalGainsSummary {
  market: string;
  fiscalYear: number;
  /** Display label, e.g. "FY27" (India) or "CY26" (US). */
  label: string;
  periodStart: string;
  periodEnd: string;
  shortTerm: GainBucket;
  longTerm: GainBucket;
  /** Same-day squared-off trades: speculative income, outside both terms. */
  intraday: GainBucket;
  /** Short + long: delivery capital gains only. */
  capitalGains: GainBucket;
  /** Every realized row, intraday included. */
  total: GainBucket;
  rows: RealizedGainRow[];
}

export interface InstrumentInfo {
  isin: string | null;
  name: string;
  taxCategory: TaxCategory;
  /** False when the category is inferred, or a fund's SEBI category does not settle it. */
  classified: boolean;
}

/** One line of ITR Schedule 112A, in the portal's columns. */
export interface Schedule112ARow {
  ticker: string;
  isin: string | null;
  name: string;
  acquiredOn: string;
  soldOn: string;
  quantity: number;
  salePricePerShare: number;
  fullValueOfConsideration: number;
  costWithoutIndexation: number;
  costOfAcquisition: number;
  /** Null (blank) when acquired on or after 1-Feb-2018. */
  fmvPerShare: number | null;
  totalFmv: number | null;
  transferExpenditure: number;
  totalDeductions: number;
  balance: number;
  fmvRequired: boolean;
}

export interface Schedule112ATotals {
  quantity: number;
  fullValueOfConsideration: number;
  costWithoutIndexation: number;
  costOfAcquisition: number;
  totalFmv: number;
  transferExpenditure: number;
  totalDeductions: number;
  balance: number;
}

export type TaxHead = 'STCG_111A' | 'STCG_SLAB' | 'LTCG_112A' | 'LTCG_112';

export interface TaxHeadLine {
  head: TaxHead;
  section: string;
  label: string;
  rate: number | null;
  gains: number;
  setOff: number;
  exemption: number;
  taxable: number;
  tax: number | null;
}

/** Estimated tax for the year, before surcharge and cess; slab-rate income not priced. */
export interface IndianTaxEstimate {
  fiscalYear: number;
  lines: TaxHeadLine[];
  exemptionLimit: number;
  exemptionUsed: number;
  estimatedTax: number;
  slabIncome: number;
  speculative: { net: number; taxableAtSlab: number; lossCarriedForward: number };
  carryForward: { shortTermLoss: number; longTermLoss: number };
}

/** A security whose grandfathered lots need a 31-Jan-2018 FMV entered. */
export interface FmvRequest {
  ticker: string;
  name: string;
  isin: string | null;
  quantity: number;
}

/** A sale the ledger could not match to a purchase — no defensible cost basis. */
export interface UnmatchedSale {
  ticker: string;
  quantity: number;
  date: string;
  proceeds: number;
}

export interface OpenLot {
  ticker: string;
  quantity: number;
  unitCost: number;
  acquiredOn: string;
  fromBonus: boolean;
  source: LotSource;
  fmvScale: number;
}

export interface CapitalGainsReport {
  clientId: string;
  clientName: string;
  market: string;
  currency: string;
  /** Years with realized activity, newest first. Drives the year dropdown. */
  availableYears: number[];
  fiscalYear: number | null;
  summary: CapitalGainsSummary | null;
  allYears: CapitalGainsSummary[];
  unmatchedSales: UnmatchedSale[];
  /**
   * True when reported lots rest on bulk-import acquisition dates rather than
   * real ones, making the short/long-term split unreliable. The UI MUST warn on
   * this: the error runs against the client, overstating their tax.
   */
  hasSyntheticAcquisitionDates: boolean;
  openLots: OpenLot[];
  instruments: Record<string, InstrumentInfo>;
  /** India only. */
  schedule112A: { rows: Schedule112ARow[]; totals: Schedule112ATotals } | null;
  /** India only. */
  taxEstimate: IndianTaxEstimate | null;
  fmvRequired: FmvRequest[];
}

/* ── Schedule FA (Table A3) ─────────────────────────────────────────────── */

export type ScheduleFaWorkingKind = 'INITIAL' | 'PEAK' | 'CLOSING' | 'DIVIDEND' | 'PROCEEDS';

export interface ScheduleFaWorking {
  ticker: string;
  kind: ScheduleFaWorkingKind;
  date: string;
  quantity: number | null;
  price: number | null;
  usd: number;
  rate: number | null;
  rateDate: string | null;
  inr: number | null;
}

export interface ScheduleFaRow {
  ticker: string;
  countryName: string;
  countryCode: string;
  entityName: string;
  acquiredOn: string | null;
  initialValueUsd: number;
  initialValueInr: number;
  peakValueUsd: number | null;
  peakValueInr: number | null;
  peakDate: string | null;
  closingQuantity: number;
  closingValueUsd: number;
  closingValueInr: number;
  dividendsUsd: number;
  dividendsInr: number;
  proceedsUsd: number;
  proceedsInr: number;
  flags: {
    missingFx: boolean;
    missingPrices: boolean;
    staleFx: boolean;
    syntheticAcquisition: boolean;
  };
}

export interface ScheduleFaReport {
  clientId: string;
  clientName: string;
  calendarYear: number;
  /** YYYY-MM-DD */
  periodStart: string;
  periodEnd: string;
  /** The year has not ended; closing figures are as of periodEnd. */
  provisional: boolean;
  availableYears: number[];
  hasSyntheticAcquisitionDates: boolean;
  rows: ScheduleFaRow[];
  totals: {
    initialValueInr: number;
    closingValueInr: number;
    dividendsInr: number;
    proceedsInr: number;
  };
  workings: ScheduleFaWorking[];
  fx: { latestDate: string | null; sourceUrl: string };
}

export interface FxTableStatus {
  pair: string;
  count: number;
  firstDate: string | null;
  latestDate: string | null;
  manualCount: number;
  sourceUrl: string;
}

export interface FxSyncResult {
  added: number;
  updated: number;
  skippedManual: number;
  latestDate: string | null;
}

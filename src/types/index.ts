import type { Market } from '@/lib/market-scope';

export type { Market };

// Auth Types
//
// `super_admin` is the only role that may manage other users. `admin` is the
// legacy spelling of a full-access staff account, kept so existing rows still
// render; nothing new is created with it.
export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'portfolio_manager'
  | 'research_analyst'
  | 'viewer';

/** Display names, used wherever a role is shown to a person. */
export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  portfolio_manager: 'Advisor / Principal',
  research_analyst: 'RM / Analyst',
  viewer: 'Client (Read-Only)',
};

/**
 * What a role may do. Mirrors common/auth/permissions.ts on the API, which is
 * the boundary; the UI only hides what would be refused. /users/me returns the
 * login's list, and this table is the fallback for an older API that does not.
 */
export type Permission =
  | 'users.manage'
  | 'billing.manage'
  | 'clients.delete'
  | 'clients.assign'
  | 'approvals'
  | 'exports.full'
  | 'audit.read'
  | 'book.write';

const ADVISOR_PERMISSIONS: Permission[] = [
  'clients.delete',
  'clients.assign',
  'approvals',
  'exports.full',
  'audit.read',
  'book.write',
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: ['users.manage', 'billing.manage', ...ADVISOR_PERMISSIONS],
  admin: ADVISOR_PERMISSIONS,
  portfolio_manager: ADVISOR_PERMISSIONS,
  research_analyst: ['book.write'],
  viewer: [],
};

/**
 * Roles the Users screen may assign. Mirrors ASSIGNABLE_ROLES on the API —
 * `super_admin` is provisioned by script only, so it is absent here too.
 */
export const ASSIGNABLE_ROLES: UserRole[] = [
  'portfolio_manager',
  'research_analyst',
  'viewer',
];

/** Only a Super Admin can reach the Users screen or its endpoints. */
export const isSuperAdmin = (role: UserRole | undefined | null) =>
  role === 'super_admin';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Client Types
export type RiskProfile = 'conservative' | 'moderate' | 'aggressive';
export type ClientStatus = 'active' | 'inactive' | 'closed';

/**
 * How the client's XIRR is computed.
 *
 * transactional — every buy is money in and every sell is money out; the return
 *                 is measured on capital deployed into positions.
 * cash_flow     — only the inflows and outflows the client actually gave us;
 *                 trades are internal and do not count as flows.
 */
export type AccountingMethod = 'transactional' | 'cash_flow';

export interface Client {
  id: string;
  name: string;
  broker: string;
  accountNumber: string;
  /** Optional contact email for the mandate. */
  email?: string;
  benchmark: string;
  riskProfile: RiskProfile;
  accountingMethod: AccountingMethod;
  /** Which book this mandate belongs to. Existing clients read back as 'US'. */
  market: Market;
  currency: string;
  status: ClientStatus;
  cashBalance: number;
  portfolioValue: number;
  xirr: number;
  /** Annual management fee, as a percent (e.g. 2 for 2%). Billed quarterly at feeRatePercent / 4. */
  feeRatePercent: number;
  /** The mandate's actual start date — used to prorate the first billing quarter. */
  inceptionDate: Date;
  /** The household this mandate belongs to, if any. Null for a standalone account. */
  familyId?: string | null;
  /** Joined by the API so the list can label a mandate without a second fetch. */
  family?: { id: string; name: string } | null;
  /**
   * The manager whose book this mandate sits in — the firm's privacy boundary.
   *
   * A Portfolio Manager only ever receives their own clients, so this is always
   * their own id for them; it is meaningful mainly to a Super Admin, who sees
   * every book and can reassign a mandate between managers. Null means the
   * mandate is UNASSIGNED and visible to Super Admins only.
   */
  ownerId?: string | null;
  /** RM / Analyst logins (on the owner's team) who work this mandate. */
  assignedUserIds?: string[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A staff member who can hold a book — an option in the "Assigned Manager"
 * selector. Served by GET /users/assignable (Super Admin only).
 */
export interface AssignableManager {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  organization?: string | null;
}

// Family (household) Types

/**
 * Several client mandates managed as one book — a couple, their children, an
 * HUF. Individual mandates stay first-class; this groups them for reporting.
 */
export interface Family {
  id: string;
  name: string;
  /** The household's HOME book. Single-book views count its members in this book only. */
  market: Market;
  /** ISO 4217 for `market`, so the aggregate renders without re-deriving it. */
  currency: string;
  notes?: string | null;
  /** Members in the household's home book, the ones every single-book view counts. */
  memberCount: number;
  members: Array<{ id: string; name: string }>;
  /**
   * Members from the OTHER book. A household may span both books (an NRI's
   * US and Indian accounts); these count only in the Global Consolidated view.
   */
  otherBookMembers?: Array<{ id: string; name: string; market: Market }>;
  /** Every member, both books. */
  totalMemberCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

/** One symbol after merging every account in the household. */
export interface FamilyPosition {
  ticker: string;
  displayTicker: string;
  company: string;
  sector: string;
  industry: string;
  quantity: number;
  /** Cost-weighted across accounts — Σ(qty × avgCost) ÷ Σ(qty). */
  averageCost: number;
  costBasis: number;
  currentPrice: number;
  marketValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  /** Share of the household's invested value (cash excluded), 0–100. */
  weight: number;
  /**
   * Share of the household's portfolio value INCLUDING cash, 0–100 — the
   * weight a client statement prints beside its cash line.
   */
  portfolioWeight: number;
  realizedPnL: number;
  /** How many of the family's accounts hold it. */
  accounts: number;
  /** No live quote on this read; valued at the last stored price. */
  priceFetchFailed?: boolean;
  holders: Array<{
    clientId: string;
    clientName: string;
    quantity: number;
    averageCost: number;
    marketValue: number;
    unrealizedPnL: number;
  }>;
}

/**
 * A holdings statement as it stood at the close of a past date, for one client
 * or a whole household — the server replays the ledger (corporate actions
 * included) and prices every position at that day's close.
 */
export interface HoldingsAsOfPosition {
  ticker: string;
  displayTicker: string;
  company: string;
  sector: string;
  industry: string;
  quantity: number;
  averageCost: number;
  costBasis: number;
  closingPrice: number;
  /** The session `closingPrice` is the close of; null when there is no price history. */
  priceDate: string | null;
  /** `unlisted`: a demerged company before its listing day, carried at apportioned cost. */
  priceStatus: 'live' | 'close' | 'stale' | 'missing' | 'unlisted';
  marketValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  /** Share of the portfolio value INCLUDING cash, 0–100. */
  weight: number;
  accounts: number;
}

export interface HoldingsAsOf {
  /** YYYY-MM-DD. */
  asOfDate: string;
  currency: string;
  positions: HoldingsAsOfPosition[];
  totals: {
    costBasis: number;
    marketValue: number;
    unrealizedPnL: number;
    unrealizedPnLPercent: number;
    cash: number;
    cashShortfall: number;
    portfolioValue: number;
  };
  /** Positions not valued at a verified close for the date — each must be disclosed. */
  priceExceptions: Array<{
    ticker: string;
    displayTicker: string;
    priceDate: string | null;
    priceStatus: 'stale' | 'missing' | 'unlisted';
  }>;
}

export interface FamilySectorAllocation {
  sector: string;
  marketValue: number;
  weight: number;
  positions: number;
  unrealizedPnL: number;
}

export interface FamilyAggregate {
  id: string;
  name: string;
  market: Market;
  currency: string;
  members: Array<{
    id: string;
    name: string;
    marketValue: number;
    cashBalance: number;
    portfolioValue: number;
  }>;
  positions: FamilyPosition[];
  sectorAllocation: FamilySectorAllocation[];
  totals: {
    /** Distinct symbols after merging. */
    positionCount: number;
    /** Account-level lots that fed the roll-up, before merging. */
    lotCount: number;
    costBasis: number;
    marketValue: number;
    unrealizedPnL: number;
    unrealizedPnLPercent: number;
    realizedPnL: number;
    cashBalance: number;
    portfolioValue: number;
  };
}

// Holdings Types
export interface Holding {
  id: string;
  clientId: string;
  ticker: string;
  company: string;
  sector: string;
  industry: string;
  country: string;
  theme: string;
  exchange: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  marketValue: number;
  allocationPercent: number;
  unrealizedPnL: number;
  realizedPnL: number;
  dividend: number;
  weight: number;
  targetWeight: number;
  difference: number;
  holdingDays: number;
  investmentThesis?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  /**
   * Set by the holdings read (API HoldingsService.withLivePrices). Optional
   * because older builds and other endpoints omit them.
   */
  /** No provider priced it on this read; the row shows its last stored price. */
  priceFetchFailed?: boolean;
  /** LIVE_MARKET, or a price fixed in the Edit Security dialog. */
  pricingMode?: PricingMode;
  /** The Cap/Type line the security master pins ('Bond ETF', 'Delisted'…). */
  instrumentType?: string | null;
  assetCategory?: string | null;
  isManualOverride?: boolean;
}

export type PricingMode = 'LIVE_MARKET' | 'MANUAL_PRICE' | 'PAR_FIXED';

// Transaction Types
export type TransactionType = 'buy' | 'sell' | 'dividend' | 'split' | 'bonus' | 'transfer' | 'cash_deposit' | 'cash_withdrawal' | 'fees';

export interface Transaction {
  id: string;
  clientId: string;
  ticker?: string;
  type: TransactionType;
  quantity?: number;
  price?: number;
  amount: number;
  date: Date;
  description?: string;
  reference?: string;
  /** Set on rows a corporate action wrote. A demerger's rows are not editable here. */
  corporateActionId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A correction to an existing ledger row.
 *
 * `clientId` is absent on purpose: moving a transaction to another client moves
 * a flow out of one XIRR and into another in a single save, with neither figure
 * visible on the form. That is a delete plus a re-entry, not an edit.
 *
 * Every field is optional — the form sends only what changed. `null` on a
 * nullable field clears it; omitting the key leaves it untouched.
 */
export interface UpdateTransactionInput {
  ticker?: string | null;
  type?: TransactionType;
  quantity?: number | null;
  price?: number | null;
  amount?: number;
  date?: string;
  description?: string | null;
  reference?: string | null;
}

/**
 * An external cash flow recorded for a cash-flow-basis client. It is persisted as
 * an ordinary Transaction (cash_deposit / cash_withdrawal) — the direction here is
 * just the shape of the form, so the operator cannot accidentally file a trade.
 */
export interface CreateCashFlowInput {
  clientId: string;
  direction: 'in' | 'out';
  amount: number;
  date: string;
  description?: string;
  reference?: string;
}

/**
 * A dividend received on a holding. Always positive cash arriving, always tied to
 * a ticker — which is why it has its own form rather than sharing the generic
 * transaction one.
 */
export interface CreateDividendInput {
  clientId: string;
  ticker: string;
  amount: number;
  quantity?: number;
  date: string;
  description?: string;
  reference?: string;
}

// Research Types
export interface Research {
  id: string;
  ticker: string;
  investmentThesis?: string;
  whyBought?: string;
  catalysts?: string;
  risks?: string;
  valuation?: string;
  targetAllocation?: number;
  targetPrice?: number;
  reviewDate?: Date;
  reviewNotes?: string;
  attachments?: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Watchlist Types
export type WatchlistSlot = '1' | '2' | '3' | '4' | '5';

export interface Watchlist {
  id: string;
  slot: WatchlistSlot;
  ticker: string;
  company: string;
  sector: string;
  industry: string;
  /** Which book the name is tracked on. Entries predating this read back 'US'. */
  market: Market;
  createdAt: Date;
  updatedAt: Date;
}

export interface WatchlistFolder {
  slot: WatchlistSlot;
  name: string;
  /** Slot names are per book, so India's "Slot 1" can differ from the US's. */
  market?: Market;
}

export interface BulkAddResult {
  added: Array<{ ticker: string; id: string }>;
  skipped: Array<{ ticker: string; reason: string }>;
}

export interface PeriodReturn {
  baseDate: string | null;
  baseClose: number | null;
  lastDate: string | null;
  lastClose: number | null;
  returnPct: number | null;
}

export interface WatchlistReturns {
  currentPrice: number | null;
  mtd: PeriodReturn;
  qtd: PeriodReturn;
  ytd: PeriodReturn;
}

export interface BenchmarkReturns extends WatchlistReturns {
  code: string;
  label: string;
  symbol: string;
}

/**
 * The watchlist generated from one client's book (GET /watchlist/client/:id),
 * or from a household's (GET /watchlist/family/:id), where each symbol is
 * merged across the members and measured as one holding.
 *
 * Unlike the manual watchlist's calendar price returns, each figure here is the
 * money-weighted return of the CLIENT'S holding over the client's own windows:
 * fiscal on the Indian book, clamped to the 30-June-2026 inception. Percent.
 */
export type ClientWatchlistWindow = 'mtd' | 'qtd' | 'ytd' | 'inception';

export interface PositionWindowReturn {
  returnPct: number | null;
  openingValue: number;
  closingValue: number;
  netFlows: number;
  /** Money made or lost over the window, net of capital moved in or out. */
  gain: number | null;
  /** Share of the book's return over the window, in percent of its capital. */
  contributionPct: number | null;
  /** Later than the window's `from` when the position was opened inside it. */
  measuredFrom: string;
  reason?: string;
}

export interface ClientWatchlistWindowMeta {
  label: string;
  from: string;
  to: string;
  clampedToInception: boolean;
  nominalFrom: string | null;
  /** Null when the book could not be valued at the window's open. */
  attribution: ClientWatchlistAttribution | null;
}

/**
 * The book's return over a window and the part of it the listed positions do
 * not explain (names sold inside the window, fees), both in percent. The rows'
 * contributions plus `otherPct` add up to `totalPct`.
 */
export interface ClientWatchlistAttribution {
  capitalBase: number;
  totalPct: number;
  otherPct: number;
}

export interface ClientWatchlistRow {
  symbol: string;
  company: string | null;
  sector: string;
  industry: string;
  quantity: number;
  price: number;
  priceDate: string | null;
  priceStatus: string | null;
  marketValue: number;
  /** The accounts holding this symbol, largest first; several only for a family. */
  holders: ClientWatchlistHolder[];
  mtd: PositionWindowReturn;
  qtd: PositionWindowReturn;
  ytd: PositionWindowReturn;
  inception: PositionWindowReturn;
}

export interface ClientWatchlistHolder {
  clientId: string;
  clientName: string;
  quantity: number;
  marketValue: number;
}

export interface ClientWatchlistBenchmark {
  code: string;
  label: string;
  symbol: string;
  mtd: number | null;
  qtd: number | null;
  ytd: number | null;
  inception: number | null;
}

export interface ClientPortfolioWatchlist {
  kind: 'client' | 'family';
  id: string;
  name: string;
  /** The household's accounts; empty for a client. */
  members: Array<{ id: string; name: string }>;
  market: Market;
  currency: string;
  asOf: string;
  windows: Record<ClientWatchlistWindow, ClientWatchlistWindowMeta>;
  rows: ClientWatchlistRow[];
  benchmarks: ClientWatchlistBenchmark[];
}

/**
 * The Event Center's event kinds.
 *
 * EARNINGS/DIVIDEND/SPLIT come from the Yahoo calendar; the rest come from the
 * Corporate Action Engine (PART 29's filter list). SPLIT and DIVIDEND are
 * shared between the two sources deliberately — a split is a split whichever
 * subsystem noticed it, and giving the engine its own parallel kinds would
 * split one filter into two for no reason the advisor would recognise.
 */
export type PortfolioEventType =
  | 'EARNINGS'
  | 'DIVIDEND'
  | 'SPLIT'
  | 'BONUS'
  | 'RIGHTS'
  | 'MERGER'
  | 'TICKER_CHANGE'
  | 'DEMERGER'
  | 'OTHER_CORPORATE_ACTION';

export interface PortfolioEvent {
  ticker: string;
  company: string;
  clientCount: number;
  type: PortfolioEventType;
  /** PART 54's badge letters: E, D, S, B, R, M, T, C. */
  code: string;
  /** Set only on rows from the Corporate Action Engine; Yahoo calendar rows have none. */
  corporateActionId?: string;
  corporateActionStatus?: string;
  /** Ratio or per-share amount, already formatted ('2:1', '$1.00/share'). */
  detail?: string | null;
  source?: string;
  label: string;
  date: string;
  /**
   * 'Upcoming' and 'Confirmed' are the Yahoo calendar's words (date estimated
   * or announced). 'Processed' and 'Not processed' appear only on corporate
   * actions: 'Not processed' means the date has passed and the engine has not
   * yet applied the action to holdings.
   */
  status: 'Upcoming' | 'Confirmed' | 'Processed' | 'Not processed';
  /**
   * Per-share cash declared for this specific event. Set only on corporate-action
   * rows. It is one payment, unlike `dividendRate`, which is an annual rate.
   */
  declaredAmount: number | null;
  /** The book this ticker trades in — the calendar never mixes the two. */
  market: Market;
  /** Tracked but not yet owned: on the watchlist with no client holding it. */
  watchlistOnly: boolean;
  /**
   * Per-share ANNUAL dividend rate — what the upstream reports, not the amount
   * declared for this specific ex-date. Null for earnings and splits.
   */
  dividendRate: number | null;
  /** Payments per year, when inferable. Gates the per-payment estimate. */
  payoutsPerYear: number | null;
  /** Per-client breakdown behind clientCount, largest holder first. */
  holders: EventHolder[];
  totalQuantity: number;
  totalAnnualAmount: number | null;
  totalEstimatedAmount: number | null;
}

/** Press coverage vs. a regulator-filed exchange disclosure. */
export type NewsKind = 'NEWS' | 'FILING';

/**
 * Materiality tag derived from the headline. Null is the common case and means
 * general coverage — the tags mark the stories that move a position.
 */
export type NewsTag =
  | 'RESULTS'
  | 'BUYBACK'
  | 'M&A'
  | 'DIVIDEND'
  | 'MANAGEMENT'
  | 'RATING'
  | 'ORDER';

/** One story in the News Center feed. */
export interface NewsFeedItem {
  id: string;
  /** Normalized symbol as stored, e.g. 'RELIANCE.NS'. */
  ticker: string;
  /** Display form with the exchange suffix stripped, e.g. 'RELIANCE'. */
  symbol: string;
  company: string;
  market: Market;
  title: string;
  /** Outlet name, or 'BSE' for an exchange filing. */
  publisher: string;
  url: string;
  summary: string | null;
  /** ISO timestamp the story was published upstream. */
  publishedAt: string;
  kind: NewsKind;
  /** Filing category from the exchange. Null for press articles. */
  category: string | null;
  tag: NewsTag | null;
  source: string;
  /** Tracked but not owned — on the watchlist with no client holding it. */
  watchlistOnly: boolean;
  clientCount: number;
}

/** One client's exposure to an event — a row in the Held By hover. */
export interface EventHolder {
  clientId: string;
  clientName: string;
  quantity: number;
  /** `quantity x dividendRate`, this client's annual income from the name. */
  annualAmount: number | null;
  /** The single payment this event represents. Null without a known frequency. */
  estimatedAmount: number | null;
}

// Fundamentals Engine Types
export type FundamentalPillar = 'growth' | 'profitability' | 'financialStrength' | 'valuation' | 'momentum';

export interface MetricScore {
  pillar: FundamentalPillar;
  metric: string;
  value: number | null;
  matchedRange: { min: number; max: number } | null;
  score: number | null;
  weight: number;
  contribution: number;
}

export interface IndustryMetricComparison {
  metric: string;
  company: number | null;
  industryAverage: number | null;
  premiumDiscountPercent: number | null;
}

export interface IndustryComparisonResult {
  industry: string;
  peerCount: number;
  metrics: IndustryMetricComparison[];
}

export interface FundamentalExplanation {
  strengths: string[];
  weaknesses: string[];
}

export interface FundamentalSnapshotData {
  symbol: string;
  company: string;
  sector: string;
  industry: string;
  marketCap: number | null;
  peRatio: number | null;
  forwardPe: number | null;
  pegRatio: number | null;
  evToEbitda: number | null;
  priceToSales: number | null;
  priceToBook: number | null;
  enterpriseValue: number | null;
  revenueQoqPercent: number | null;
  revenueYoyPercent: number | null;
  netProfitQoqPercent: number | null;
  netProfitYoyPercent: number | null;
  revenueCagr3y: number | null;
  netProfitCagr3y: number | null;
  roe: number | null;
  roic: number | null;
  grossMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  debtToEquity: number | null;
  currentRatio: number | null;
  interestCoverage: number | null;
  freeCashFlow: number | null;
  lastFourEarningsBeatPercent: number | null;
  nextEarningsDate: string | null;
  dividendYield: number | null;
  dividendPerShare: number | null;
  exDividendDate: string | null;
  paymentDate: string | null;
  refreshedAt: string;
}

export interface FundamentalView {
  symbol: string;
  company: string;
  sector: string;
  industry: string;
  marketCap: number | null;
  strategy: string;
  overallScore: number;
  growthScore: number;
  profitabilityScore: number;
  financialStrengthScore: number;
  valuationScore: number;
  momentumScore: number;
  breakdown: MetricScore[];
  explanation: FundamentalExplanation;
  industryComparison: IndustryComparisonResult | null;
  snapshot: FundamentalSnapshotData;
  computedAt: string;
}

// Dashboard Types
export interface HoldingMover {
  ticker: string;
  /** Suffix-stripped ticker for display — 'RELIANCE.NS' renders as 'RELIANCE'. */
  displayTicker: string;
  company: string;
  clientId: string;
  marketValue: number;
  currentPrice: number;
  changePercent: number;
  /** Global view only: the security's book, and the currency currentPrice is in. */
  market?: Market;
  currency?: string;
}

export interface DashboardOverview {
  /**
   * The book these figures describe, echoed back by the server. Read this rather
   * than the local selector when labelling the payload — the selector can be a
   * render ahead of the response it is captioning.
   */
  market: Market;
  /** ISO 4217 for `market` — 'USD' or 'INR'. Drives every currency format here. */
  currency: string;
  totalAUM: number;
  /** House-wide idle cash across every client — deployable buying power, not deployed capital. */
  totalCash: number;
  numClients: number;
  numHoldings: number;
  topGainers: HoldingMover[];
  topLosers: HoldingMover[];
  /** House-wide sector mix across every client's holdings combined, ETFs look-through applied. */
  sectorAllocation: AllocationSlice[];
  /** House-wide holdings grouped by ticker across every client, ranked by combined market value. */
  topHoldings: TopHolding[];
  /** Each client's day change, weighted by their own holdings' market value. */
  clientMovers: ClientMover[];
}

export interface ClientMover {
  clientId: string;
  clientName: string;
  marketValue: number;
  changePercent: number;
  /** Global view only: the account's book. marketValue is then in the base currency. */
  market?: Market;
  currency?: string;
}

export interface TopHolding {
  ticker: string;
  displayTicker: string;
  company: string;
  marketValue: number;
  weight: number;
  numClients: number;
}

export interface AllocationSlice {
  key: string;
  value: number;
  weight: number;
}

export interface MarketQuote {
  code: string;
  label: string;
  symbol: string;
  currentPrice: number | null;
  dayChangePercent: number | null;
  ytdChangePercent: number | null;
  /**
   * This quote's own currency. Not the book's: the Indian strip shows Nifty and
   * Sensex in INR next to WTI and gold, which Yahoo quotes in USD for everyone.
   */
  currency: string;
}

// Pagination Types
export interface PaginationParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

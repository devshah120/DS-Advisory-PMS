'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Briefcase,
  TrendingUp,
  Layers,
  Wallet,
  Trash2,
  Pencil,
  Users,
  ChevronRight,
  Download,
  CalendarDays,
  History,
  ClipboardCheck,
  FileUp,
  RefreshCw,
  XCircle,
  Landmark,
  FilePenLine,
} from 'lucide-react';
import { EditSecurityModal, type EditableSecurity } from '@/components/holdings/EditSecurityModal';
import { useExportHygiene } from '@/components/holdings/ExportHygieneGate';
import { apiClient } from '@/lib/api';
import { clientsApi, type RosterClient } from '@/lib/clients.api';
import type { Market } from '@/lib/market-scope';
import { holdingsApi } from '@/lib/holdings.api';
import { transactionsApi } from '@/lib/transactions.api';
import { familiesApi } from '@/lib/families.api';
import { classificationApi } from '@/lib/classification.api';
import { SectorAssignCell } from '@/components/holdings/SectorAssignCell';
import { EditPositionModal } from '@/components/holdings/EditPositionModal';
import { MutualFundImportModal } from '@/components/holdings/MutualFundImportModal';
import { AssetSummaryStrip } from '@/components/holdings/AssetSummaryStrip';
import { StockTearSheetDrawer, type TearSheetSubject } from '@/components/tradingview/StockTearSheetDrawer';
import {
  AllocationBasisToggle,
  GroupedHoldingsTable,
  HoldingsLayout,
  HoldingsLayoutToggle,
  SleevePill,
  useAllocationBasis,
  type GroupedHoldingRow,
} from '@/components/holdings/GroupedHoldingsTable';
import { AssetClassSummary } from '@/components/holdings/AssetClassSummary';
import { ConsolidatedHoldings } from '@/components/holdings/ConsolidatedHoldings';
import {
  assetClassOf,
  classValues,
  formatWeight,
  shareOf,
  totalOf,
  weightsByBasis,
  type AssetClass,
  type ClassValues,
} from '@/lib/allocation';
import { AssetScopeSelect, useAssetScope } from '@/components/layout/AssetScopeContext';
import { ASSET_SCOPE_LABEL, holdingCode, holdingName, inAssetScope, sleeveTotals } from '@/lib/asset-class';
import {
  downloadClientHoldingsWorkbook,
  downloadFamilyHoldingsWorkbook,
  formatStatementDate,
  type HoldingsExportRow,
} from '@/lib/holdingsExport';
import {
  formatCurrency,
  formatCompactCurrency,
  formatSignedCurrency,
  formatPct,
  formatSignedPct,
  cn,
} from '@/lib/utils';
import {
  Holding,
  Client,
  Family,
  FamilyAggregate,
  FamilyPosition,
  HoldingsAsOf,
  Transaction,
  type PricingMode,
} from '@/types';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { useSession } from '@/components/layout/SessionContext';
import {
  Card,
  Tabs,
  Badge,
  Button,
  Drawer,
  Modal,
  DataTable,
  exportToCsv,
  useToast,
  HoldingLabel,
  Skeleton,
  type Column,
} from '@/components/ui';

interface HoldingRow extends Holding {
  client?: Client;
}

interface SymbolRow {
  symbol: string;
  company: string;
  sector: string;
  totalQuantity: number;
  currentPrice: number;
  totalMarketValue: number;
  totalPnL: number;
  changePercent: number;
  accounts: number;
  /**
   * Allocation, 0–100, per the toolbar's basis: a share of the symbol's own
   * asset class (Within Sleeve) or of the whole portfolio, cash included.
   */
  allocPercent: number;
  assetClass: AssetClass;
  priceFetchFailed: boolean;
  pricingMode?: PricingMode;
}

interface ClientRow {
  clientId: string;
  clientName: string;
  holdings: number;
  marketValue: number;
  pnl: number;
  portfolioValue: number;
  /** Idle cash the client holds — buying power for deployment, not deployed capital. */
  cashBalance: number;
  /** Cash as a share of (holdings + cash). What's undeployed right now. */
  cashWeight: number;
}

interface SectorRow {
  sector: string;
  positions: number;
  marketValue: number;
  pnl: number;
  weight: number;
}

/**
 * A household in the "By Client" table.
 *
 * Families sit alongside individual mandates rather than replacing them: the
 * desk reasons about both, and an account is not "gone" because it belongs to
 * a family. Figures here are the merged household totals, so a stock held in
 * three of the family's accounts contributes its combined size once.
 */
interface FamilyRow {
  familyId: string;
  familyName: string;
  /** How many mandates the household holds. */
  accounts: number;
  /** Distinct symbols AFTER merging — the household's real name count. */
  positions: number;
  marketValue: number;
  pnl: number;
  cashBalance: number;
  portfolioValue: number;
}

/** One position inside a client's drill-down, mirroring the portfolio sheet layout. */
interface ClientPositionRow {
  id: string;
  srNo: number;
  symbol: string;
  name: string;
  /**
   * The mandate this position sits in. Carried on EVERY drill-down row — not
   * only the ones that display a client column — because the cost breakdown is
   * fetched per client+ticker, and the symbol drawer's rows each belong to a
   * different account. Without it those drawers could show a position the lot
   * view cannot open.
   */
  clientId: string;
  /** Names the book in the lot drawer's subtitle. */
  ownerName: string;
  sector: string;
  quantity: number;
  averageCostBasis: number;
  costBasisTotal: number;
  lastPrice: number;
  currentValue: number;
  pl: number;
  plPercent: number;
  allocPercent: number;
  /** No live quote on this read — carried into the pre-export check. */
  priceFetchFailed?: boolean;
  pricingMode?: PricingMode;
  /** From the holding's security master category; the export groups and weighs by it. */
  assetClass?: AssetClass;
}

/**
 * One position inside a sector's drill-down. Same shape as the client
 * drill-down plus the owning client, since a sector spans many accounts.
 */
interface SectorPositionRow extends ClientPositionRow {
  clientName: string;
}

/**
 * One client's holding of a single symbol, shown in the symbol drill-down.
 * %Alloc here is the weight of this lot inside that client's own portfolio,
 * not inside the symbol aggregate — so an advisor can see how large a bet
 * each account has placed on the name.
 */
interface SymbolHolderRow extends ClientPositionRow {
  clientName: string;
}

/**
 * One dated fill in a position's cost breakdown.
 *
 * A row of the ledger, costed — deliberately not a `Transaction`: the drawer
 * needs the derived figures (what this fill cost, what those shares are worth
 * now, what that gained), and computing them in the render would recompute
 * them on every sort and paint.
 */
interface LotRow {
  id: string;
  srNo: number;
  date: Date;
  side: 'BUY' | 'SELL';
  quantity: number;
  /** Per-share price the fill actually happened at. */
  price: number;
  /** price x quantity — the consideration this fill moved. */
  costBasisTotal: number;
  /** Marked to market for a buy; 0 for a sell, whose shares are gone. */
  currentValue: number;
  pl: number;
  plPercent: number;
}

/**
 * A client who does NOT hold the symbol in the open drawer — the deployment
 * shortlist. Deliberately not a `SymbolHolderRow` with zeros: there is no lot,
 * so quantity/cost/P&L are not "0", they are absent, and inventing zero columns
 * would make an un-owned name look like a closed position.
 */
interface SymbolNonHolderRow {
  id: string;
  srNo: number;
  clientName: string;
  /** Live book value (holdings only), summed from the same lots the table shows. */
  bookValue: number;
  /** Idle cash — the money actually available to buy this name with. */
  cashBalance: number;
}

/**
 * Drops fully-exited positions from a holdings payload.
 *
 * The API already filters these, so this is a second line of defence rather
 * than the fix: a sold-out lot keeps its row in the database (it carries the
 * realized P&L the sale booked), and the one thing it must never do is come
 * back as a $0.00 line on the holdings table or in an exported workbook.
 *
 * Fractional quantities mean a full exit rarely nets to exactly 0 — the
 * subtraction leaves float dust — so this compares against an epsilon, matching
 * the threshold the API uses for the same judgement.
 */
const CLOSED_POSITION_EPSILON = 1e-9;

/**
 * The labels that mean "nobody has classified this yet".
 *
 * More than one spelling reaches the UI: the API writes 'Unclassified', this
 * page's own rollups fall back to 'Uncategorized', and older provider rows can
 * carry 'Unknown'. They all denote the same absent decision, so the drill-down
 * must recognise every one of them or the classify control would fail to appear
 * on exactly the bucket it exists for. Mirrors `isUnclassified` on the server.
 */
const UNCLASSIFIED_SECTOR_KEYS = new Set([
  'unclassified',
  'uncategorized',
  'unknown',
  'n/a',
  '-',
]);

/** No usable name: blank, a placeholder, or the symbol echoed back ('949764B94'). */
function isMissingName(name: string | null | undefined, symbol: string): boolean {
  const n = (name ?? '').trim();
  return !n || /^(unclassified|unknown|n\/a|-)$/i.test(n) || n.toUpperCase() === symbol.trim().toUpperCase();
}

/**
 * A position that needs a person to look at it: no sector, no name, or no
 * live price on this read. Marked with the Needs Review badge, and the same
 * gaps are what the pre-export check lists.
 */
function needsReview(h: { ticker: string; company: string; sector: string; priceFetchFailed?: boolean }): boolean {
  return (
    UNCLASSIFIED_SECTOR_KEYS.has((h.sector || 'unclassified').toLowerCase()) ||
    !!h.priceFetchFailed ||
    isMissingName(h.company, h.ticker)
  );
}

function NeedsReviewBadge() {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full border border-amber-200 bg-amber-50 px-1.5 py-px text-[10px] font-medium text-amber-800"
      title="Missing name or sector, or no live price — edit the security to fix"
    >
      Needs Review
    </span>
  );
}

/** 'Manual' / 'Par' under a price the security master fixes, so it never reads as a quote. */
function priceNote(mode: PricingMode | undefined): string | null {
  if (mode === 'MANUAL_PRICE') return 'Manual';
  if (mode === 'PAR_FIXED') return 'Par';
  return null;
}

/**
 * The long-term threshold for listed equity, in days.
 *
 * Mirrors LONG_TERM_DAYS in the API's calculators/tax-lots.ts, where the same
 * 365 governs the capital-gains statements. Both books happen to use 12 months
 * (India s.2(42A), US §1222), and the test is STRICTLY greater — exactly one
 * year is still short-term. This screen only labels a lot; the statement that
 * carries a tax number is computed server-side, and the two must not disagree
 * about which side of the line a holding sits on.
 */
const LONG_TERM_DAYS = 365;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calendar days a lot has been held, floored.
 *
 * UTC-based subtraction, matching holdingDaysBetween on the server: local-time
 * arithmetic shifts a boundary case by a day across a DST transition, and at
 * exactly 365 days that flips the term.
 */
function holdingDays(acquiredOn: Date): number {
  return Math.max(0, Math.floor((Date.now() - acquiredOn.getTime()) / MS_PER_DAY));
}

/**
 * Share counts, kept exact enough for fractional lots.
 *
 * Fractional shares are ordinary here (a 0.89-share lot from a reinvestment),
 * so a whole-number format would render two visibly different fills as the same
 * quantity. Trailing zeros are dropped so round lots stay clean.
 */
function formatQuantity(qty: number): string {
  return qty.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

function openPositions<T extends { quantity: number }>(rows: T[]): T[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter((h) => Math.abs(Number(h.quantity) || 0) > CLOSED_POSITION_EPSILON);
}

/**
 * Today as YYYY-MM-DD in the user's own zone — the latest date an as-of picker
 * offers. `toISOString()` is UTC, which until 05:30 IST is still yesterday and
 * would refuse today's date to the desk that most needs it.
 */
function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * A server as-of statement as workbook rows, in the server's order (largest
 * first). Every figure is taken as given — quantities, the day's closes and the
 * cash-inclusive weight are all the server's — so nothing on this page can mix
 * today's totals into a historical statement.
 */
function asOfExportRows(statement: HoldingsAsOf, withAccounts: boolean): HoldingsExportRow[] {
  return statement.positions.map((p, i) => ({
    srNo: i + 1,
    symbol: p.displayTicker,
    ticker: p.ticker,
    name: p.company,
    sector: p.sector || 'Uncategorized',
    quantity: p.quantity,
    averageCostBasis: p.averageCost,
    costBasisTotal: p.costBasis,
    lastPrice: p.closingPrice,
    currentValue: p.marketValue,
    pl: p.unrealizedPnL,
    plPercent: p.unrealizedPnLPercent,
    allocPercent: p.weight,
    ...(withAccounts ? { accounts: p.accounts } : {}),
  }));
}

/**
 * One client's positions as drill-down rows, largest first, in the firm's
 * portfolio-sheet shape. Shared by the desk's client drawer and the client
 * portal's own export so both deliver the same workbook from the same figures.
 *
 * Weights are a share of the whole portfolio, so idle cash sits in the
 * denominator alongside the positions. A client holding cash is genuinely less
 * exposed to each name than the position values alone would suggest, and the
 * stock weights have to add up to less than 100% to say so.
 */
function clientPositionRowsFor(
  owned: HoldingRow[],
  ownerName: string,
  cashBalance: number
): ClientPositionRow[] {
  const total = owned.reduce((s, h) => s + h.quantity * h.currentPrice, 0) + cashBalance;
  return owned
    .slice()
    .sort((a, b) => b.quantity * b.currentPrice - a.quantity * a.currentPrice)
    .map((h, i) => {
      // Derived from the position itself rather than read off the stored
      // columns, so a row written before P&L was computed still reads true.
      const costBasisTotal = h.averageCost * h.quantity;
      const currentValue = h.quantity * h.currentPrice;
      const pl = currentValue - costBasisTotal;
      return {
        id: h.id,
        srNo: i + 1,
        symbol: h.ticker,
        name: h.company,
        clientId: h.clientId,
        ownerName,
        // Same fallback as the sector rollup, so an unlabelled holding lands
        // in one bucket everywhere instead of a blank slice of its own.
        sector: h.sector || 'Uncategorized',
        quantity: h.quantity,
        averageCostBasis: h.averageCost,
        costBasisTotal,
        lastPrice: h.currentPrice,
        currentValue,
        pl,
        plPercent: costBasisTotal ? (pl / costBasisTotal) * 100 : 0,
        allocPercent: total ? (currentValue / total) * 100 : 0,
        priceFetchFailed: h.priceFetchFailed,
        pricingMode: h.pricingMode,
        assetClass: assetClassOf({
          symbol: h.ticker,
          name: h.company,
          sector: h.sector,
          assetCategory: h.assetCategory,
          instrumentType: h.instrumentType,
        }),
      };
    });
}

/** A book's value per asset class, cash in CASH: what a selection export's sleeves divide by. */
function bookClassValues(rows: ClientPositionRow[], cash: number): ClassValues {
  return classValues(rows, (r) => ({ assetClass: r.assetClass ?? assetClassOf({ symbol: r.symbol, name: r.name, sector: r.sector }), value: r.currentValue }), cash);
}

/**
 * One disclosure line for each position the server could not value at a
 * verified close for the date. These go to the client in the sheet itself: a
 * price that is not that day's close must not be presented as one.
 */
function priceExceptionNotes(statement: HoldingsAsOf): string[] {
  return statement.priceExceptions.map((e) =>
    e.priceStatus === 'unlisted'
      ? `${e.displayTicker}: allotted in a demerger and not yet listed on this date; valued at its apportioned cost.`
      : e.priceStatus === 'stale' && e.priceDate
        ? `${e.displayTicker}: no close available for this date; valued at its last available close (${formatStatementDate(e.priceDate)}).`
        : `${e.displayTicker}: no market price available for this date; valued at cost.`
  );
}

/**
 * Holdings: one book, or both books in a base currency when the header's
 * Global Consolidated view is on. Two components rather than a branch inside
 * one, so the book view's hooks and state are untouched by the Global view.
 */
export default function HoldingsPage() {
  const { isGlobal } = useMarket();
  return isGlobal ? <ConsolidatedHoldings /> : <BookHoldingsPage />;
}

function BookHoldingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  // The selected book. `currency` drives every money column on this page, so an
  // Indian portfolio renders in rupees with lakh/crore grouping throughout.
  const { market, meta, ready: marketReady } = useMarket();
  const currency = meta.currency;
  /** Every open position in the book, before the Asset View is applied. */
  const [allHoldings, setHoldings] = useState<HoldingRow[]>([]);
  /**
   * The Asset View (All / Equities / Mutual Funds). Every table, drawer and
   * total below reads `holdings`, the scoped list, so the whole page follows
   * the dropdown; only the asset summary strip reads `allHoldings`, because its
   * job is to show the split itself.
   */
  const { scope, setScope } = useAssetScope();
  const holdings = useMemo(
    () => (scope === 'ALL' ? allHoldings : allHoldings.filter((h) => inAssetScope(h.ticker, scope))),
    [allHoldings, scope],
  );
  /** Grouped (one section per asset class, with subtotals) or one flat list. */
  const [layout, setLayout] = useState<HoldingsLayout>('grouped');
  const grouped = scope === 'ALL' && layout === 'grouped';
  /** Allocation as a share of each position's own asset class (default) or of the whole portfolio. */
  const [basis, setBasis] = useAllocationBasis();
  const allocHeader = basis === 'sleeve' ? '% of Sleeve' : '% of Total';
  /**
   * Each held symbol's asset class, from the security master's category on
   * the holding row (or what its Cap/Type, sector and name imply). Read from
   * the WHOLE book so the family drawer, whose merged positions carry no
   * category of their own, classifies a symbol the same way.
   */
  const classOfTicker = useMemo(() => {
    const map = new Map<string, AssetClass>();
    for (const h of allHoldings) {
      if (map.has(h.ticker)) continue;
      map.set(
        h.ticker,
        assetClassOf({
          symbol: h.ticker,
          name: h.company,
          sector: h.sector,
          assetCategory: h.assetCategory,
          instrumentType: h.instrumentType,
        }),
      );
    }
    return map;
  }, [allHoldings]);
  const classOf = (ticker: string, name?: string, sector?: string): AssetClass =>
    classOfTicker.get(ticker) ?? assetClassOf({ symbol: ticker, name, sector });
  /**
   * The full client roster. /holdings alone cannot answer "who does NOT own
   * this" — a client with no position in a symbol contributes no row to it, and
   * a client with an empty book contributes no rows at all, so they would be
   * invisible precisely when they are the most obvious deployment target.
   */
  const [allClients, setAllClients] = useState<RosterClient[]>([]);
  /** The book whose roster, and so whose cash, has arrived. */
  const [rosterFor, setRosterFor] = useState<Market | null>(null);
  /** The book on screen now, so a slow answer for the one just left is dropped. */
  const marketNow = useRef(market);
  marketNow.current = market;
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'symbols' | 'clients' | 'sectors' | 'all'>('symbols');
  // Client-portal logins (role `viewer`) see only their own book, so a
  // per-client breakdown and the unaggregated all-positions list are both
  // meaningless — every row would be theirs anyway.
  const { role, can } = useSession();
  const isClientLogin = role === 'viewer';
  // Book-wide exports (every client's positions at once) are an Advisor's; an
  // RM exports one client or household from its drawer. A client login's
  // export is its own household's workbook, which is a report download.
  const canExportBook = can('exports.full');
  const [activeClient, setActiveClient] = useState<ClientRow | null>(null);
  const [activeSector, setActiveSector] = useState<SectorRow | null>(null);
  /** True while the "Re-classify Unmapped" request is running. */
  const [reclassifying, setReclassifying] = useState(false);
  const [activeSymbol, setActiveSymbol] = useState<SymbolRow | null>(null);

  // --- cost-basis breakdown (the lot drawer) ---
  /**
   * The position whose purchase history is open, or null.
   *
   * Typed as the drill-down row rather than a bare {clientId, ticker} so the
   * drawer can show the position's CURRENT state (quantity, average cost, last
   * price) beside the lots that produced it — the two together are what let a
   * reader check that the aggregate on the table is the sum of its parts.
   */
  const [activeLotPosition, setActiveLotPosition] = useState<ClientPositionRow | null>(null);
  /** The stock whose tear-sheet is open. Every position row opens it; our own drill-downs are buttons on it. */
  const [tearSheet, setTearSheet] = useState<TearSheetSubject | null>(null);
  const [lots, setLots] = useState<Transaction[]>([]);
  const [lotsLoading, setLotsLoading] = useState(false);
  /**
   * Set when the lot fetch fails.
   *
   * Kept separate from "no lots": an empty ledger is a real, legible answer
   * (positions imported before trades were journalled have no rows), whereas a
   * failed request means the breakdown is UNKNOWN. Rendering the second as the
   * first would tell someone their cost basis came from nowhere.
   */
  const [lotsError, setLotsError] = useState<string | null>(null);

  /**
   * The sector vocabulary offered when classifying an unlabelled position.
   *
   * Served by the API rather than hardcoded here so the list the UI offers and
   * the list the server validates against cannot drift — a sector this page
   * offered but the server rejected would be a dead option in the dropdown.
   */
  const [sectorOptions, setSectorOptions] = useState<string[]>([]);

  // --- families (households) ---
  /** The book's households, listed beside individual clients in the By Client tab. */
  const [families, setFamilies] = useState<Family[]>([]);
  const [activeFamily, setActiveFamily] = useState<FamilyRow | null>(null);
  /**
   * The opened household's merged portfolio, fetched on demand.
   *
   * Deliberately server-side rather than merged in the browser from `holdings`:
   * the API values every lot at a live quote and blends cost by weight, and
   * duplicating that arithmetic here is exactly how two screens end up
   * disagreeing about what a family owns.
   */
  const [familyAggregate, setFamilyAggregate] = useState<FamilyAggregate | null>(null);
  const [familyLoading, setFamilyLoading] = useState(false);

  // --- mutual fund import (trade entry and imports live on Transactions) ---
  const [mfImportOpen, setMfImportOpen] = useState(false);

  // --- delete a position ---
  // Holds the row awaiting confirmation; deleting is irreversible, so it is
  // never done straight off the click.
  const [pendingDelete, setPendingDelete] = useState<ClientPositionRow | null>(null);
  const [pendingEdit, setPendingEdit] = useState<ClientPositionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // --- edit a security (name, sector, cap/type, pricing) ---
  /** The SYMBOL open in the Edit Security dialog — not a position: a save reaches every holder. */
  const [editingSecurity, setEditingSecurity] = useState<EditableSecurity | null>(null);

  /**
   * After a security edit: reload the book, and the open household if any, so
   * every table and the next export carry the new name, sector and price.
   */
  async function reloadAfterSecurityEdit() {
    await loadHoldings();
    if (activeFamily) {
      try {
        setFamilyAggregate(await familiesApi.aggregate(activeFamily.familyId));
      } catch {
        // The drawer keeps its last figures; the book above is already current.
      }
    }
  }

  /** Every export below runs through this check first (desk only — a client login cannot edit securities). */
  const hygiene = useExportHygiene({
    currency,
    enabled: !isClientLogin,
    onSecurityUpdated: reloadAfterSecurityEdit,
  });

  /** The Edit Security button, for any row that knows its symbol and name. */
  const securityEditButton = (s: EditableSecurity) => (
    <button
      type="button"
      aria-label={`Edit security ${holdingName(s.symbol, s.name)}`}
      title="Edit security — name, sector, cap/type, pricing"
      onClick={(e) => {
        // Rows open a drawer on click; the dialog must not open over one.
        e.stopPropagation();
        setEditingSecurity(s);
      }}
      className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-ink-tertiary transition-colors hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <FilePenLine className="h-4 w-4" />
    </button>
  );

  // --- historical holdings ---
  const [historicalDate, setHistoricalDate] = useState<string>('');
  const [loadingHistorical, setLoadingHistorical] = useState(false);
  const [familyHistoricalDate, setFamilyHistoricalDate] = useState<string>('');
  const [loadingFamilyHistorical, setLoadingFamilyHistorical] = useState(false);

  async function loadHoldings() {
    try {
      // Scoped to the selected book — the Indian and US books are separate
      // portfolios and must never appear in one table, not least because their
      // market values are in different currencies.
      const res = await apiClient.getClient().get('/holdings', { params: { market } });
      if (marketNow.current === market) setHoldings(openPositions(res.data));
    } catch {
      if (marketNow.current === market) toast({ tone: 'error', title: 'Failed to load holdings' });
    } finally {
      if (marketNow.current === market) setLoading(false);
    }
  }

  /**
   * The roster carries every account's cash, half of the Total AUM, and the
   * "not held by" panel inside the symbol drawer. A failure must not take the
   * page down with it: the panel degrades to an explanatory empty state, and
   * the AUM falls back to the cash joined onto the holdings and says so.
   */
  async function loadClients() {
    try {
      // The unpriced roster, not the priced list: this page values the positions
      // itself, and waiting for every account's XIRR held the total back.
      const roster = await clientsApi.roster(market);
      if (marketNow.current === market) setAllClients(roster);
    } catch {
      if (marketNow.current !== market) return;
      setAllClients([]);
      toast({
        tone: 'error',
        title: 'Some cash balances could not be loaded',
        description: 'Total AUM leaves out accounts that hold only cash.',
      });
    } finally {
      if (marketNow.current === market) setRosterFor(market);
    }
  }

  /**
   * The sector vocabulary. A failure here simply leaves the classify dropdown
   * unavailable — the holdings table, which is what this page is for, is
   * unaffected.
   */
  async function loadSectorOptions() {
    try {
      const q = await classificationApi.unclassified(market);
      setSectorOptions(q.sectors);
    } catch {
      setSectorOptions([]);
    }
  }

  /**
   * The book's households. A failure here leaves the client table showing
   * individual mandates only — the page's primary job — rather than failing.
   */
  async function loadFamilies() {
    try {
      setFamilies(await familiesApi.list(market));
    } catch {
      setFamilies([]);
    }
  }

  // Reloaded on every book change, so switching country re-scopes the whole
  // page rather than leaving the previous book's positions on screen.
  useEffect(() => {
    if (!marketReady) return;
    setLoading(true);
    setRosterFor(null);
    loadHoldings();
    loadClients();
    loadFamilies();
    loadSectorOptions();
    // A household from the previous book must not stay open across a switch.
    setActiveFamily(null);
    setFamilyAggregate(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, marketReady]);

  // The merged household portfolio is fetched when one is opened, not upfront:
  // it costs a live quote per distinct symbol, and most sessions never open one.
  useEffect(() => {
    if (!activeFamily) {
      setFamilyAggregate(null);
      return;
    }

    let cancelled = false;
    setFamilyLoading(true);
    familiesApi
      .aggregate(activeFamily.familyId)
      .then((data) => !cancelled && setFamilyAggregate(data))
      .catch(() => {
        if (cancelled) return;
        setFamilyAggregate(null);
        toast({ tone: 'error', title: 'Could not load the family portfolio' });
      })
      .finally(() => !cancelled && setFamilyLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFamily]);

  async function handleDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await holdingsApi.remove(pendingDelete.id);
      setPendingDelete(null);
      await loadHoldings();
      toast({
        tone: 'success',
        title: 'Position deleted',
        description: `${holdingName(pendingDelete.symbol, pendingDelete.name)} removed from this account.`,
      });
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        (typeof err?.message === 'string' ? err.message : 'Delete failed');
      toast({ tone: 'error', title: 'Could not delete position', description: String(message) });
    } finally {
      setDeleting(false);
    }
  }

  /**
   * Writes an as-of statement to the firm's workbook and reports the outcome.
   *
   * Cash is the statement's own replayed balance for that date — never the
   * client's balance today — and any position the server could not value at a
   * verified close is both disclosed in the sheet and raised here, so whoever
   * sends the file knows to look before it reaches the client.
   */
  async function deliverAsOfStatement(
    statement: HoldingsAsOf,
    name: string,
    variant: 'client' | 'family'
  ) {
    const rows = asOfExportRows(statement, variant === 'family');
    // Prices on a dated statement are that day's closes, and the ones the server
    // could not verify are already disclosed in the sheet (priceExceptions), so
    // the pre-export check here is about names, sectors and Cap/Type only.
    await hygiene.guard(rows, async (marketCaps) => {
      const options = { asOf: statement.asOfDate, notes: priceExceptionNotes(statement), marketCaps };
      if (variant === 'family') {
        await downloadFamilyHoldingsWorkbook(name, rows, statement.totals.cash, options);
      } else {
        await downloadClientHoldingsWorkbook(name, rows, statement.totals.cash, options);
      }
      announceAsOfExport(statement, rows.length);
    });
  }

  function announceAsOfExport(statement: HoldingsAsOf, rowCount: number) {
    const flagged = statement.priceExceptions;
    if (flagged.length > 0) {
      toast({
        tone: 'warning',
        title: `Exported — ${flagged.length} price${flagged.length === 1 ? '' : 's'} not verified`,
        description:
          `${flagged.map((e) => e.displayTicker).join(', ')} could not be priced at the ` +
          `${formatStatementDate(statement.asOfDate)} close. Each is noted at the foot of the sheet — review before sending.`,
      });
    } else {
      toast({
        tone: 'success',
        title: 'Historical holdings exported',
        description: `${rowCount} position${rowCount === 1 ? '' : 's'} at the ${formatStatementDate(
          statement.asOfDate
        )} close`,
      });
    }
  }

  async function handleExportHistoricalHoldings() {
    if (!activeClient || !historicalDate) return;

    setLoadingHistorical(true);
    try {
      const statement = await holdingsApi.getPortfolioAsOfDate(activeClient.clientId, historicalDate);
      await deliverAsOfStatement(statement, activeClient.clientName, 'client');
      setHistoricalDate('');
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        (typeof err?.message === 'string' ? err.message : 'Export failed');
      toast({ tone: 'error', title: 'Could not export historical holdings', description: String(message) });
    } finally {
      setLoadingHistorical(false);
    }
  }

  /**
   * The household's merged holdings as of a past date. Every member is
   * replayed and priced server-side, then merged with the same blended-cost
   * rule as the live family view.
   */
  async function handleExportFamilyHistorical() {
    if (!activeFamily || !familyHistoricalDate) return;

    setLoadingFamilyHistorical(true);
    try {
      const statement = await familiesApi.holdingsAsOf(activeFamily.familyId, familyHistoricalDate);
      await deliverAsOfStatement(statement, activeFamily.familyName, 'family');
      setFamilyHistoricalDate('');
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        (typeof err?.message === 'string' ? err.message : 'Export failed');
      toast({ tone: 'error', title: 'Could not export historical family holdings', description: String(message) });
    } finally {
      setLoadingFamilyHistorical(false);
    }
  }

  /**
   * The household's merged book as the firm's formatted workbook — the same
   * sheet an individual client's export produces, so a family review and a
   * single-mandate review hand the client the same-looking document.
   *
   * Rows arrive already sorted and filtered by the table, so whatever the user
   * is looking at is what gets exported. Weight comes from the server's
   * aggregate rather than being recomputed here, and it must be
   * `portfolioWeight` — the share of the whole household portfolio, cash
   * included. `weight` excludes cash, so beside the sheet's cash line it made
   * the statement add up to more than 100%. Re-deriving either from a filtered
   * subset would silently rebase every percentage.
   */
  async function handleExportFamily(rows: FamilyPosition[]) {
    if (!activeFamily || !familyAggregate) return;
    // A one-sleeve export is that sleeve's statement: weights against the
    // sleeve's own value and no cash line (cash belongs to the whole book).
    const sleeveValue = familyAggregate.positions
      .filter((p) => inAssetScope(p.ticker, scope))
      .reduce((sum, p) => sum + p.marketValue, 0);

    const exportRows: HoldingsExportRow[] = rows.map((p, i) => ({
      srNo: i + 1,
      symbol: p.displayTicker,
      ticker: p.ticker,
      name: p.company,
      sector: p.sector || 'Uncategorized',
      quantity: p.quantity,
      averageCostBasis: p.averageCost,
      costBasisTotal: p.costBasis,
      lastPrice: p.currentPrice,
      currentValue: p.marketValue,
      pl: p.unrealizedPnL,
      plPercent: p.unrealizedPnLPercent,
      allocPercent:
        scope === 'ALL' ? p.portfolioWeight : sleeveValue > 0 ? (p.marketValue / sleeveValue) * 100 : 0,
      accounts: p.accounts,
      priceFetchFailed: p.priceFetchFailed,
      assetClass: familyClassOf(p),
    }));

    const familyName = scopedName(activeFamily.familyName);
    const cash = scope === 'ALL' ? familyAggregate.totals.cashBalance : 0;
    // A search in the table hands over a subset: its sleeves divide by the
    // household's full class values, as % of Total divides by the full book.
    const fullClasses = familyClassValues ?? undefined;
    await hygiene.guard(exportRows, async (marketCaps) => {
      try {
        await downloadFamilyHoldingsWorkbook(familyName, exportRows, cash, { marketCaps, classValues: fullClasses });
        toast({
          tone: 'success',
          title: 'Family portfolio exported',
          description: `${exportRows.length} merged position${exportRows.length === 1 ? '' : 's'} downloaded`,
        });
      } catch {
        toast({ tone: 'error', title: 'Could not export the family portfolio' });
      }
    });
  }

  /** A statement's subject, naming the sleeve when the export covers one. */
  function scopedName(name: string): string {
    return scope === 'ALL' ? name : `${name} — ${ASSET_SCOPE_LABEL[scope]}`;
  }

  /** The open client's positions as an export, sleeve-aware like the family one. */
  function exportClientPositions(rows: ClientPositionRow[]) {
    if (!activeClient) return;
    const sleeveValue = clientPositions.reduce((sum, r) => sum + r.currentValue, 0);
    const out =
      scope === 'ALL'
        ? rows
        : rows.map((r) => ({ ...r, allocPercent: sleeveValue > 0 ? (r.currentValue / sleeveValue) * 100 : 0 }));
    const clientName = scopedName(activeClient.clientName);
    const cash = scope === 'ALL' ? activeClient.cashBalance : 0;
    const fullClasses = bookClassValues(clientPositions, cash);
    void hygiene.guard(out, (marketCaps) =>
      downloadClientHoldingsWorkbook(clientName, out, cash, { marketCaps, classValues: fullClasses })
        .then(() => toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` }))
        .catch(() => toast({ tone: 'error', title: 'Export failed' })),
    );
  }

  /**
   * Each account's idle cash, once per account. The roster is the source, since
   * an account with cash and no positions has no holding row; the balance
   * joined onto the holdings covers a roster that is late or failed to load.
   */
  const cashByClient = useMemo(() => {
    const map = new Map<string, number>();
    for (const h of allHoldings) map.set(h.clientId, Number(h.client?.cashBalance) || 0);
    // Only this book's accounts: just after a book switch the roster can still
    // be the other book's, and rupees must never be added to dollars.
    for (const c of allClients) if (c.market === market) map.set(c.id, Number(c.cashBalance) || 0);
    return map;
  }, [allHoldings, allClients, market]);

  /** Each account's securities at market, whatever the Asset View. */
  const heldByClient = useMemo(() => {
    const map = new Map<string, number>();
    for (const h of allHoldings) map.set(h.clientId, (map.get(h.clientId) ?? 0) + h.marketValue);
    return map;
  }, [allHoldings]);

  /** An account's total AUM: its securities plus its cash. The Asset View never changes it. */
  const aumOfClient = (id: string) => (heldByClient.get(id) ?? 0) + (cashByClient.get(id) ?? 0);

  /** Idle cash across every client in the book: the Cash sleeve's balance line. */
  const bookCash = useMemo(() => [...cashByClient.values()].reduce((s, v) => s + v, 0), [cashByClient]);
  /** The cash LINE belongs to the whole book, so a one-vehicle Asset View lists none. */
  const viewCash = scope === 'ALL' ? bookCash : 0;

  /**
   * Tier 1: the whole book by asset class, cash in the Cash class. Always the
   * whole book, so its total is the AUM (holdings plus cash) and the cash
   * allocation reads the same under every Asset View.
   */
  const pageClassValues: ClassValues = useMemo(
    () => classValues(allHoldings, (h) => ({ assetClass: classOf(h.ticker, h.company, h.sector), value: h.marketValue }), bookCash),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- classOf reads classOfTicker
    [allHoldings, bookCash, classOfTicker],
  );
  const bookAum = totalOf(pageClassValues);
  /** Holdings and cash have both arrived. Either alone is a wrong total, not a partial one. */
  const totalsReady = !loading && rosterFor === market;

  const symbolRows: SymbolRow[] = useMemo(() => {
    const map = new Map<string, SymbolRow>();
    holdings.forEach((h) => {
      const cur =
        map.get(h.ticker) ??
        {
          symbol: h.ticker,
          company: h.company,
          sector: h.sector,
          totalQuantity: 0,
          currentPrice: h.currentPrice,
          totalMarketValue: 0,
          totalPnL: 0,
          changePercent: ((h.currentPrice - h.averageCost) / h.averageCost) * 100,
          accounts: 0,
          allocPercent: 0,
          assetClass: classOf(h.ticker, h.company, h.sector),
          priceFetchFailed: false,
          pricingMode: h.pricingMode,
        };
      cur.priceFetchFailed ||= !!h.priceFetchFailed;
      cur.totalQuantity += h.quantity;
      cur.totalMarketValue += h.marketValue;
      cur.totalPnL += h.unrealizedPnL;
      cur.accounts += 1;
      map.set(h.ticker, cur);
    });
    const rows = [...map.values()];
    const sleeves = classValues(rows, (r) => ({ assetClass: r.assetClass, value: r.totalMarketValue }), viewCash);
    for (const r of rows) {
      r.allocPercent = basis === 'sleeve' ? shareOf(r.totalMarketValue, sleeves[r.assetClass]) : shareOf(r.totalMarketValue, bookAum);
    }
    // The Indian book is discussed by company name — a manager says "Finolex
    // Cables", not "FINCABLES.NS" — so it reads as an alphabetical roster of
    // names. The US book stays ordered by conviction (largest position first).
    return market === 'INDIA'
      ? rows.sort((a, b) => (a.company ?? '').localeCompare(b.company ?? '', 'en-IN'))
      : rows.sort((a, b) => b.totalMarketValue - a.totalMarketValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- classOf reads classOfTicker
  }, [holdings, market, basis, viewCash, bookAum, classOfTicker]);

  const clientRows: ClientRow[] = useMemo(() => {
    const map = new Map<string, ClientRow>();
    holdings.forEach((h) => {
      const cur =
        map.get(h.clientId) ??
        {
          clientId: h.clientId,
          clientName: h.client?.name ?? 'Unknown',
          holdings: 0,
          marketValue: 0,
          pnl: 0,
          portfolioValue: 0,
          cashBalance: 0,
          cashWeight: 0,
        };
      cur.holdings += 1;
      cur.marketValue += h.marketValue;
      cur.pnl += h.unrealizedPnL;
      map.set(h.clientId, cur);
    });
    // An account holding only cash is still AUM: without it the table would
    // not add up to the total above.
    if (scope === 'ALL') {
      for (const c of allClients) {
        if (map.has(c.id) || !((cashByClient.get(c.id) ?? 0) > 0) || c.market !== market) continue;
        map.set(c.id, {
          clientId: c.id,
          clientName: c.name,
          holdings: 0,
          marketValue: 0,
          pnl: 0,
          portfolioValue: 0,
          cashBalance: 0,
          cashWeight: 0,
        });
      }
    }
    // Portfolio value is derived live (all holdings + cash) rather than read from
    // the stale stored column, which is known to drift to $0. Market Value follows
    // the Asset View; portfolio value and Cash % are the account's own, always.
    return [...map.values()]
      .map((c) => {
        const cashBalance = cashByClient.get(c.clientId) ?? 0;
        const portfolioValue = aumOfClient(c.clientId);
        return { ...c, cashBalance, portfolioValue, cashWeight: shareOf(cashBalance, portfolioValue) };
      })
      .sort((a, b) => b.marketValue - a.marketValue || b.cashBalance - a.cashBalance);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- aumOfClient reads the two maps
  }, [holdings, scope, market, allClients, cashByClient, heldByClient]);

  /**
   * Household summary rows for the By Client table.
   *
   * Derived from the positions already on the page rather than fetched, so the
   * table paints with everything else; the drawer then loads the authoritative
   * merged view. Positions are counted as DISTINCT symbols across the
   * household's accounts — the whole point of a family view is that one name
   * held by four members is one position, not four.
   */
  const familyRows: FamilyRow[] = useMemo(() => {
    if (families.length === 0) return [];

    // clientId -> family, so each lot can be attributed in one pass.
    const familyOf = new Map<string, Family>();
    for (const family of families) {
      for (const member of family.members) familyOf.set(member.id, family);
    }

    const map = new Map<string, FamilyRow & { symbols: Set<string>; clientIds: Set<string> }>();

    for (const h of holdings) {
      const family = familyOf.get(h.clientId);
      if (!family) continue;

      const cur =
        map.get(family.id) ??
        {
          familyId: family.id,
          familyName: family.name,
          accounts: 0,
          positions: 0,
          marketValue: 0,
          pnl: 0,
          cashBalance: 0,
          portfolioValue: 0,
          symbols: new Set<string>(),
          clientIds: new Set<string>(),
        };

      cur.marketValue += h.marketValue;
      cur.pnl += h.unrealizedPnL;
      cur.symbols.add(h.ticker);
      cur.clientIds.add(h.clientId);
      map.set(family.id, cur);
    }

    return families
      .map((family) => {
        const acc = map.get(family.id);
        const cashBalance = family.members.reduce((s, m) => s + (cashByClient.get(m.id) ?? 0), 0);
        const marketValue = acc?.marketValue ?? 0;
        return {
          familyId: family.id,
          familyName: family.name,
          // Every member counts, including one holding nothing yet.
          accounts: family.members.length,
          positions: acc?.symbols.size ?? 0,
          marketValue,
          pnl: acc?.pnl ?? 0,
          cashBalance,
          portfolioValue: family.members.reduce((s, m) => s + aumOfClient(m.id), 0),
        };
      })
      .sort((a, b) => b.marketValue - a.marketValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- aumOfClient reads the two maps
  }, [families, holdings, cashByClient, heldByClient]);

  const totalPnl = holdings.reduce((s, h) => s + h.unrealizedPnL, 0);
  // Sleeve values for the asset strip, from the WHOLE book whatever the view.
  const sleeves = useMemo(
    () => sleeveTotals(allHoldings, (h) => ({ ticker: h.ticker, value: h.marketValue, cost: h.marketValue - h.unrealizedPnL })),
    [allHoldings],
  );

  /**
   * The Equity sleeve: what the sector table and its drill-down cover. Bonds,
   * commodities and cash have no equity sector, and counting them would
   * dilute every sector's weight.
   */
  const equityHoldings = useMemo(
    () => holdings.filter((h) => classOf(h.ticker, h.company, h.sector) === 'EQUITY'),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- classOf reads classOfTicker
    [holdings, classOfTicker],
  );

  /** Equity Sector Allocation: each sector as a share of the Equity sleeve, summing to 100%. */
  const sectorRows: SectorRow[] = useMemo(() => {
    const total = equityHoldings.reduce((s, h) => s + h.marketValue, 0);
    const map = new Map<string, SectorRow>();
    equityHoldings.forEach((h) => {
      const sector = h.sector || 'Uncategorized';
      const cur =
        map.get(sector) ??
        {
          sector,
          positions: 0,
          marketValue: 0,
          pnl: 0,
          weight: 0,
        };
      cur.positions += 1;
      cur.marketValue += h.marketValue;
      cur.pnl += h.unrealizedPnL;
      map.set(sector, cur);
    });
    return [...map.values()]
      .map((r) => ({ ...r, weight: total ? (r.marketValue / total) * 100 : 0 }))
      .sort((a, b) => b.marketValue - a.marketValue);
  }, [equityHoldings]);

  /**
   * The unclassified bucket, if the book still has one.
   *
   * Pulled out of the rollup rather than recomputed so the banner and the table
   * row can never disagree about its size.
   */
  const unclassifiedRow = useMemo(
    () => sectorRows.find((r) => UNCLASSIFIED_SECTOR_KEYS.has(r.sector.toLowerCase())) ?? null,
    [sectorRows],
  );

  /** Positions belonging to the client opened in the drill-down drawer. */
  const clientPositions: ClientPositionRow[] = useMemo(() => {
    if (!activeClient) return [];
    return clientPositionRowsFor(
      holdings.filter((h) => h.clientId === activeClient.clientId),
      activeClient.clientName,
      activeClient.cashBalance
    );
  }, [holdings, activeClient]);

  /**
   * A client-portal login's export: their own book in the same workbook the
   * desk sends from the client drawer — borders, Perpetua, %PL tints, the
   * allocation gradient, the cash line and the sector allocation table — rather
   * than a bare CSV of whichever summary table they happen to be looking at.
   *
   * A viewer is bound to one client, so `holdings` is already exactly that
   * book. `keep` narrows it to the positions behind the rows being exported,
   * so a search or selection in the table still carries into the file the way
   * it does in the drawer; weights stay against the whole portfolio.
   */
  async function exportOwnHoldingsWorkbook(keep: (h: HoldingRow) => boolean) {
    const own = clientRows[0];
    if (!own?.holdings) {
      toast({ tone: 'warning', title: 'Nothing to export', description: 'There are no open positions.' });
      return;
    }
    const book = holdings.filter((h) => h.clientId === own.clientId);
    const kept = new Set(book.filter(keep).map((h) => h.id));
    const all = clientPositionRowsFor(book, own.clientName, own.cashBalance);
    const rows = all.filter((r) => kept.has(r.id)).map((r, i) => ({ ...r, srNo: i + 1 }));
    try {
      await downloadClientHoldingsWorkbook(own.clientName, rows, own.cashBalance, {
        classValues: bookClassValues(all, own.cashBalance),
      });
      toast({ tone: 'success', title: 'Exported', description: `${rows.length} positions downloaded` });
    } catch {
      toast({ tone: 'error', title: 'Export failed' });
    }
  }

  /**
   * Loads the open position's lot history.
   *
   * Refetched per open rather than cached by ticker: the drawer is opened to
   * audit a cost basis, and a stale list is worse than a brief spinner. The
   * ignore flag drops a response whose position has already been closed or
   * swapped, so a slow request cannot paint another position's lots.
   */
  useEffect(() => {
    if (!activeLotPosition) return;
    const { clientId, symbol } = activeLotPosition;
    let ignore = false;

    setLotsLoading(true);
    setLotsError(null);
    transactionsApi
      .listLots(clientId, symbol)
      .then((rows) => {
        if (ignore) return;
        setLots(rows);
      })
      .catch(() => {
        if (ignore) return;
        setLots([]);
        setLotsError('Could not load the purchase history for this position.');
      })
      .finally(() => {
        if (!ignore) setLotsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [activeLotPosition]);

  /**
   * The lots, costed and marked to market.
   *
   * Each row answers "what did this fill cost, and what is that stake worth
   * now" — which is why a SELL is shown but carries no current value: those
   * shares are gone, so pricing them at today's quote would invent a holding.
   * Its P&L is realized against the position's average cost, the same basis
   * the server books a sale at.
   */
  const lotRows: LotRow[] = useMemo(() => {
    if (!activeLotPosition) return [];
    const lastPrice = activeLotPosition.lastPrice;
    const averageCost = activeLotPosition.averageCostBasis;

    return lots.map((tx, i) => {
      const isSell = tx.type === 'sell';
      const quantity = Math.abs(Number(tx.quantity) || 0);
      // Prefer the per-share price the ledger stored; fall back to the
      // consideration divided by size for rows written before `price` was
      // recorded, so an older lot still shows what it was actually paid at.
      const price =
        Number(tx.price) || (quantity ? Math.abs(Number(tx.amount) || 0) / quantity : 0);
      const costBasisTotal = price * quantity;
      const currentValue = isSell ? 0 : quantity * lastPrice;
      // A buy is marked to market; a sell realised against the average cost the
      // position carried, matching how holdings.service books realizedPnL.
      const pl = isSell ? costBasisTotal - averageCost * quantity : currentValue - costBasisTotal;
      const basis = isSell ? averageCost * quantity : costBasisTotal;

      return {
        id: tx.id,
        srNo: i + 1,
        date: new Date(tx.date),
        side: isSell ? ('SELL' as const) : ('BUY' as const),
        quantity,
        price,
        costBasisTotal,
        currentValue,
        pl,
        plPercent: basis ? (pl / basis) * 100 : 0,
      };
    });
  }, [lots, activeLotPosition]);

  /**
   * What the lots add up to.
   *
   * `netQuantity` is the reconciliation figure: buys minus sells should equal
   * the quantity the holdings table shows. When it does not, the ledger and the
   * position disagree — the drawer says so rather than hiding it, because that
   * gap is precisely what someone opens a cost breakdown to find.
   */
  const lotTotals = useMemo(() => {
    const buys = lotRows.filter((r) => r.side === 'BUY');
    const sells = lotRows.filter((r) => r.side === 'SELL');
    const netQuantity =
      buys.reduce((s, r) => s + r.quantity, 0) - sells.reduce((s, r) => s + r.quantity, 0);
    const invested = buys.reduce((s, r) => s + r.costBasisTotal, 0);
    return {
      buys: buys.length,
      sells: sells.length,
      netQuantity,
      invested,
      proceeds: sells.reduce((s, r) => s + r.costBasisTotal, 0),
      // Weighted average of the BUYS only — the basis a sell is measured
      // against, never itself a contributor to it.
      avgBuyPrice: buys.reduce((s, r) => s + r.quantity, 0)
        ? invested / buys.reduce((s, r) => s + r.quantity, 0)
        : 0,
    };
  }, [lotRows]);

  /**
   * True when the lots do not rebuild the position on the table.
   *
   * Tolerance matches CLOSED_POSITION_EPSILON's intent — fractional shares mean
   * an exact float match is not a fair test — but is loosened to 1e-6, since
   * this compares two independently rounded sums rather than one subtraction.
   */
  const lotsDisagree = useMemo(() => {
    if (!activeLotPosition || lotsLoading || lotsError || lots.length === 0) return false;
    return Math.abs(lotTotals.netQuantity - activeLotPosition.quantity) > 1e-6;
  }, [activeLotPosition, lotsLoading, lotsError, lots.length, lotTotals.netQuantity]);

  /** Tier 1 for the open client: their whole account by asset class, cash included, under every Asset View. */
  const clientClassValues: ClassValues = useMemo(
    () =>
      classValues(
        activeClient ? allHoldings.filter((h) => h.clientId === activeClient.clientId) : [],
        (h) => ({ assetClass: classOf(h.ticker, h.company, h.sector), value: h.quantity * h.currentPrice }),
        activeClient?.cashBalance ?? 0,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- classOf reads classOfTicker
    [allHoldings, activeClient, classOfTicker],
  );

  /**
   * The open client's positions for the one-vehicle list, the allocation
   * column per the toolbar's basis. The drill-down rows themselves keep their
   * whole-book weight, which the export reads.
   */
  const clientPositionsShown: ClientPositionRow[] = useMemo(() => {
    const weights = weightsByBasis(
      clientPositions,
      (r) => ({ assetClass: classOf(r.symbol, r.name, r.sector), value: r.currentValue }),
      0,
      basis,
      totalOf(clientClassValues),
    );
    return clientPositions.map((r, i) => ({ ...r, allocPercent: weights[i] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- classOf reads classOfTicker
  }, [clientPositions, clientClassValues, basis, classOfTicker]);

  /** The household's merged positions with each one's asset class. */
  const familyClassOf = (p: FamilyPosition) => classOf(p.ticker, p.company, p.sector);

  /** Tier 1 for the open household: every member's holdings and cash, under every Asset View. */
  const familyBookClasses: ClassValues | null = useMemo(() => {
    if (!familyAggregate) return null;
    return classValues(
      familyAggregate.positions,
      (p) => ({ assetClass: familyClassOf(p), value: p.marketValue }),
      familyAggregate.totals.cashBalance,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- familyClassOf reads classOfTicker
  }, [familyAggregate, classOfTicker]);

  /** The same for the selected Asset View alone: what a one-vehicle export's sleeves divide by. */
  const familyClassValues: ClassValues | null = useMemo(() => {
    if (!familyAggregate || scope === 'ALL') return familyBookClasses;
    return classValues(
      familyAggregate.positions.filter((p) => inAssetScope(p.ticker, scope)),
      (p) => ({ assetClass: familyClassOf(p), value: p.marketValue }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- familyClassOf reads classOfTicker
  }, [familyAggregate, familyBookClasses, scope, classOfTicker]);

  /**
   * The household's Equity Sector Allocation: equities only, each sector a
   * share of the Equity sleeve. Computed here rather than read from the
   * server's sectorAllocation, which weighs every position.
   */
  const familyEquitySectors = useMemo(() => {
    if (!familyAggregate) return [];
    const equities = familyAggregate.positions.filter((p) => familyClassOf(p) === 'EQUITY');
    const total = equities.reduce((s, p) => s + p.marketValue, 0);
    const bySector = new Map<string, number>();
    for (const p of equities) {
      const sector = p.sector || 'Unclassified';
      bySector.set(sector, (bySector.get(sector) ?? 0) + p.marketValue);
    }
    return [...bySector.entries()]
      .map(([sector, marketValue]) => ({ sector, marketValue, weight: shareOf(marketValue, total) }))
      .sort((a, b) => b.marketValue - a.marketValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- familyClassOf reads classOfTicker
  }, [familyAggregate, classOfTicker]);

  /** The household's one-vehicle list, its allocation column per the toolbar's basis. */
  const familyPositionsShown: FamilyPosition[] = useMemo(() => {
    if (!familyAggregate) return [];
    const rows = familyAggregate.positions.filter((p) => inAssetScope(p.ticker, scope));
    const weights = weightsByBasis(rows, (p) => ({ assetClass: familyClassOf(p), value: p.marketValue }), 0, basis, familyAggregate.totals.portfolioValue);
    return rows.map((p, i) => ({ ...p, weight: weights[i] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- familyClassOf reads classOfTicker
  }, [familyAggregate, scope, basis, classOfTicker]);

  const clientTotals = useMemo(
    () =>
      clientPositions.reduce(
        (acc, r) => ({
          costBasisTotal: acc.costBasisTotal + r.costBasisTotal,
          currentValue: acc.currentValue + r.currentValue,
          pl: acc.pl + r.pl,
        }),
        { costBasisTotal: 0, currentValue: 0, pl: 0 }
      ),
    [clientPositions]
  );

  /** Positions belonging to the sector opened in the drill-down drawer. */
  const sectorPositions: SectorPositionRow[] = useMemo(() => {
    if (!activeSector) return [];
    // Match the same fallback the sector rollup uses, so an unlabelled
    // position opens under "Uncategorized" instead of vanishing.
    const inSector = equityHoldings.filter(
      (h) => (h.sector || 'Uncategorized') === activeSector.sector
    );
    const total = inSector.reduce((s, h) => s + h.quantity * h.currentPrice, 0);
    return inSector
      .slice()
      .sort((a, b) => b.quantity * b.currentPrice - a.quantity * a.currentPrice)
      .map((h, i) => {
        const costBasisTotal = h.averageCost * h.quantity;
        const currentValue = h.quantity * h.currentPrice;
        const pl = currentValue - costBasisTotal;
        return {
          id: h.id,
          srNo: i + 1,
          symbol: h.ticker,
          name: h.company,
          clientId: h.clientId,
          ownerName: h.client?.name ?? 'Unknown',
          sector: h.sector || 'Uncategorized',
          clientName: h.client?.name ?? 'Unknown',
          quantity: h.quantity,
          averageCostBasis: h.averageCost,
          costBasisTotal,
          lastPrice: h.currentPrice,
          currentValue,
          pl,
          plPercent: costBasisTotal ? (pl / costBasisTotal) * 100 : 0,
          // Weight within the sector, not the whole book.
          allocPercent: total ? (currentValue / total) * 100 : 0,
        };
      });
  }, [equityHoldings, activeSector]);

  const sectorTotals = useMemo(
    () =>
      sectorPositions.reduce(
        (acc, r) => ({
          costBasisTotal: acc.costBasisTotal + r.costBasisTotal,
          currentValue: acc.currentValue + r.currentValue,
          pl: acc.pl + r.pl,
        }),
        { costBasisTotal: 0, currentValue: 0, pl: 0 }
      ),
    [sectorPositions]
  );

  /** Clients holding the symbol opened in the drill-down drawer. */
  const symbolHolders: SymbolHolderRow[] = useMemo(() => {
    if (!activeSymbol) return [];
    const owners = holdings.filter((h) => h.ticker === activeSymbol.symbol);
    // Per-client portfolio totals, computed once, so each lot's %Alloc reflects
    // its weight inside that client's own book rather than the symbol aggregate.
    const clientTotal = new Map<string, number>();
    holdings.forEach((h) => {
      clientTotal.set(
        h.clientId,
        (clientTotal.get(h.clientId) ?? 0) + h.quantity * h.currentPrice
      );
    });
    return owners
      .slice()
      .sort((a, b) => b.quantity * b.currentPrice - a.quantity * a.currentPrice)
      .map((h, i) => {
        const costBasisTotal = h.averageCost * h.quantity;
        const currentValue = h.quantity * h.currentPrice;
        const pl = currentValue - costBasisTotal;
        const portfolioValue = clientTotal.get(h.clientId) ?? 0;
        return {
          id: h.id,
          srNo: i + 1,
          symbol: h.ticker,
          name: h.company,
          clientId: h.clientId,
          ownerName: h.client?.name ?? 'Unknown',
          sector: h.sector || 'Uncategorized',
          clientName: h.client?.name ?? 'Unknown',
          quantity: h.quantity,
          averageCostBasis: h.averageCost,
          costBasisTotal,
          lastPrice: h.currentPrice,
          currentValue,
          pl,
          plPercent: costBasisTotal ? (pl / costBasisTotal) * 100 : 0,
          allocPercent: portfolioValue ? (currentValue / portfolioValue) * 100 : 0,
        };
      });
  }, [holdings, activeSymbol]);

  const symbolTotals = useMemo(
    () =>
      symbolHolders.reduce(
        (acc, r) => ({
          costBasisTotal: acc.costBasisTotal + r.costBasisTotal,
          currentValue: acc.currentValue + r.currentValue,
          pl: acc.pl + r.pl,
        }),
        { costBasisTotal: 0, currentValue: 0, pl: 0 }
      ),
    [symbolHolders]
  );

  /**
   * The inverse of `symbolHolders`: every client who does NOT hold this symbol.
   *
   * This is the deployment shortlist — the question "who is still to be topped
   * up in this name" is answered by the complement of the holders table, and
   * computing it by hand off the holders list is exactly the kind of thing that
   * goes wrong when a client's book is empty.
   *
   * Ownership is decided by an actual position, not by the presence of a row:
   * a fully-exited lot can linger at quantity 0, and treating that as ownership
   * would hide a client who genuinely has nothing left in the name and is
   * therefore a candidate to re-enter.
   */
  const symbolNonHolders: SymbolNonHolderRow[] = useMemo(() => {
    if (!activeSymbol) return [];

    const ownerIds = new Set(
      holdings
        .filter((h) => h.ticker === activeSymbol.symbol && h.quantity > 0)
        .map((h) => h.clientId)
    );

    // Live book value per client, derived from the lots on screen. The stored
    // Client.portfolioValue is a known-drifting display cache (it reads 0 on
    // live clients holding real money), so it is never used here.
    const bookValue = new Map<string, number>();
    holdings.forEach((h) => {
      bookValue.set(h.clientId, (bookValue.get(h.clientId) ?? 0) + h.quantity * h.currentPrice);
    });

    return allClients
      .filter((c) => !ownerIds.has(c.id))
      // Most buying power first — that is the order the desk acts in.
      .sort((a, b) => (b.cashBalance ?? 0) - (a.cashBalance ?? 0))
      .map((c, i) => ({
        id: c.id,
        srNo: i + 1,
        clientName: c.name,
        bookValue: bookValue.get(c.id) ?? 0,
        cashBalance: c.cashBalance ?? 0,
      }));
  }, [allClients, holdings, activeSymbol]);

  /**
   * Total buying power sitting with clients who don't own this name — the single
   * number that says how much of an opportunity the gap actually represents.
   */
  const nonHolderCash = useMemo(
    () => symbolNonHolders.reduce((s, r) => s + r.cashBalance, 0),
    [symbolNonHolders]
  );

  // --- column defs ---
  const symbolColumns: Column<SymbolRow>[] = [
    {
      key: 'holding',
      header: 'Holding',
      accessor: (r) => holdingName(r.symbol, r.company),
      render: (r) => (
        <div className="flex items-center gap-2">
          <HoldingLabel
            symbol={r.symbol}
            name={r.company}
            prefix={scope === 'ALL' ? <SleevePill symbol={r.symbol} /> : undefined}
            suffix={needsReview({ ticker: r.symbol, ...r }) ? <NeedsReviewBadge /> : undefined}
            nameClassName="group-hover:text-brand"
          />
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-tertiary opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      ),
    },
    // Hidden by default: the ticker already sits under the name. Kept as a column
    // so it can still be shown, searched and exported on its own.
    { key: 'symbol', header: 'Symbol', accessor: (r) => r.symbol, defaultHidden: true },
    { key: 'sector', header: 'Sector', accessor: (r) => r.sector, render: (r) => <Badge tone="neutral">{r.sector}</Badge> },
    { key: 'totalQuantity', header: 'Quantity', accessor: (r) => r.totalQuantity, align: 'right', render: (r) => r.totalQuantity.toLocaleString() },
    {
      key: 'currentPrice',
      header: 'Price',
      accessor: (r) => r.currentPrice,
      align: 'right',
      render: (r) => (
        <>
          {formatCurrency(r.currentPrice, currency)}
          {priceNote(r.pricingMode) && <div className="text-2xs text-ink-tertiary">{priceNote(r.pricingMode)}</div>}
        </>
      ),
    },
    { key: 'totalMarketValue', header: 'Market Value', accessor: (r) => r.totalMarketValue, align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.totalMarketValue, currency)}</span> },
    { key: 'accounts', header: 'Accounts', accessor: (r) => r.accounts, align: 'center', defaultHidden: true },
    {
      key: 'allocPercent',
      header: allocHeader,
      accessor: (r) => r.allocPercent,
      align: 'right',
      render: (r) => <span className="tabular-nums">{formatWeight(r.allocPercent)}</span>,
    },
    {
      key: 'changePercent',
      header: 'Return',
      accessor: (r) => r.changePercent,
      align: 'right',
      render: (r) => <PnlPill pct={r.changePercent} />,
    },
    {
      key: 'totalPnL',
      header: 'P&L',
      accessor: (r) => r.totalPnL,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.totalPnL >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.totalPnL, currency)}
        </span>
      ),
    },
    // Desk only: a client login cannot edit the security master.
    ...(isClientLogin
      ? []
      : [
          {
            key: 'actions',
            header: '',
            meta: true,
            accessor: () => '',
            sortable: false,
            align: 'center',
            width: '56px',
            render: (r: SymbolRow) =>
              securityEditButton({
                symbol: r.symbol,
                name: r.company,
                lastPrice: r.currentPrice,
                priceFetchFailed: r.priceFetchFailed,
              }),
          } as Column<SymbolRow>,
        ]),
  ];

  const clientColumns: Column<ClientRow>[] = [
    {
      key: 'clientName',
      header: 'Client',
      accessor: (r) => r.clientName,
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-active text-2xs font-semibold text-white">
            {r.clientName.slice(0, 2).toUpperCase()}
          </span>
          <span className="font-semibold text-ink group-hover:text-brand">{r.clientName}</span>
          <ChevronRight className="h-4 w-4 text-ink-tertiary opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      ),
    },
    { key: 'holdings', header: 'Holdings', accessor: (r) => r.holdings, align: 'center' },
    { key: 'marketValue', header: 'Market Value', accessor: (r) => r.marketValue, align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.marketValue, currency)}</span> },
    {
      key: 'cashBalance',
      header: 'Cash',
      accessor: (r) => r.cashBalance,
      align: 'right',
      render: (r) => (
        <span className={cn('tabular-nums', r.cashBalance > 0 ? 'text-ink' : 'text-ink-tertiary')}>
          {formatCurrency(r.cashBalance, currency)}
        </span>
      ),
    },
    {
      key: 'cashWeight',
      header: 'Cash %',
      accessor: (r) => r.cashWeight,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-warning" style={{ width: `${Math.min(r.cashWeight, 100)}%` }} />
          </div>
          <span className="w-12 text-right tabular-nums text-ink-secondary">{formatPct(r.cashWeight)}</span>
        </div>
      ),
    },
    { key: 'portfolioValue', header: 'Portfolio Value', accessor: (r) => r.portfolioValue, align: 'right', render: (r) => formatCurrency(r.portfolioValue, currency) },
    {
      key: 'pnl',
      header: 'P&L',
      accessor: (r) => r.pnl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pnl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pnl, currency)}
        </span>
      ),
    },
  ];

  const familyColumns: Column<FamilyRow>[] = [
    {
      key: 'familyName',
      header: 'Family',
      accessor: (r) => r.familyName,
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-warning to-brand-active text-white">
            <Users className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-ink group-hover:text-brand">{r.familyName}</p>
            <p className="text-2xs text-ink-tertiary">
              {r.accounts} account{r.accounts === 1 ? '' : 's'} combined
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-tertiary opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      ),
    },
    {
      key: 'positions',
      header: 'Positions',
      accessor: (r) => r.positions,
      align: 'center',
      // Distinct names after merging — duplicates across the accounts are one.
      render: (r) => <span className="tabular-nums">{r.positions}</span>,
    },
    {
      key: 'marketValue',
      header: 'Market Value',
      accessor: (r) => r.marketValue,
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.marketValue, currency)}</span>,
    },
    {
      key: 'cashBalance',
      header: 'Cash',
      accessor: (r) => r.cashBalance,
      align: 'right',
      render: (r) => (
        <span className={cn('tabular-nums', r.cashBalance > 0 ? 'text-ink' : 'text-ink-tertiary')}>
          {formatCurrency(r.cashBalance, currency)}
        </span>
      ),
    },
    {
      key: 'portfolioValue',
      header: 'Portfolio Value',
      accessor: (r) => r.portfolioValue,
      align: 'right',
      render: (r) => formatCurrency(r.portfolioValue, currency),
    },
    {
      key: 'pnl',
      header: 'P&L',
      accessor: (r) => r.pnl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pnl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pnl, currency)}
        </span>
      ),
    },
  ];

  /** One merged household position — the family drawer's main table. */
  const familyPositionColumns: Column<FamilyPosition>[] = [
    {
      key: 'holding',
      header: 'Holding',
      accessor: (r) => holdingName(r.ticker, r.company),
      render: (r) => <HoldingLabel symbol={r.ticker} name={r.company} maxWidth={260} />,
    },
    // Hidden by default: the ticker already sits under the name. Kept as a column
    // so it can still be shown, searched and exported on its own.
    { key: 'symbol', header: 'Symbol', accessor: (r) => r.displayTicker, defaultHidden: true },
    { key: 'sector', header: 'Sector', accessor: (r) => r.sector },
    {
      key: 'accounts',
      header: 'Accounts',
      accessor: (r) => r.accounts,
      align: 'center',
      // How many of the household's mandates hold the name — 3 of 5 is a real
      // signal about how concentrated the family's conviction is.
      render: (r) => (
        <Badge tone={r.accounts > 1 ? 'brand' : 'neutral'}>{r.accounts}</Badge>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      accessor: (r) => r.quantity,
      align: 'right',
      render: (r) => r.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 }),
    },
    {
      key: 'averageCost',
      header: 'Avg. Cost',
      accessor: (r) => r.averageCost,
      align: 'right',
      // Cost-weighted across the accounts, not the mean of their averages.
      render: (r) => formatCurrency(r.averageCost, currency),
    },
    {
      key: 'costBasis',
      header: 'Cost Basis',
      accessor: (r) => r.costBasis,
      align: 'right',
      render: (r) => formatCurrency(r.costBasis, currency),
    },
    {
      key: 'currentPrice',
      header: 'Last Price',
      accessor: (r) => r.currentPrice,
      align: 'right',
      render: (r) => formatCurrency(r.currentPrice, currency),
    },
    {
      key: 'marketValue',
      header: 'Current Value',
      accessor: (r) => r.marketValue,
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.marketValue, currency)}</span>,
    },
    {
      key: 'unrealizedPnL',
      header: 'PL',
      accessor: (r) => r.unrealizedPnL,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.unrealizedPnL >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.unrealizedPnL, currency)}
        </span>
      ),
    },
    {
      key: 'unrealizedPnLPercent',
      header: '%PL',
      accessor: (r) => r.unrealizedPnLPercent,
      align: 'right',
      render: (r) => <PnlPill pct={r.unrealizedPnLPercent} />,
    },
    {
      key: 'weight',
      header: allocHeader,
      accessor: (r) => r.weight,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(r.weight, 100)}%` }} />
          </div>
          <span className="w-12 text-right tabular-nums text-ink-secondary">{formatWeight(r.weight)}</span>
        </div>
      ),
    },
  ];

  /**
   * The cost-basis breakdown's columns.
   *
   * Ordered as the story reads: WHEN it happened, which side, how much, at what
   * price — then what that is worth today. Holding period sits beside the date
   * because "when" and "how long" are the same question asked twice, and the
   * second is the one that decides tax treatment.
   */
  const lotColumns: Column<LotRow>[] = [
    {
      key: 'date',
      header: 'Acquired',
      accessor: (r) => r.date.getTime(),
      render: (r) => (
        <span className="font-medium text-ink">
          {r.date.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'term',
      header: 'Term',
      // Sorted by the underlying days, so "Short" and "Long" group in holding
      // order rather than alphabetically.
      accessor: (r) => holdingDays(r.date),
      render: (r) => {
        const days = holdingDays(r.date);
        // Strictly greater, per the statute — exactly 365 days is short-term.
        const long = days > LONG_TERM_DAYS;
        return (
          <span className="inline-flex items-center gap-2">
            <Badge tone={long ? 'success' : 'neutral'}>{long ? 'Long' : 'Short'}</Badge>
            <span className="text-xs text-ink-tertiary">{days.toLocaleString()}d</span>
          </span>
        );
      },
    },
    {
      key: 'side',
      header: 'Action',
      accessor: (r) => r.side,
      render: (r) => (
        <Badge tone={r.side === 'BUY' ? 'brand' : 'warning'}>{r.side}</Badge>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      accessor: (r) => r.quantity,
      align: 'right',
      render: (r) => <span className="tabular-nums">{formatQuantity(r.quantity)}</span>,
    },
    {
      key: 'price',
      header: 'Price / Share',
      accessor: (r) => r.price,
      align: 'right',
      render: (r) => formatCurrency(r.price, currency),
    },
    {
      key: 'costBasisTotal',
      header: 'Cost Basis Total',
      accessor: (r) => r.costBasisTotal,
      align: 'right',
      render: (r) => (
        <span className="font-semibold">{formatCurrency(r.costBasisTotal, currency)}</span>
      ),
    },
    {
      key: 'currentValue',
      header: 'Current Value',
      accessor: (r) => r.currentValue,
      align: 'right',
      // An em dash, not $0.00: the shares were sold, so they HAVE no current
      // value — they are absent, not worthless.
      render: (r) =>
        r.side === 'SELL' ? (
          <span className="text-ink-tertiary" title="Sold — these shares are no longer held">
            —
          </span>
        ) : (
          formatCurrency(r.currentValue, currency)
        ),
    },
    {
      key: 'pl',
      header: 'Gain / Loss',
      accessor: (r) => r.pl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pl, currency)}
        </span>
      ),
    },
    {
      key: 'plPercent',
      header: '%',
      accessor: (r) => r.plPercent,
      align: 'right',
      render: (r) => <PnlPill pct={r.plPercent} />,
    },
  ];

  /**
   * Edit and Delete for one of the open client's positions. Shared by the
   * grouped table (All Assets) and the scoped DataTable, so the controls never
   * drop out of one view again when the other is redesigned.
   */
  const positionActions = (r: ClientPositionRow) => (
    <div className="flex items-center justify-center gap-1">
      {/* The security (name, sector, price) — every holder; the pencil beside
          it is this account's position (quantity, cost) on the ledger. */}
      {!isClientLogin &&
        securityEditButton({ symbol: r.symbol, name: r.name, lastPrice: r.lastPrice, priceFetchFailed: r.priceFetchFailed })}
      <button
        type="button"
        aria-label={`Edit ${holdingName(r.symbol, r.name)}`}
        title="Edit quantity or cost"
        onClick={(e) => {
          // Same reason as Delete below: the row itself opens the cost
          // breakdown, and the drawer must not slide in behind the editor.
          e.stopPropagation();
          setPendingEdit(r);
        }}
        className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-ink-tertiary transition-colors hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label={`Delete ${holdingName(r.symbol, r.name)}`}
        title="Delete this position"
        onClick={(e) => {
          // The row opens the cost breakdown, so without this a click on
          // Delete would also open the drawer behind the confirmation.
          e.stopPropagation();
          setPendingDelete(r);
        }}
        className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-ink-tertiary transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const clientPositionColumns: Column<ClientPositionRow>[] = [
    { key: 'srNo', header: 'Sr No', accessor: (r) => r.srNo, align: 'center', width: '64px' },
    {
      key: 'holding',
      header: 'Holding',
      accessor: (r) => holdingName(r.symbol, r.name),
      render: (r) => (
        <HoldingLabel
          symbol={r.symbol}
          name={r.name}
          suffix={needsReview({ ticker: r.symbol, company: r.name, sector: r.sector, priceFetchFailed: r.priceFetchFailed }) ? <NeedsReviewBadge /> : undefined}
          maxWidth={260}
        />
      ),
    },
    // Hidden by default: the ticker already sits under the name. Kept as a column
    // so it can still be shown, searched and exported on its own.
    { key: 'symbol', header: 'Symbol', accessor: (r) => r.symbol, defaultHidden: true },
    { key: 'quantity', header: 'Quantity', accessor: (r) => r.quantity, align: 'right', render: (r) => r.quantity.toLocaleString() },
    { key: 'averageCostBasis', header: 'Average Cost Basis', accessor: (r) => r.averageCostBasis, align: 'right', render: (r) => formatCurrency(r.averageCostBasis, currency) },
    { key: 'costBasisTotal', header: 'Cost Basis Total', accessor: (r) => r.costBasisTotal, align: 'right', render: (r) => formatCurrency(r.costBasisTotal, currency) },
    {
      key: 'lastPrice',
      header: 'Last Price',
      accessor: (r) => r.lastPrice,
      align: 'right',
      render: (r) => (
        <>
          {formatCurrency(r.lastPrice, currency)}
          {priceNote(r.pricingMode) && <div className="text-2xs text-ink-tertiary">{priceNote(r.pricingMode)}</div>}
        </>
      ),
    },
    {
      key: 'currentValue',
      header: 'Current Value',
      accessor: (r) => r.currentValue,
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.currentValue, currency)}</span>,
    },
    {
      key: 'pl',
      header: 'PL',
      accessor: (r) => r.pl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pl, currency)}
        </span>
      ),
    },
    {
      key: 'plPercent',
      header: '%PL',
      accessor: (r) => r.plPercent,
      align: 'right',
      render: (r) => <PnlPill pct={r.plPercent} />,
    },
    {
      key: 'allocPercent',
      header: allocHeader,
      accessor: (r) => r.allocPercent,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(r.allocPercent, 100)}%` }} />
          </div>
          <span className="w-12 text-right tabular-nums text-ink-secondary">{formatWeight(r.allocPercent)}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      // Chrome, not data: kept out of the column menu and the CSV export. The
      // accessor still feeds the free-text search, so it returns nothing —
      // the symbol is already searchable through its own column.
      meta: true,
      accessor: () => '',
      sortable: false,
      align: 'center',
      width: isClientLogin ? '88px' : '120px',
      render: (r) => positionActions(r),
    },
  ];

  /**
   * Reflect a completed classification into the page without a full refetch.
   *
   * The row is updated in place so it leaves the unclassified bucket
   * immediately — the drawer's own list, the sector rollup behind it and the
   * pie all read off `holdings`, so mutating that one array keeps every view
   * consistent in a single step. A background reload then reconciles with the
   * server, which also picks up any row this manager does not own.
   */
  /**
   * Re-run the automatic classifier over the book's Miscellaneous and
   * unclassified symbols, then reload so the sector table shows the result.
   * The server never touches a sector a person chose (other than
   * Miscellaneous), so this is safe to press at any time.
   */
  async function handleReclassifyUnmapped() {
    setReclassifying(true);
    try {
      const r = await classificationApi.reclassifyUnmapped(market);
      if (r.classified.length) await loadHoldings();
      const left = r.unresolved.length;
      toast({
        tone: r.classified.length ? 'success' : 'info',
        title: r.classified.length
          ? `${r.classified.length} ${r.classified.length === 1 ? 'security' : 'securities'} re-classified`
          : 'Nothing new to classify',
        description:
          r.classified
            .slice(0, 4)
            .map((c) => `${c.company || c.symbol}: ${c.to}`)
            .join(' · ') +
          (r.classified.length > 4 ? ' …' : '') +
          (left ? `${r.classified.length ? '. ' : ''}${left} still unmapped (retried weekly).` : ''),
      });
    } catch {
      toast({ tone: 'error', title: 'Re-classification failed', description: 'Please try again shortly.' });
    } finally {
      setReclassifying(false);
    }
  }

  function handleSectorAssigned(symbol: string, sector: string) {
    setHoldings((prev) =>
      prev.map((h) => (h.ticker === symbol ? { ...h, sector } : h)),
    );
    loadHoldings();
  }

  /**
   * True when the open drill-down is the unclassified bucket itself.
   *
   * The classify control is added to the table only in that case: on a real
   * sector's drawer every row already has an answer, and offering a
   * "Set sector" dropdown there would invite re-labelling by accident while
   * reading. Fixing a WRONG sector is a different job from filling a MISSING
   * one, and this drawer is the one about missing.
   */
  const inUnclassifiedDrawer =
    !!activeSector && UNCLASSIFIED_SECTOR_KEYS.has(activeSector.sector.toLowerCase());

  const sectorPositionColumns: Column<SectorPositionRow>[] = [
    { key: 'srNo', header: 'Sr No', accessor: (r) => r.srNo, align: 'center', width: '64px' },
    {
      key: 'holding',
      header: 'Holding',
      accessor: (r) => holdingName(r.symbol, r.name),
      render: (r) => <HoldingLabel symbol={r.symbol} name={r.name} maxWidth={260} />,
    },
    // Hidden by default: the ticker already sits under the name. Kept as a column
    // so it can still be shown, searched and exported on its own.
    { key: 'symbol', header: 'Symbol', accessor: (r) => r.symbol, defaultHidden: true },
    {
      key: 'clientName',
      header: 'Client',
      accessor: (r) => r.clientName,
      render: (r) => <span className="text-ink-secondary">{r.clientName}</span>,
    },
    { key: 'quantity', header: 'Quantity', accessor: (r) => r.quantity, align: 'right', render: (r) => r.quantity.toLocaleString() },
    { key: 'averageCostBasis', header: 'Average Cost Basis', accessor: (r) => r.averageCostBasis, align: 'right', render: (r) => formatCurrency(r.averageCostBasis, currency) },
    { key: 'costBasisTotal', header: 'Cost Basis Total', accessor: (r) => r.costBasisTotal, align: 'right', render: (r) => formatCurrency(r.costBasisTotal, currency) },
    {
      key: 'lastPrice',
      header: 'Last Price',
      accessor: (r) => r.lastPrice,
      align: 'right',
      render: (r) => (
        <>
          {formatCurrency(r.lastPrice, currency)}
          {priceNote(r.pricingMode) && <div className="text-2xs text-ink-tertiary">{priceNote(r.pricingMode)}</div>}
        </>
      ),
    },
    {
      key: 'currentValue',
      header: 'Current Value',
      accessor: (r) => r.currentValue,
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.currentValue, currency)}</span>,
    },
    {
      key: 'pl',
      header: 'PL',
      accessor: (r) => r.pl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pl, currency)}
        </span>
      ),
    },
    {
      key: 'plPercent',
      header: '%PL',
      accessor: (r) => r.plPercent,
      align: 'right',
      render: (r) => <PnlPill pct={r.plPercent} />,
    },
    {
      key: 'allocPercent',
      header: '%Sector',
      accessor: (r) => r.allocPercent,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(r.allocPercent, 100)}%` }} />
          </div>
          <span className="w-12 text-right tabular-nums text-ink-secondary">{formatWeight(r.allocPercent)}</span>
        </div>
      ),
    },
    // Only in the unclassified drawer — see `inUnclassifiedDrawer`.
    ...(inUnclassifiedDrawer
      ? [
          {
            key: 'assignSector',
            header: 'Set sector',
            accessor: (r: SectorPositionRow) => r.symbol,
            sortable: false,
            // Chrome, not data: a dropdown has no meaning in a CSV, and the
            // column-visibility menu should not offer to hide the control the
            // drawer exists to present.
            meta: true,
            render: (r: SectorPositionRow) => (
              <SectorAssignCell
                symbol={r.symbol}
                sectors={sectorOptions}
                holderCount={
                  holdings.filter((h) => h.ticker === r.symbol).length
                }
                onAssigned={handleSectorAssigned}
              />
            ),
          } as Column<SectorPositionRow>,
        ]
      : []),
  ];

  const symbolHolderColumns: Column<SymbolHolderRow>[] = [
    { key: 'srNo', header: 'Sr No', accessor: (r) => r.srNo, align: 'center', width: '64px' },
    {
      key: 'clientName',
      header: 'Client',
      accessor: (r) => r.clientName,
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-active text-2xs font-semibold text-white">
            {r.clientName.slice(0, 2).toUpperCase()}
          </span>
          <span className="font-semibold text-ink">{r.clientName}</span>
        </div>
      ),
    },
    { key: 'quantity', header: 'Quantity', accessor: (r) => r.quantity, align: 'right', render: (r) => r.quantity.toLocaleString() },
    { key: 'averageCostBasis', header: 'Average Cost Basis', accessor: (r) => r.averageCostBasis, align: 'right', render: (r) => formatCurrency(r.averageCostBasis, currency) },
    { key: 'costBasisTotal', header: 'Cost Basis Total', accessor: (r) => r.costBasisTotal, align: 'right', render: (r) => formatCurrency(r.costBasisTotal, currency) },
    {
      key: 'lastPrice',
      header: 'Last Price',
      accessor: (r) => r.lastPrice,
      align: 'right',
      render: (r) => (
        <>
          {formatCurrency(r.lastPrice, currency)}
          {priceNote(r.pricingMode) && <div className="text-2xs text-ink-tertiary">{priceNote(r.pricingMode)}</div>}
        </>
      ),
    },
    {
      key: 'currentValue',
      header: 'Current Value',
      accessor: (r) => r.currentValue,
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.currentValue, currency)}</span>,
    },
    {
      key: 'pl',
      header: 'PL',
      accessor: (r) => r.pl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pl, currency)}
        </span>
      ),
    },
    {
      key: 'plPercent',
      header: '%PL',
      accessor: (r) => r.plPercent,
      align: 'right',
      render: (r) => <PnlPill pct={r.plPercent} />,
    },
    {
      key: 'allocPercent',
      header: '%Portfolio',
      accessor: (r) => r.allocPercent,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(r.allocPercent, 100)}%` }} />
          </div>
          <span className="w-12 text-right tabular-nums text-ink-secondary">{formatWeight(r.allocPercent)}</span>
        </div>
      ),
    },
  ];

  /**
   * Non-holders carry no position, so the columns describe CAPACITY rather than
   * performance. The avatar is intentionally muted (surface, not brand gradient)
   * so a glance at the drawer never confuses the two tables.
   */
  const symbolNonHolderColumns: Column<SymbolNonHolderRow>[] = [
    { key: 'srNo', header: 'Sr No', accessor: (r) => r.srNo, align: 'center', width: '64px' },
    {
      key: 'clientName',
      header: 'Client',
      accessor: (r) => r.clientName,
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-3 text-2xs font-semibold text-ink-secondary">
            {r.clientName.slice(0, 2).toUpperCase()}
          </span>
          <span className="font-semibold text-ink">{r.clientName}</span>
        </div>
      ),
    },
    {
      key: 'bookValue',
      header: 'Book Value',
      accessor: (r) => r.bookValue,
      align: 'right',
      render: (r) =>
        r.bookValue > 0 ? (
          formatCurrency(r.bookValue, currency)
        ) : (
          // A genuinely empty book is a real state worth naming, not a $0 cell.
          <span className="text-ink-tertiary">No holdings</span>
        ),
    },
    {
      key: 'cashBalance',
      header: 'Available Cash',
      accessor: (r) => r.cashBalance,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.cashBalance > 0 ? 'text-ink' : 'text-ink-tertiary')}>
          {formatCurrency(r.cashBalance, currency)}
        </span>
      ),
    },
  ];

  const sectorColumns: Column<SectorRow>[] = [
    {
      key: 'sector',
      header: 'Sector',
      accessor: (r) => r.sector,
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-surface-3 text-ink-secondary">
            <Layers className="h-4 w-4" />
          </span>
          <span className="font-semibold text-ink group-hover:text-brand">{r.sector}</span>
          <ChevronRight className="h-4 w-4 text-ink-tertiary opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      ),
    },
    { key: 'positions', header: 'Positions', accessor: (r) => r.positions, align: 'center' },
    { key: 'marketValue', header: 'Value', accessor: (r) => r.marketValue, align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.marketValue, currency)}</span> },
    {
      key: 'weight',
      header: '% of Equity',
      accessor: (r) => r.weight,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-[#1B365D]" style={{ width: `${Math.min(r.weight, 100)}%` }} />
          </div>
          <span className="w-14 text-right tabular-nums text-ink-secondary">{formatWeight(r.weight)}</span>
        </div>
      ),
    },
    {
      key: 'pnl',
      header: 'P&L',
      accessor: (r) => r.pnl,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.pnl >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.pnl, currency)}
        </span>
      ),
    },
  ];

  const openSymbolSheet = (r: SymbolRow) => {
    const cost = r.totalMarketValue - r.totalPnL;
    setTearSheet({
      ticker: r.symbol,
      company: r.company,
      market,
      held: {
        owner: `${r.accounts} account${r.accounts === 1 ? '' : 's'}`,
        quantity: r.totalQuantity,
        averageCost: r.totalQuantity ? cost / r.totalQuantity : 0,
        value: r.totalMarketValue,
        pnl: r.totalPnL,
      },
      actions: [{ label: 'Holders', onClick: () => setActiveSymbol(r) }],
    });
  };

  const openPositionSheet = (r: ClientPositionRow) =>
    setTearSheet({
      ticker: r.symbol,
      company: r.name,
      market,
      held: {
        owner: r.ownerName,
        quantity: r.quantity,
        averageCost: r.averageCostBasis,
        value: r.currentValue,
        pnl: r.pl,
      },
      actions: [{ label: 'Cost breakdown', onClick: () => setActiveLotPosition(r) }],
    });

  const openFamilySheet = (p: FamilyPosition) =>
    setTearSheet({
      ticker: p.ticker,
      company: p.company,
      market,
      held: {
        owner: `${activeFamily?.familyName ?? 'the household'}, ${p.accounts} account${p.accounts === 1 ? '' : 's'}`,
        quantity: p.quantity,
        averageCost: p.averageCost,
        value: p.marketValue,
        pnl: p.unrealizedPnL,
      },
    });

  const openHoldingSheet = (h: HoldingRow) =>
    setTearSheet({
      ticker: h.ticker,
      company: h.company,
      market,
      held: {
        owner: h.client?.name ?? 'this account',
        quantity: h.quantity,
        averageCost: h.averageCost,
        value: h.quantity * h.currentPrice,
        pnl: h.quantity * (h.currentPrice - h.averageCost),
      },
    });

  const allColumns: Column<HoldingRow>[] = [
    {
      key: 'holding',
      header: 'Holding',
      accessor: (r) => holdingName(r.ticker, r.company),
      render: (r) => (
        <HoldingLabel
          symbol={r.ticker}
          name={r.company}
          suffix={needsReview(r) ? <NeedsReviewBadge /> : undefined}
          maxWidth={240}
        />
      ),
    },
    // Hidden by default: the ticker already sits under the name. Kept as a column
    // so it can still be shown, searched and exported on its own.
    { key: 'symbol', header: 'Symbol', accessor: (r) => r.ticker, defaultHidden: true },
    { key: 'client', header: 'Client', accessor: (r) => r.client?.name ?? '', render: (r) => r.client?.name ?? '—' },
    { key: 'sector', header: 'Sector', accessor: (r) => r.sector, render: (r) => <Badge tone="neutral">{r.sector}</Badge>, defaultHidden: true },
    { key: 'quantity', header: 'Qty', accessor: (r) => r.quantity, align: 'right', render: (r) => r.quantity.toLocaleString() },
    { key: 'averageCost', header: 'Avg Cost', accessor: (r) => r.averageCost, align: 'right', render: (r) => formatCurrency(r.averageCost, currency) },
    {
      key: 'currentPrice',
      header: 'Price',
      accessor: (r) => r.currentPrice,
      align: 'right',
      render: (r) => (
        <>
          {formatCurrency(r.currentPrice, currency)}
          {priceNote(r.pricingMode) && <div className="text-2xs text-ink-tertiary">{priceNote(r.pricingMode)}</div>}
        </>
      ),
    },
    { key: 'marketValue', header: 'Market Value', accessor: (r) => r.marketValue, align: 'right', render: (r) => <span className="font-semibold">{formatCurrency(r.marketValue, currency)}</span> },
    {
      key: 'unrealizedPnL',
      header: 'P&L',
      accessor: (r) => r.unrealizedPnL,
      align: 'right',
      render: (r) => (
        <span className={cn('font-semibold', r.unrealizedPnL >= 0 ? 'text-success' : 'text-danger')}>
          {formatSignedCurrency(r.unrealizedPnL, currency)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      meta: true,
      accessor: () => '',
      sortable: false,
      align: 'center',
      width: '56px',
      render: (r) =>
        securityEditButton({ symbol: r.ticker, name: r.company, lastPrice: r.currentPrice, priceFetchFailed: r.priceFetchFailed }),
    },
  ];

  /** Said on the summary while an Asset View narrows the tables but not the AUM. */
  const wholeBookNote =
    scope === 'ALL' ? undefined : `Whole portfolio, cash included. The positions listed below are ${ASSET_SCOPE_LABEL[scope].toLowerCase()} only.`;

  usePageHeading(
    {
      title: "Holdings & Allocations",
      subtitle: "Consolidated positions across every managed account",
      actions: (
        <div className="flex flex-wrap items-center gap-2">
                  <AssetScopeSelect />
                  {/* Mutual funds are held in the Indian book only. */}
                  {market === 'INDIA' && (
                    <Button
                      variant="secondary"
                      leftIcon={<Landmark className="h-4 w-4" />}
                      onClick={() => setMfImportOpen(true)}
                    >
                      Import Mutual Funds
                    </Button>
                  )}
                  {/* These end in booking trades, so a client login is not offered them. */}
                  {!isClientLogin && (
                    <Button variant="secondary" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => router.push('/imports')}>
                      Import File
                    </Button>
                  )}
                  {!isClientLogin && (
                    <Button
                      variant="secondary"
                      leftIcon={<ClipboardCheck className="h-4 w-4" />}
                      onClick={() => router.push('/reconciliation')}
                    >
                      Reconcile Holdings
                    </Button>
                  )}
                  {/* The connected broker, Zerodha, only holds Indian accounts. */}
                  {!isClientLogin && market === 'INDIA' && (
                    <Button leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => router.push('/zerodha')}>
                      Broker API Sync
                    </Button>
                  )}
                </div>
      ),
    }
  );

  return (
    <>
      <div className="space-y-6">
        {/* Tier 1: total AUM (holdings + cash) and every asset class against it.
            The one place this page states its AUM and its cash. */}
        {!totalsReady ? (
          <Card padding="md">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="mt-4 h-2.5 w-full" />
            <Skeleton className="mt-5 h-10 w-full" />
          </Card>
        ) : (
          bookAum > 0 && <AssetClassSummary values={pageClassValues} currency={currency} note={wholeBookNote} />
        )}

        {/* Equities against mutual funds. Shown once the book holds funds at
            all; a pure-equity book has nothing to split. */}
        {totalsReady && sleeves.MF.count > 0 && (
          <AssetSummaryStrip
            equityValue={sleeves.EQUITY.value}
            mfValue={sleeves.MF.value}
            aum={bookAum}
            currency={currency}
            scope={scope}
            onScope={setScope}
          />
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryTile
            icon={<TrendingUp className="h-4 w-4" />}
            label="Unrealized P&L"
            value={formatSignedCurrency(totalPnl, currency)}
            tone={totalPnl >= 0 ? 'success' : 'danger'}
            loading={loading}
          />
          <SummaryTile icon={<Briefcase className="h-4 w-4" />} label="Positions" value={String(holdings.length)} loading={loading} />
          <SummaryTile icon={<Layers className="h-4 w-4" />} label="Unique Symbols" value={String(symbolRows.length)} loading={loading} />
        </div>

        {/* View switch */}
        <div className="flex items-center justify-between">
          <Tabs
            tabs={[
              { value: 'symbols', label: 'By Symbol', count: symbolRows.length },
              ...(isClientLogin ? [] : [{ value: 'clients', label: 'By Client', count: clientRows.length }]),
              { value: 'sectors', label: 'By Sector', count: sectorRows.length },
              ...(isClientLogin ? [] : [{ value: 'all', label: 'All Positions', count: holdings.length }]),
            ]}
            value={view}
            onChange={(v) => setView(v as typeof view)}
          />
          {view === 'symbols' && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <AllocationBasisToggle value={basis} onChange={setBasis} />
              {scope === 'ALL' && <HoldingsLayoutToggle value={layout} onChange={setLayout} />}
            </div>
          )}
        </div>

        {/* Tables */}
        {view === 'symbols' && grouped && !loading && (
          <GroupedHoldingsTable
            rows={symbolRows.map(
              (r): GroupedHoldingRow => {
                const cost = r.totalMarketValue - r.totalPnL;
                return {
                  key: r.symbol,
                  symbol: r.symbol,
                  name: r.company,
                  detail: `${r.accounts} account${r.accounts === 1 ? '' : 's'}`,
                  assetClass: r.assetClass,
                  quantity: r.totalQuantity,
                  avgCost: r.totalQuantity ? cost / r.totalQuantity : 0,
                  costBasis: cost,
                  price: r.currentPrice,
                  value: r.totalMarketValue,
                  badge: needsReview({ ticker: r.symbol, ...r }) ? <NeedsReviewBadge /> : undefined,
                  priceNote: priceNote(r.pricingMode),
                };
              },
            )}
            currency={currency}
            layout="grouped"
            basis={basis}
            cash={viewCash}
            onRowClick={(key) => {
              const row = symbolRows.find((r) => r.symbol === key);
              if (row) openSymbolSheet(row);
            }}
            renderActions={
              isClientLogin
                ? undefined
                : (key) => {
                    const r = symbolRows.find((x) => x.symbol === key);
                    return r
                      ? securityEditButton({ symbol: r.symbol, name: r.company, lastPrice: r.currentPrice, priceFetchFailed: r.priceFetchFailed })
                      : null;
                  }
            }
            emptyText="Add your first position to populate holdings."
          />
        )}

        {view === 'symbols' && !(grouped && !loading) && (
          <DataTable
            columns={symbolColumns}
            data={symbolRows}
            loading={loading}
            rowKey={(r) => r.symbol}
            searchPlaceholder="Search symbols or companies…"
            onRowClick={openSymbolSheet}
            onExport={!isClientLogin && !canExportBook ? undefined : (rows) => {
              if (isClientLogin) {
                const symbols = new Set(rows.map((r) => r.symbol));
                void exportOwnHoldingsWorkbook((h) => symbols.has(h.ticker));
                return;
              }
              exportToCsv('holdings-by-symbol.csv', symbolColumns, rows);
              toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
            }}
            emptyTitle="No symbols yet"
            emptyDescription="Add your first position to populate holdings."
          />
        )}

        {view === 'clients' && (
          <div className="space-y-6">
            {/*
              Households come first, above the individual mandates they group.
              A family is the level the desk reviews at when one exists, and the
              members remain listed below — the family view is an addition to
              the account list, never a replacement for it.
            */}
            {familyRows.length > 0 && (
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4 text-ink-secondary" />
                  <h3 className="text-[13px] font-semibold text-ink">Families</h3>
                  <span className="text-2xs text-ink-tertiary">
                    Combined household positions, duplicates merged
                  </span>
                </div>
                <DataTable
                  columns={familyColumns}
                  data={familyRows}
                  loading={loading}
                  rowKey={(r) => r.familyId}
                  searchPlaceholder="Search families…"
                  onRowClick={(r) => setActiveFamily(r)}
                  onExport={!canExportBook ? undefined : (rows) => {
                    exportToCsv('holdings-by-family.csv', familyColumns, rows);
                    toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
                  }}
                />
              </div>
            )}

            <div>
              {familyRows.length > 0 && (
                <div className="mb-3 flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-ink-secondary" />
                  <h3 className="text-[13px] font-semibold text-ink">Individual Accounts</h3>
                </div>
              )}
              <DataTable
                columns={clientColumns}
                data={clientRows}
                loading={loading}
                rowKey={(r) => r.clientId}
                searchPlaceholder="Search clients…"
                onRowClick={(r) => setActiveClient(r)}
                onExport={!canExportBook ? undefined : (rows) => {
                  exportToCsv('holdings-by-client.csv', clientColumns, rows);
                  toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
                }}
              />
            </div>
          </div>
        )}

        {view === 'sectors' && (
          <>
            {/* Automatic classification for Miscellaneous and unclassified
                symbols (fund rules, then Yahoo, then NSE). Desk only: a client
                login cannot write to the securities master. */}
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-[13px] font-semibold text-ink">Equity Sector Allocation</h3>
                <p className="text-2xs text-ink-tertiary">
                  % of Equity: equities only, summing to 100%. Fixed income, commodities and cash are excluded.
                </p>
              </div>
              {!isClientLogin && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => void handleReclassifyUnmapped()}
                  loading={reclassifying}
                  disabled={reclassifying || loading}
                >
                  Re-classify Unmapped
                </Button>
              )}
            </div>
            {/* The prompt to clear the bucket, shown only while one exists.
                An unclassified wedge is not a finding about the portfolio, it
                is unfinished data entry — so it is surfaced as a task with the
                way to complete it, rather than charted as though it were a real
                allocation. It disappears the moment the queue is empty. */}
            {unclassifiedRow && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p className="text-[13px] leading-relaxed text-amber-900">
                    <span className="font-semibold">
                      {formatWeight(unclassifiedRow.weight)} of the equity sleeve has no sector
                    </span>{' '}
                    — {unclassifiedRow.positions} position
                    {unclassifiedRow.positions === 1 ? '' : 's'} worth{' '}
                    {formatCurrency(unclassifiedRow.marketValue, currency)}. Until these are
                    classified they distort every sector allocation and comparison on this
                    book.
                  </p>
                </div>
                <Button size="sm" onClick={() => setActiveSector(unclassifiedRow)}>
                  Classify now
                </Button>
              </div>
            )}
          <DataTable
            columns={sectorColumns}
            data={sectorRows}
            loading={loading}
            rowKey={(r) => r.sector}
            searchPlaceholder="Search sectors…"
            onRowClick={(r) => setActiveSector(r)}
            onExport={!isClientLogin && !canExportBook ? undefined : (rows) => {
              if (isClientLogin) {
                const sectors = new Set(rows.map((r) => r.sector));
                void exportOwnHoldingsWorkbook((h) => sectors.has(h.sector || 'Uncategorized'));
                return;
              }
              exportToCsv('holdings-by-sector.csv', sectorColumns, rows);
              toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
            }}
          />
          </>
        )}

        {view === 'all' && (
          <DataTable
            columns={allColumns}
            data={holdings}
            loading={loading}
            rowKey={(r) => r.id}
            onRowClick={openHoldingSheet}
            selectable
            searchPlaceholder="Search positions…"
            bulkActions={(rows) => (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => toast({ tone: 'warning', title: `${rows.length} positions flagged for review` })}
              >
                Flag
              </Button>
            )}
            onExport={!canExportBook ? undefined : (rows) => {
              exportToCsv('all-positions.csv', allColumns, rows);
              toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
            }}
          />
        )}
      </div>

      <StockTearSheetDrawer subject={tearSheet} onClose={() => setTearSheet(null)} />

      {/* Family drill-down — the integrated household view */}
      <Drawer
        isOpen={!!activeFamily}
        onClose={() => setActiveFamily(null)}
        title={activeFamily ? `${activeFamily.familyName} — Family Portfolio` : ''}
        description={
          activeFamily
            ? `${activeFamily.accounts} account${activeFamily.accounts === 1 ? '' : 's'} combined · ` +
              `${activeFamily.positions} unique position${activeFamily.positions === 1 ? '' : 's'}`
            : ''
        }
        width={1180}
        maximizable
      >
        {activeFamily && (
          <div className="space-y-5">
            {familyLoading && (
              <p className="py-8 text-center text-[13px] text-ink-tertiary">
                Merging the household&apos;s positions…
              </p>
            )}

            {!familyLoading && !familyAggregate && (
              <p className="py-8 text-center text-[13px] text-ink-tertiary">
                This family&apos;s combined portfolio could not be loaded.
              </p>
            )}

            {!familyLoading && familyAggregate && (
              <>
                {/* Tier 1: the household's AUM (holdings + cash) by asset class. */}
                {familyBookClasses && totalOf(familyBookClasses) > 0 && (
                  <AssetClassSummary values={familyBookClasses} currency={currency} note={wholeBookNote} />
                )}

                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <SummaryTile
                    icon={<Wallet className="h-4 w-4" />}
                    label="Cost Basis"
                    value={formatCurrency(familyAggregate.totals.costBasis, currency)}
                  />
                  <SummaryTile
                    icon={<TrendingUp className="h-4 w-4" />}
                    label="Market Value"
                    value={formatCurrency(familyAggregate.totals.marketValue, currency)}
                  />
                  <SummaryTile
                    icon={<Briefcase className="h-4 w-4" />}
                    label="Unrealized P&L"
                    value={formatSignedCurrency(familyAggregate.totals.unrealizedPnL, currency)}
                    hint={formatSignedPct(familyAggregate.totals.unrealizedPnLPercent)}
                    tone={familyAggregate.totals.unrealizedPnL >= 0 ? 'success' : 'danger'}
                  />
                  <SummaryTile
                    icon={<Layers className="h-4 w-4" />}
                    label="Unique Positions"
                    value={String(familyAggregate.totals.positionCount)}
                    // The gap between the two is the point of the merge: 18 lots
                    // across the accounts may be only 11 distinct names.
                    hint={`from ${familyAggregate.totals.lotCount} account lot${
                      familyAggregate.totals.lotCount === 1 ? '' : 's'
                    }`}
                  />
                </div>

                {/* Member accounts making up the household */}
                <Card padding="md">
                  <p className="mb-3 text-[13px] font-semibold text-ink">Member Accounts</p>
                  <div className="flex flex-wrap gap-2">
                    {familyAggregate.members.map((m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1.5 text-2xs"
                      >
                        <span className="font-medium text-ink">{m.name}</span>
                        <span className="tabular-nums text-ink-tertiary">
                          {formatCurrency(m.portfolioValue, currency)}
                        </span>
                      </span>
                    ))}
                  </div>
                </Card>

                {/* Combined sector allocation: equities only, % of Equity */}
                {familyEquitySectors.length > 0 && (
                  <Card padding="md">
                    <p className="mb-3 text-[13px] font-semibold text-ink">
                      Equity Sector Allocation
                      <span className="ml-2 text-2xs font-normal text-ink-tertiary">
                        % of Equity across the combined household portfolio
                      </span>
                    </p>
                    <div className="space-y-2.5">
                      {familyEquitySectors.map((s) => (
                        <div key={s.sector} className="flex items-center gap-3">
                          <span className="w-24 shrink-0 truncate text-2xs text-ink-secondary sm:w-40">
                            {s.sector}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
                            <div
                              className="h-full rounded-full bg-[#1B365D]"
                              style={{ width: `${Math.min(100, s.weight)}%` }}
                            />
                          </div>
                          <span className="w-16 shrink-0 text-right text-2xs tabular-nums text-ink-secondary">
                            {formatWeight(s.weight)}
                          </span>
                          <span className="w-28 shrink-0 text-right text-2xs tabular-nums text-ink-tertiary">
                            {formatCompactCurrency(s.marketValue, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* The household as it stood on a past date */}
                <div>
                  <label
                    htmlFor="family-historical-date"
                    className="block text-sm font-medium text-ink-secondary mb-2"
                  >
                    Export family holdings as of date
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="family-historical-date"
                      type="date"
                      value={familyHistoricalDate}
                      onChange={(e) => setFamilyHistoricalDate(e.target.value)}
                      max={localToday()}
                      className="flex-1 px-3 py-2 rounded-[8px] border border-border bg-surface-2 text-sm text-ink placeholder-ink-tertiary focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                    <Button
                      variant="secondary"
                      leftIcon={<Download className="h-4 w-4" />}
                      onClick={handleExportFamilyHistorical}
                      disabled={!familyHistoricalDate || loadingFamilyHistorical}
                      loading={loadingFamilyHistorical}
                    >
                      Export Historical
                    </Button>
                  </div>
                </div>

                {/* Merged positions — grouped by asset class on the whole
                    book, or the selected sleeve alone. */}
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <AllocationBasisToggle value={basis} onChange={setBasis} />
                  {scope === 'ALL' && (
                  <>
                    <HoldingsLayoutToggle value={layout} onChange={setLayout} />
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Download className="h-3.5 w-3.5" />}
                      onClick={() => void handleExportFamily(familyAggregate.positions)}
                    >
                      Export
                    </Button>
                  </>
                  )}
                </div>
                {scope === 'ALL' && (
                  <GroupedHoldingsTable
                    rows={familyAggregate.positions.map(
                      (p): GroupedHoldingRow => ({
                        key: p.ticker,
                        symbol: p.ticker,
                        name: p.company,
                        detail: `${p.accounts} account${p.accounts === 1 ? '' : 's'}`,
                        assetClass: familyClassOf(p),
                        quantity: p.quantity,
                        avgCost: p.averageCost,
                        costBasis: p.costBasis,
                        price: p.currentPrice,
                        value: p.marketValue,
                        badge: needsReview({ ...p }) ? <NeedsReviewBadge /> : undefined,
                      }),
                    )}
                    currency={currency}
                    layout={layout}
                    basis={basis}
                    cash={familyAggregate.totals.cashBalance}
                    onRowClick={(key) => {
                      const p = familyAggregate.positions.find((x) => x.ticker === key);
                      if (p) openFamilySheet(p);
                    }}
                    emptyText="No member of this family holds an open position yet."
                  />
                )}
                {scope !== 'ALL' && (
                <DataTable
                  columns={familyPositionColumns}
                  data={familyPositionsShown}
                  rowKey={(r) => r.ticker}
                  onRowClick={openFamilySheet}
                  searchPlaceholder="Search the family's positions…"
                  emptyTitle="No open positions"
                  emptyDescription="No member of this family holds an open position yet."
                  onExport={(rows) => {
                    void handleExportFamily(rows);
                  }}
                />
                )}
              </>
            )}
          </div>
        )}
      </Drawer>

      {/* Client drill-down */}
      <Drawer
        isOpen={!!activeClient}
        onClose={() => setActiveClient(null)}
        title={activeClient ? `${activeClient.clientName} — Holdings` : ''}
        description={
          activeClient
            ? `${clientPositions.length} position${clientPositions.length === 1 ? '' : 's'}`
            : ''
        }
        width={1180}
        maximizable
      >
        {activeClient && (
          <div className="space-y-5">
            {/* Tier 1: the client's AUM (holdings + cash) by asset class. */}
            {totalOf(clientClassValues) > 0 && (
              <AssetClassSummary values={clientClassValues} currency={currency} note={wholeBookNote} />
            )}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SummaryTile icon={<Wallet className="h-4 w-4" />} label="Cost Basis" value={formatCurrency(clientTotals.costBasisTotal, currency)} />
              <SummaryTile
                icon={<Briefcase className="h-4 w-4" />}
                label="Current Value"
                value={formatCurrency(clientTotals.currentValue, currency)}
              />
              <SummaryTile
                icon={<TrendingUp className="h-4 w-4" />}
                label="Unrealized P&L"
                value={formatSignedCurrency(clientTotals.pl, currency)}
                tone={clientTotals.pl >= 0 ? 'success' : 'danger'}
              />
              <SummaryTile
                icon={<Layers className="h-4 w-4" />}
                label="Return"
                value={formatSignedPct(
                  clientTotals.costBasisTotal ? (clientTotals.pl / clientTotals.costBasisTotal) * 100 : 0
                )}
                tone={clientTotals.pl >= 0 ? 'success' : 'danger'}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <label htmlFor="historical-date" className="block text-sm font-medium text-ink-secondary mb-2">
                  Export holdings as of date
                </label>
                <div className="flex gap-2">
                  <input
                    id="historical-date"
                    type="date"
                    value={historicalDate}
                    onChange={(e) => setHistoricalDate(e.target.value)}
                    max={localToday()}
                    className="flex-1 px-3 py-2 rounded-[8px] border border-border bg-surface-2 text-sm text-ink placeholder-ink-tertiary focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                  <Button
                    variant="secondary"
                    leftIcon={<Download className="h-4 w-4" />}
                    onClick={handleExportHistoricalHoldings}
                    disabled={!historicalDate || loadingHistorical}
                    loading={loadingHistorical}
                  >
                    Export Historical
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <AllocationBasisToggle value={basis} onChange={setBasis} />
              {scope === 'ALL' && (
                <>
                  <HoldingsLayoutToggle value={layout} onChange={setLayout} />
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => exportClientPositions(clientPositions)}
                  >
                    Export
                  </Button>
                </>
              )}
            </div>

            {scope === 'ALL' && (
              <GroupedHoldingsTable
                rows={clientPositions.map(
                  (r): GroupedHoldingRow => ({
                    key: r.id,
                    symbol: r.symbol,
                    name: r.name,
                    assetClass: classOf(r.symbol, r.name, r.sector),
                    quantity: r.quantity,
                    avgCost: r.averageCostBasis,
                    costBasis: r.costBasisTotal,
                    price: r.lastPrice,
                    value: r.currentValue,
                    badge: needsReview({ ticker: r.symbol, company: r.name, sector: r.sector, priceFetchFailed: r.priceFetchFailed }) ? <NeedsReviewBadge /> : undefined,
                    priceNote: priceNote(r.pricingMode),
                  }),
                )}
                currency={currency}
                layout={layout}
                basis={basis}
                cash={activeClient.cashBalance}
                onRowClick={(key) => {
                  const row = clientPositions.find((r) => r.id === key);
                  if (row) openPositionSheet(row);
                }}
                renderActions={(key) => {
                  const row = clientPositions.find((r) => r.id === key);
                  return row ? positionActions(row) : null;
                }}
                emptyText="This client has no open positions."
              />
            )}

            {scope !== 'ALL' && (
            <DataTable
              columns={clientPositionColumns}
              onRowClick={openPositionSheet}
              data={clientPositionsShown}
              rowKey={(r) => r.id}
              pageSize={20}
              searchPlaceholder="Search symbols or names…"
              onExport={(rows) => exportClientPositions(rows)}
              emptyTitle="No positions"
              emptyDescription="This client has no open positions."
            />
            )}
          </div>
        )}
      </Drawer>

      {/* Cost-basis breakdown — the lot history behind one position */}
      <Drawer
        isOpen={!!activeLotPosition}
        onClose={() => setActiveLotPosition(null)}
        title={activeLotPosition ? `${holdingName(activeLotPosition.symbol, activeLotPosition.name)} — Cost Breakdown` : ''}
        description={
          activeLotPosition
            ? `${holdingCode(activeLotPosition.symbol)} · ${activeLotPosition.ownerName}`
            : ''
        }
        width={1040}
        maximizable
      >
        {activeLotPosition && (
          <div className="space-y-5">
            {/* The aggregate as the holdings table states it. Shown above the
                lots so the two can be read against each other — that
                comparison is the point of the drawer. */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SummaryTile
                icon={<Layers className="h-4 w-4" />}
                label="Quantity Held"
                value={formatQuantity(activeLotPosition.quantity)}
                hint={`${lotTotals.buys} buy${lotTotals.buys === 1 ? '' : 's'}${
                  lotTotals.sells ? ` · ${lotTotals.sells} sell${lotTotals.sells === 1 ? '' : 's'}` : ''
                }`}
              />
              <SummaryTile
                icon={<Wallet className="h-4 w-4" />}
                label="Average Cost Basis"
                value={formatCurrency(activeLotPosition.averageCostBasis, currency)}
                hint={`${formatCurrency(activeLotPosition.costBasisTotal, currency)} total`}
              />
              <SummaryTile
                icon={<Briefcase className="h-4 w-4" />}
                label="Current Value"
                value={formatCurrency(activeLotPosition.currentValue, currency)}
                hint={`${formatCurrency(activeLotPosition.lastPrice, currency)} last price`}
              />
              <SummaryTile
                icon={<TrendingUp className="h-4 w-4" />}
                label="Unrealized P&L"
                value={formatSignedCurrency(activeLotPosition.pl, currency)}
                hint={formatSignedPct(activeLotPosition.plPercent)}
                tone={activeLotPosition.pl >= 0 ? 'success' : 'danger'}
              />
            </div>

            {/* The ledger and the position disagree. Surfaced rather than
                reconciled silently: the drawer's job is to explain a cost
                basis, and it cannot honestly do that when the fills do not
                add up to the shares on the book. */}
            {lotsDisagree && (
              <div className="flex items-start gap-3 rounded-[10px] border border-warning/40 bg-warning-soft/50 px-4 py-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" />
                <div className="text-sm text-ink-secondary">
                  <span className="font-semibold text-ink">
                    Lots don&apos;t reconcile to the position.
                  </span>{' '}
                  The ledger nets to {formatQuantity(lotTotals.netQuantity)} shares but the
                  position holds {formatQuantity(activeLotPosition.quantity)}. The breakdown
                  below is missing history — figures shown as of the recorded fills only.
                </div>
              </div>
            )}

            {lotsError ? (
              <div className="flex items-start gap-3 rounded-[10px] border border-danger/40 bg-danger-soft/50 px-4 py-3">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <div className="text-sm text-ink-secondary">{lotsError}</div>
              </div>
            ) : (
              <>
                <DataTable
                  columns={lotColumns}
                  data={lotRows}
                  loading={lotsLoading}
                  rowKey={(r) => r.id}
                  pageSize={25}
                  searchPlaceholder="Search lots…"
                  emptyTitle="No purchase history"
                  emptyDescription="This position has no recorded buys or sells. Positions created before trades were journalled carry only an average cost."
                />

                {/* Totals of what was actually transacted, kept out of the
                    table so sorting and paging cannot detach them from the
                    rows they summarise. */}
                {!lotsLoading && lotRows.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-[10px] border border-border bg-surface-2 px-4 py-3 text-sm">
                    <div>
                      <span className="text-ink-tertiary">Total invested</span>{' '}
                      <span className="font-semibold text-ink tabular-nums">
                        {formatCurrency(lotTotals.invested, currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-tertiary">Avg buy price</span>{' '}
                      <span className="font-semibold text-ink tabular-nums">
                        {formatCurrency(lotTotals.avgBuyPrice, currency)}
                      </span>
                    </div>
                    {lotTotals.sells > 0 && (
                      <div>
                        <span className="text-ink-tertiary">Sale proceeds</span>{' '}
                        <span className="font-semibold text-ink tabular-nums">
                          {formatCurrency(lotTotals.proceeds, currency)}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-ink-tertiary">Net shares</span>{' '}
                      <span className="font-semibold text-ink tabular-nums">
                        {formatQuantity(lotTotals.netQuantity)}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Drawer>

      {/* Correct the fills behind a position. Edits the ledger rather than the
          holding row, because quantity and average cost here are a summary of
          it — see the note in EditPositionModal. */}
      <EditPositionModal
        position={pendingEdit}
        currency={currency}
        onClose={() => setPendingEdit(null)}
        onSaved={loadHoldings}
      />

      {/* Correct the SECURITY — name, sector, cap/type, pricing — for every
          account holding it. The master record, not this book's position. */}
      <EditSecurityModal
        security={editingSecurity}
        currency={currency}
        onClose={() => setEditingSecurity(null)}
        onSaved={() => void reloadAfterSecurityEdit()}
      />

      {/* The pre-export check every holdings export above runs through. */}
      {hygiene.element}

      {/* Delete confirmation */}
      <Modal
        isOpen={!!pendingDelete}
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
        title="Delete this position?"
        description={
          pendingDelete
            ? `${holdingName(pendingDelete.symbol, pendingDelete.name)} · ${holdingCode(pendingDelete.symbol)}`
            : undefined
        }
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="danger"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={handleDelete}
              loading={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete position'}
            </Button>
          </div>
        }
      >
        {pendingDelete && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <ConfirmField label="Quantity" value={pendingDelete.quantity.toLocaleString()} />
              <ConfirmField label="Average Cost" value={formatCurrency(pendingDelete.averageCostBasis, currency)} />
              <ConfirmField label="Current Value" value={formatCurrency(pendingDelete.currentValue, currency)} />
              <ConfirmField
                label="Unrealized P&L"
                value={formatSignedCurrency(pendingDelete.pl, currency)}
                tone={pendingDelete.pl >= 0 ? 'success' : 'danger'}
              />
            </div>
            <p className="text-xs text-ink-tertiary">
              This removes the position from
              {activeClient ? ` ${activeClient.clientName}'s` : ' this'} account and cannot be undone. Any
              transactions already recorded against {pendingDelete.symbol} stay on the ledger — delete those from
              the Transactions page if the trade itself was wrong.
            </p>
          </div>
        )}
      </Modal>

      {/* Sector drill-down */}
      <Drawer
        isOpen={!!activeSector}
        onClose={() => setActiveSector(null)}
        title={activeSector ? `${activeSector.sector} — Positions` : ''}
        description={
          activeSector
            ? `${sectorPositions.length} position${sectorPositions.length === 1 ? '' : 's'} · ${formatCurrency(
                sectorTotals.currentValue
              , currency)} current value · ${formatWeight(activeSector.weight)} of equity`
            : ''
        }
        width={1180}
        maximizable
      >
        {activeSector && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SummaryTile icon={<Wallet className="h-4 w-4" />} label="Cost Basis" value={formatCurrency(sectorTotals.costBasisTotal, currency)} />
              <SummaryTile icon={<Briefcase className="h-4 w-4" />} label="Current Value" value={formatCurrency(sectorTotals.currentValue, currency)} />
              <SummaryTile
                icon={<TrendingUp className="h-4 w-4" />}
                label="Unrealized P&L"
                value={formatSignedCurrency(sectorTotals.pl, currency)}
                tone={sectorTotals.pl >= 0 ? 'success' : 'danger'}
              />
              <SummaryTile
                icon={<Layers className="h-4 w-4" />}
                label="Return"
                value={formatSignedPct(
                  sectorTotals.costBasisTotal ? (sectorTotals.pl / sectorTotals.costBasisTotal) * 100 : 0
                )}
                tone={sectorTotals.pl >= 0 ? 'success' : 'danger'}
              />
            </div>

            <DataTable
              columns={sectorPositionColumns}
              onRowClick={openPositionSheet}
              data={sectorPositions}
              rowKey={(r) => r.id}
              pageSize={20}
              searchPlaceholder="Search symbols, names or clients…"
              onExport={(rows) => {
                exportToCsv(`${activeSector.sector}-positions.csv`, sectorPositionColumns, rows);
                toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
              }}
              emptyTitle="No positions"
              emptyDescription="This sector has no open positions."
            />
          </div>
        )}
      </Drawer>

      {/* Symbol drill-down — which clients hold this name, and at what weight */}
      <Drawer
        isOpen={!!activeSymbol}
        onClose={() => setActiveSymbol(null)}
        title={activeSymbol ? `${holdingName(activeSymbol.symbol, activeSymbol.company)} — Holders` : ''}
        description={
          activeSymbol
            ? `${holdingCode(activeSymbol.symbol)} · ${symbolHolders.length} client${
                symbolHolders.length === 1 ? '' : 's'
              } · ${formatCurrency(symbolTotals.currentValue, currency)} current value` +
              (symbolNonHolders.length ? ` · ${symbolNonHolders.length} not holding` : '')
            : ''
        }
        width={1180}
        maximizable
      >
        {activeSymbol && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SummaryTile icon={<Wallet className="h-4 w-4" />} label="Cost Basis" value={formatCurrency(symbolTotals.costBasisTotal, currency)} />
              <SummaryTile icon={<Briefcase className="h-4 w-4" />} label="Current Value" value={formatCurrency(symbolTotals.currentValue, currency)} />
              <SummaryTile
                icon={<TrendingUp className="h-4 w-4" />}
                label="Unrealized P&L"
                value={formatSignedCurrency(symbolTotals.pl, currency)}
                tone={symbolTotals.pl >= 0 ? 'success' : 'danger'}
              />
              <SummaryTile
                icon={<Layers className="h-4 w-4" />}
                label="Return"
                value={formatSignedPct(
                  symbolTotals.costBasisTotal ? (symbolTotals.pl / symbolTotals.costBasisTotal) * 100 : 0
                )}
                tone={symbolTotals.pl >= 0 ? 'success' : 'danger'}
              />
            </div>

            <DataTable
              columns={symbolHolderColumns}
              onRowClick={(r) => setActiveLotPosition(r)}
              data={symbolHolders}
              rowKey={(r) => r.id}
              pageSize={20}
              searchPlaceholder="Search clients…"
              onExport={(rows) => {
                exportToCsv(`${activeSymbol.symbol}-holders.csv`, symbolHolderColumns, rows);
                toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
              }}
              emptyTitle="No holders"
              emptyDescription="No client holds this symbol."
            />

            {/* The complement — who is still to be deployed into this name. */}
            <div className="border-t border-line pt-5">
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Not held by
                    <span className="ml-2 text-ink-tertiary">
                      {symbolNonHolders.length} client{symbolNonHolders.length === 1 ? '' : 's'}
                    </span>
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-tertiary">
                    Clients with no position in {activeSymbol.symbol} — the deployment shortlist,
                    ordered by available cash.
                  </p>
                </div>
                {nonHolderCash > 0 && (
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-ink-tertiary">Undeployed cash</p>
                    <p className="text-sm font-semibold tabular-nums text-ink">
                      {formatCurrency(nonHolderCash, currency)}
                    </p>
                  </div>
                )}
              </div>

              <DataTable
                columns={symbolNonHolderColumns}
                data={symbolNonHolders}
                rowKey={(r) => r.id}
                pageSize={10}
                searchPlaceholder="Search clients…"
                onExport={(rows) => {
                  exportToCsv(
                    `${activeSymbol.symbol}-not-held.csv`,
                    symbolNonHolderColumns,
                    rows
                  );
                  toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
                }}
                emptyTitle={allClients.length ? 'Held by every client' : 'Client list unavailable'}
                emptyDescription={
                  allClients.length
                    ? `Every client on the book already holds ${activeSymbol.symbol}.`
                    : 'The client roster could not be loaded, so non-holders cannot be listed. Reload the page to try again.'
                }
              />
            </div>
          </div>
        )}
      </Drawer>

      <MutualFundImportModal
        isOpen={mfImportOpen}
        onClose={() => setMfImportOpen(false)}
        clients={allClients}
        onImported={loadHoldings}
      />
    </>
  );
}

function ConfirmField({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'success' | 'danger';
}) {
  return (
    <div className="rounded-[10px] border border-border bg-surface-2 px-3 py-2">
      <p className="text-xs text-ink-secondary">{label}</p>
      <p
        className={cn(
          'tabular-nums text-sm font-semibold',
          tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-ink'
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SummaryTile({
  icon,
  label,
  value,
  tone,
  hint,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: 'success' | 'danger';
  /** Optional secondary line, e.g. a share-of-assets figure under the value. */
  hint?: string;
  loading?: boolean;
}) {
  return (
    <Card padding="md" hover>
      {/* Stacked until 2xl: beside the icon, a full-precision P&L figure has too
          little room in a half-width phone tile or a fifth-width laptop one, and
          runs out of the card. */}
      <div className="flex flex-col items-start gap-2 2xl:flex-row 2xl:items-center 2xl:gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-3 text-ink-secondary">
          {icon}
        </span>
        <div className="min-w-0 max-w-full">
          <p className="text-xs font-medium text-ink-secondary">{label}</p>
          <p
            className={cn(
              'value-display whitespace-nowrap text-base font-semibold sm:text-lg',
              tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-ink'
            )}
          >
            {loading ? <Skeleton className="my-1 h-5 w-24" /> : value}
          </p>
          {hint && <p className="text-2xs text-ink-tertiary">{hint}</p>}
        </div>
      </div>
    </Card>
  );
}

function PnlPill({ pct }: { pct: number }) {
  const up = pct >= 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
        up ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
      )}
    >
      {formatSignedPct(pct)}
    </span>
  );
}

import type { ReconciliationContext } from '@/lib/reconciliation.api';

/**
 * Holdings reconciliation: Orbit360's book against a broker or depository statement.
 *
 * Everything here is pure. The page reads the uploaded file into a grid of
 * cell text (statementFile.ts) and fetches the Orbit360 side from the server
 * (reconciliation.api.ts). This module turns the grid into holdings, matches
 * them to the book, and classifies every security into one of four statuses.
 * Keeping it free of I/O means the same arithmetic drives the screen, the PDF
 * and the workbook, so the three cannot disagree.
 */

/* ── Statuses ────────────────────────────────────────────────────────────── */

export type ReconciliationStatus = 'MATCHED' | 'QTY_MISMATCH' | 'MISSING_IN_GGC' | 'MISSING_IN_DEMAT';

/** Below this, two quantities are the same holding. Fractional US lots are float64. */
export const QTY_TOLERANCE = 0.0001;

export const STATUS_LABEL: Record<ReconciliationStatus, string> = {
  MATCHED: 'Matched',
  QTY_MISMATCH: 'Qty Mismatch',
  MISSING_IN_GGC: 'Missing in Orbit360',
  MISSING_IN_DEMAT: 'Missing in Demat',
};

/* ── Column mapping ──────────────────────────────────────────────────────── */

export type StatementField = 'isin' | 'symbol' | 'name' | 'quantity' | 'avgPrice' | 'price';

export const FIELD_LABEL: Record<StatementField, string> = {
  isin: 'ISIN',
  symbol: 'Symbol / Ticker',
  name: 'Security Name',
  quantity: 'Quantity',
  avgPrice: 'Avg Price',
  price: 'Market Price',
};

/** Column indices into `StatementTable.headers`; null when the statement has no such column. */
export interface ColumnMapping {
  isin: number | null;
  symbol: number | null;
  name: number | null;
  quantity: number | null;
  avgPrice: number | null;
  price: number | null;
  /**
   * Further quantity columns summed into the holding: pledged, lock-in or
   * earmarked balances. Only filled in automatically when the quantity
   * column is a FREE balance. Those shares are still in the demat, so a free
   * balance on its own understates what the client owns.
   */
  addQuantity: number[];
}

/** Lower-cases and drops everything but letters and digits: "Qty." and "QTY" are one header. */
export const normalizeHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Header aliases per field, in priority order, already normalised. The
 * sources are the holdings exports of Zerodha (Console and Kite), HDFC Sec,
 * ICICI Direct, Angel One, the NSDL/CDSL eCAS, IBKR, Vested and Schwab.
 */
const ALIASES: Record<Exclude<StatementField, 'quantity'>, string[]> = {
  isin: ['isin', 'isincode', 'isinno', 'isinnumber', 'isinofthesecurity'],
  symbol: [
    'symbol', 'ticker', 'tradingsymbol', 'tickersymbol', 'stocksymbol', 'scripsymbol', 'nsesymbol',
    'instrument', 'scrip', 'securitysymbol', 'financialinstrument', 'stock',
  ],
  name: [
    'securityname', 'companyname', 'stockname', 'scripname', 'isinname', 'isindescription', 'securitydescription',
    'description', 'name', 'security', 'instrumentname', 'company', 'issuername',
  ],
  avgPrice: [
    'avgprice', 'averageprice', 'avgcost', 'averagecost', 'avgcostprice', 'averagecostprice', 'avgbuyprice',
    'averagebuyprice', 'buyavgprice', 'buyprice', 'costprice', 'avgrate', 'purchaseprice', 'costpershare',
    'averagecostbasis', 'avgcostpershare',
  ],
  price: [
    'ltp', 'lasttradedprice', 'cmp', 'currentmarketprice', 'marketprice', 'currentprice', 'closeprice',
    'closingprice', 'previousclosingprice', 'price', 'last', 'lastprice', 'marketrate', 'rate', 'nav',
  ],
};

/** Total-balance quantity headers, preferred over free balances. */
const QTY_TOTAL = [
  'closingbalance', 'currentbalance', 'currentbal', 'totalbalance', 'totalbal', 'totalquantity', 'totalqty',
  'netquantity', 'netqty', 'quantity', 'qty', 'position', 'shares', 'noofshares', 'numberofshares',
  'units', 'holdingqty', 'holdingquantity', 'balance', 'qtyquantity', 'balanceqty',
];
/** Free-balance quantity headers: the shares not pledged or locked. */
const QTY_FREE = [
  'freequantity', 'freeqty', 'freebalance', 'freebal', 'quantityavailable', 'availablequantity',
  'availableqty', 'availablebalance', 'dpqty', 'demateqty', 'dematqty',
];
/** Balances held in the demat beside the free one. Summed only onto a free balance. */
const QTY_ADDON = /pledge|lockin|lockedin|earmark|margin|loan|blocked|remat/;

function findColumn(normalized: string[], aliases: string[], taken: Set<number>): number | null {
  for (const alias of aliases) {
    const i = normalized.findIndex((h, idx) => h === alias && !taken.has(idx));
    if (i >= 0) return i;
  }
  return null;
}

/** Best-guess mapping for a header row. Unknown formats come back partly null for the user to fill. */
export function autoMapColumns(headers: string[]): ColumnMapping {
  const n = headers.map(normalizeHeader);
  const taken = new Set<number>();
  const take = (i: number | null) => {
    if (i !== null) taken.add(i);
    return i;
  };

  const isin = take(findColumn(n, ALIASES.isin, taken));
  let quantity = take(findColumn(n, QTY_TOTAL, taken));
  let free = false;
  if (quantity === null) {
    quantity = take(findColumn(n, QTY_FREE, taken));
    free = quantity !== null;
  }
  const avgPrice = take(findColumn(n, ALIASES.avgPrice, taken));
  const price = take(findColumn(n, ALIASES.price, taken));
  const symbol = take(findColumn(n, ALIASES.symbol, taken));
  const name = take(findColumn(n, ALIASES.name, taken));

  const addQuantity = free
    ? n
        .map((h, i) => (!taken.has(i) && QTY_ADDON.test(h) && !/value|amount|price|pct|percent/.test(h) ? i : -1))
        .filter((i) => i >= 0)
    : [];

  return { isin, symbol, name, quantity, avgPrice, price, addQuantity };
}

/** How many fields a header row maps: the header-row detector's score. */
function headerScore(row: string[]): number {
  const m = autoMapColumns(row);
  if (m.quantity === null) return 0;
  if (m.isin === null && m.symbol === null && m.name === null) return 0;
  return [m.isin, m.symbol, m.name, m.quantity, m.avgPrice, m.price].filter((x) => x !== null).length;
}

/* ── Statement table ─────────────────────────────────────────────────────── */

export interface StatementTable {
  headers: string[];
  /** Body rows, each the same length as `headers`. */
  rows: string[][];
  /** 1-based row of the header line in the file, so messages can cite file lines. */
  headerLine: number;
  /** True when the header row was found by its aliases, false when the first row was assumed. */
  detected: boolean;
  /** Set when an IBKR multi-section statement was narrowed to its positions section. */
  section?: string;
}

/**
 * IBKR's activity statement is one CSV of many sections, each line led by
 * the section name and "Header" or "Data". Only the positions section is
 * holdings. Its lot rows repeat the summary rows, so only "Summary" rows
 * are kept when the statement carries both.
 */
function extractIbkrPositions(grid: string[][]): { grid: string[][]; section: string } | null {
  const isSectioned =
    grid.filter((r) => r.length > 2 && (r[1] === 'Header' || r[1] === 'Data')).length >= Math.min(5, grid.length);
  if (!isSectioned) return null;

  const section = ['Open Positions', 'Positions', 'Mark-to-Market Performance Summary'].find((s) =>
    grid.some((r) => r[0] === s && r[1] === 'Header'),
  );
  if (!section) return null;

  const header = grid.find((r) => r[0] === section && r[1] === 'Header')!.slice(2);
  let data = grid.filter((r) => r[0] === section && r[1] === 'Data').map((r) => r.slice(2));
  const disc = header.findIndex((h) => normalizeHeader(h) === 'datadiscriminator');
  if (disc >= 0 && data.some((r) => r[disc] === 'Summary')) data = data.filter((r) => r[disc] === 'Summary');
  const asset = header.findIndex((h) => normalizeHeader(h) === 'assetcategory');
  // Stocks (and ETFs, which IBKR files under Stocks). Options and futures are not demat holdings.
  if (asset >= 0) data = data.filter((r) => /^stocks?$|^etfs?$/i.test(r[asset] ?? ''));
  return { grid: [header, ...data], section };
}

/** Finds the header row (brokers put a preamble above it) and squares the body up to it. */
export function prepareStatement(rawGrid: string[][]): StatementTable {
  const trimmed = rawGrid.map((r) => r.map((c) => (c ?? '').toString().trim()));
  const ibkr = extractIbkrPositions(trimmed);
  const grid = ibkr?.grid ?? trimmed;

  let best = -1;
  let bestScore = 0;
  const scan = Math.min(grid.length, 60);
  for (let i = 0; i < scan; i++) {
    const s = headerScore(grid[i]);
    if (s > bestScore) {
      bestScore = s;
      best = i;
    }
  }
  const detected = best >= 0;
  const headerIdx = detected ? best : grid.findIndex((r) => r.some((c) => c !== ''));
  const headerRow = grid[Math.max(0, headerIdx)] ?? [];
  const width = headerRow.length;
  const headers = headerRow.map((h, i) => h || `Column ${i + 1}`);
  const rows = grid
    .slice(Math.max(0, headerIdx) + 1)
    .filter((r) => r.some((c) => c !== ''))
    .map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''));

  return { headers, rows, headerLine: Math.max(0, headerIdx) + 1, detected, section: ibkr?.section };
}

/* ── Parsing helpers ─────────────────────────────────────────────────────── */

/**
 * A figure as a broker prints it: "1,23,456.50", "$1,234", "₹ 980.00",
 * "(12)", "12-", "1.2E+3". Dashes, "N/A" and blanks are null, never zero.
 * A missing quantity is not a holding of zero.
 */
export function parseNumber(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let s = raw.trim();
  if (!s || /^[-–—]+$/.test(s) || /^(n\/?a|nil|null|none)$/i.test(s)) return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  if (/-$/.test(s)) {
    negative = true;
    s = s.slice(0, -1);
  }
  s = s.replace(/[₹$€£,\s]|INR|USD|Rs\.?/gi, '');
  if (s.startsWith('-')) {
    negative = !negative;
    s = s.slice(1);
  }
  if (!/^\d*\.?\d+(e[+-]?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

const ISIN_RE = /^[A-Z]{2}[A-Z0-9]{9}\d$/;

export function parseIsin(raw: string | null | undefined): string | null {
  const s = (raw ?? '').trim().toUpperCase().replace(/\s/g, '');
  return ISIN_RE.test(s) ? s : null;
}

/** NSE series a broker appends to a symbol. Orbit360's own Emerge symbols carry -SM/-ST too. */
const SERIES_SUFFIX = /-(EQ|BE|BZ|SM|ST)$/;

/**
 * A ticker reduced to the form both sides share: exchange prefix and
 * suffix (.NS, .BO) gone, NSE series (-EQ, -BE, -SM…) gone, and a US share
 * class written the way Orbit360 stores it (BRK.B, BRK/B and "BRK B" all become
 * BRK-B).
 */
export function normalizeTicker(raw: string | null | undefined): string | null {
  let s = (raw ?? '').trim().toUpperCase();
  if (!s) return null;
  s = s.replace(/^(NSE|BSE|NYSE|NASDAQ|ARCA|AMEX)\s*[:\s]\s*/, '');
  s = s.replace(/\.(NS|BO|NSE|BSE)$/, '');
  s = s.replace(SERIES_SUFFIX, '');
  s = s.replace(/^([A-Z]+)[./ ]([A-Z])$/, '$1-$2');
  s = s.replace(/\s+/g, '');
  return s || null;
}

/** Statement lines that are totals or cash, not securities. */
const SUMMARY_ROW =
  /^(total|totals|grand\s*total|sub\s*-?\s*total|account\s*total|portfolio\s*total|net\s*total|cash|cash\s*&\s*cash\s*investments|cash\s*and\s*cash\s*equivalents|money\s*market|summary)\b/i;

/* ── Statement holdings ──────────────────────────────────────────────────── */

export interface StatementHolding {
  /** ISIN, else "T:" + normalised ticker, else "N:" + name. */
  key: string;
  isin: string | null;
  /** As printed on the statement. */
  rawSymbol: string | null;
  ticker: string | null;
  name: string | null;
  quantity: number;
  avgPrice: number | null;
  price: number | null;
  /** 1-based file lines this holding was summed from. */
  lines: number[];
}

export interface StatementParse {
  holdings: StatementHolding[];
  /** Body lines skipped as totals, cash, blanks or zero balances. */
  skipped: number;
  /** Lines with no identifier or no readable quantity. */
  unreadable: number[];
}

/** Reads holdings off a mapped table, merging lines for the same security (lots, two exchanges). */
export function buildStatementHoldings(table: StatementTable, mapping: ColumnMapping): StatementParse {
  const byKey = new Map<string, StatementHolding & { costSum: number; costQty: number }>();
  let skipped = 0;
  const unreadable: number[] = [];
  const cell = (row: string[], i: number | null) => (i === null ? '' : row[i] ?? '');

  table.rows.forEach((row, idx) => {
    const line = table.headerLine + 1 + idx;
    const rawSymbol = cell(row, mapping.symbol) || null;
    const name = cell(row, mapping.name) || null;
    const label = rawSymbol ?? name ?? '';
    // Only the security's own label: IBKR's first column reads "Summary" on every holding line.
    if (SUMMARY_ROW.test(label)) {
      skipped += 1;
      return;
    }

    const isin = parseIsin(cell(row, mapping.isin));
    const ticker = normalizeTicker(rawSymbol);
    let quantity = parseNumber(cell(row, mapping.quantity));
    for (const i of mapping.addQuantity) {
      const extra = parseNumber(row[i]);
      if (extra !== null && quantity !== null) quantity += extra;
    }

    if (!isin && !ticker && !name) {
      skipped += 1;
      return;
    }
    if (quantity === null) {
      unreadable.push(line);
      return;
    }
    // A closed line (zero balance) is not a holding. A short position is not one either.
    if (quantity <= QTY_TOLERANCE) {
      skipped += 1;
      return;
    }

    const key = isin ?? (ticker ? `T:${ticker}` : `N:${name!.toUpperCase()}`);
    const avg = parseNumber(cell(row, mapping.avgPrice));
    const price = parseNumber(cell(row, mapping.price));
    const cur = byKey.get(key);
    if (cur) {
      cur.quantity += quantity;
      if (avg !== null && avg > 0) {
        cur.costSum += avg * quantity;
        cur.costQty += quantity;
      }
      cur.price ??= price;
      cur.lines.push(line);
      cur.rawSymbol ??= rawSymbol;
      cur.ticker ??= ticker;
      cur.name ??= name;
    } else {
      byKey.set(key, {
        key,
        isin,
        rawSymbol,
        ticker,
        name,
        quantity,
        avgPrice: null,
        price,
        lines: [line],
        costSum: avg !== null && avg > 0 ? avg * quantity : 0,
        costQty: avg !== null && avg > 0 ? quantity : 0,
      });
    }
  });

  const holdings = [...byKey.values()].map(({ costSum, costQty, ...h }) => ({
    ...h,
    avgPrice: costQty > 0 ? costSum / costQty : null,
  }));
  return { holdings, skipped, unreadable };
}

/* ── The diff ────────────────────────────────────────────────────────────── */

export type MatchBasis = 'ISIN' | 'ISIN_SYMBOL' | 'TICKER';
export type PriceSource = 'GGC_CLOSE' | 'LIVE' | 'STATEMENT';

export interface ReconciliationRow {
  id: string;
  status: ReconciliationStatus;
  /** How the statement line was tied to the book; null when one side is missing. */
  matchedBy: MatchBasis | null;
  /** The symbol Orbit360 books under (RELIANCE.NS). Null when the statement's security could not be resolved. */
  symbol: string | null;
  displaySymbol: string;
  isin: string | null;
  company: string;
  ggcQty: number;
  dematQty: number;
  /** Demat − Orbit360: positive means Orbit360 is short of the statement. */
  diff: number;
  price: number | null;
  priceSource: PriceSource | null;
  /** diff × price; null when the security has no price anywhere. */
  valueImpact: number | null;
  statementAvgPrice: number | null;
  /** The Holdings page's own quantity for this symbol (stored Holding row), 0 when none. */
  storedQty: number;
  /** A mutual fund unit, which is booked from its own statement and not from here. */
  isMutualFund: boolean;
  lines: number[];
}

export interface ReconciliationSummary {
  total: number;
  matched: number;
  discrepancies: number;
  byStatus: Record<ReconciliationStatus, number>;
  /** Σ value impact over discrepancies: what Orbit360 would gain (+) or lose (−) by adopting the statement. */
  netUnreconciledValue: number;
  /** Σ |value impact|: the size of the gap regardless of direction. */
  grossUnreconciledValue: number;
  /** Discrepancies with no price, so missing from both value totals. */
  unpriced: number;
}

export interface ReconciliationReport {
  asOfDate: string;
  clientId: string;
  clientName: string;
  market: ReconciliationContext['market'];
  currency: string;
  rows: ReconciliationRow[];
  summary: ReconciliationSummary;
}

const STATUS_ORDER: Record<ReconciliationStatus, number> = {
  QTY_MISMATCH: 0,
  MISSING_IN_GGC: 1,
  MISSING_IN_DEMAT: 2,
  MATCHED: 3,
};

/** Pure classification of one comparison. Exported for the tests. */
export function classify(ggcQty: number, dematQty: number): ReconciliationStatus {
  if (ggcQty > QTY_TOLERANCE && dematQty <= QTY_TOLERANCE) return 'MISSING_IN_DEMAT';
  if (dematQty > QTY_TOLERANCE && ggcQty <= QTY_TOLERANCE) return 'MISSING_IN_GGC';
  return Math.abs(ggcQty - dematQty) < QTY_TOLERANCE ? 'MATCHED' : 'QTY_MISMATCH';
}

/**
 * Compares the Orbit360 book with the statement's holdings.
 *
 * Matching runs in three passes per statement line, strongest first:
 *   1. ISIN against the ISIN behind an Orbit360 position (exact).
 *   2. ISIN resolved to a symbol by the server, against Orbit360's symbols.
 *   3. Normalised ticker. Refused when both sides know an ISIN and the two
 *      differ, because a reused ticker is not the same security.
 * Several statement lines that land on one Orbit360 position are summed. A
 * statement often lists one security under two exchanges or as several lots.
 */
export function reconcile(ctx: ReconciliationContext, statement: StatementHolding[]): ReconciliationReport {
  const positions = ctx.positions.filter((p) => p.quantity > QTY_TOLERANCE);
  const byIsin = new Map<string, (typeof positions)[number]>();
  const bySymbol = new Map<string, (typeof positions)[number]>();
  const byTicker = new Map<string, (typeof positions)[number]>();
  for (const p of positions) {
    if (p.isin) byIsin.set(p.isin, p);
    bySymbol.set(p.ticker.toUpperCase(), p);
    const t = normalizeTicker(p.ticker);
    if (t && !byTicker.has(t)) byTicker.set(t, p);
  }

  const hits = new Map<string, { basis: MatchBasis; holdings: StatementHolding[] }>();
  const orphans: StatementHolding[] = [];

  for (const h of statement) {
    let pos: (typeof positions)[number] | undefined;
    let basis: MatchBasis = 'ISIN';
    if (h.isin) {
      pos = byIsin.get(h.isin);
      if (!pos) {
        const sym = ctx.symbolByIsin[h.isin];
        if (sym) {
          pos = bySymbol.get(sym.toUpperCase()) ?? byTicker.get(normalizeTicker(sym) ?? '');
          basis = 'ISIN_SYMBOL';
        }
      }
    }
    if (!pos && h.ticker) {
      const candidate = byTicker.get(h.ticker);
      if (candidate && !(h.isin && candidate.isin && h.isin !== candidate.isin)) {
        pos = candidate;
        basis = 'TICKER';
      }
    }
    if (!pos) {
      orphans.push(h);
      continue;
    }
    const hit = hits.get(pos.ticker);
    if (hit) hit.holdings.push(h);
    else hits.set(pos.ticker, { basis, holdings: [h] });
  }

  const rows: ReconciliationRow[] = [];
  const stored = (symbol: string | null) => (symbol ? ctx.storedQuantities[symbol] ?? 0 : 0);

  for (const p of positions) {
    const hit = hits.get(p.ticker);
    const dematQty = hit ? hit.holdings.reduce((s, h) => s + h.quantity, 0) : 0;
    const diff = dematQty - p.quantity;
    const statementPrice = hit?.holdings.find((h) => h.price !== null)?.price ?? null;
    // Orbit360's close for the date. A position with no price history is carried
    // at cost by the replay ('missing'). The statement's own price beats that.
    const useStatement = p.priceStatus === 'missing' && statementPrice !== null;
    const price = useStatement ? statementPrice : p.closingPrice;
    const avgs = hit?.holdings.filter((h) => h.avgPrice !== null) ?? [];
    rows.push({
      id: `ggc:${p.ticker}`,
      status: classify(p.quantity, dematQty),
      matchedBy: hit ? hit.basis : null,
      symbol: p.ticker,
      displaySymbol: p.displayTicker,
      isin: p.isin ?? hit?.holdings.find((h) => h.isin)?.isin ?? null,
      company: p.company,
      ggcQty: p.quantity,
      dematQty,
      diff,
      price,
      priceSource: useStatement ? 'STATEMENT' : 'GGC_CLOSE',
      valueImpact: Number.isFinite(price) ? diff * price : null,
      statementAvgPrice:
        avgs.length > 0
          ? avgs.reduce((s, h) => s + h.avgPrice! * h.quantity, 0) / avgs.reduce((s, h) => s + h.quantity, 0)
          : null,
      storedQty: stored(p.ticker),
      isMutualFund: false,
      lines: hit ? hit.holdings.flatMap((h) => h.lines) : [],
    });
  }

  for (const h of orphans) {
    const symbol =
      (h.isin ? ctx.symbolByIsin[h.isin] : undefined) ?? (h.ticker ? ctx.symbolByTicker[h.ticker] : undefined) ?? null;
    const quote = symbol ? ctx.quotes[symbol] : undefined;
    const live = quote?.price ?? null;
    const price = live ?? h.price;
    rows.push({
      id: `stmt:${h.key}`,
      status: 'MISSING_IN_GGC',
      matchedBy: null,
      symbol,
      displaySymbol: symbol?.replace(/\.(NS|BO)$/, '') ?? h.ticker ?? h.isin ?? h.name ?? h.key,
      isin: h.isin,
      company: h.name ?? quote?.company ?? symbol ?? '',
      ggcQty: 0,
      dematQty: h.quantity,
      diff: h.quantity,
      price,
      priceSource: live !== null ? 'LIVE' : h.price !== null ? 'STATEMENT' : null,
      valueImpact: price !== null ? h.quantity * price : null,
      statementAvgPrice: h.avgPrice,
      storedQty: stored(symbol),
      // An ETF's ISIN starts INF too, but the server knows it by its exchange symbol.
      isMutualFund: !!h.isin?.startsWith('INF') && !(symbol && /\.(NS|BO)$/.test(symbol)),
      lines: h.lines,
    });
  }

  rows.sort((a, b) => {
    const s = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (s !== 0) return s;
    if (a.status !== 'MATCHED') {
      const v = Math.abs(b.valueImpact ?? 0) - Math.abs(a.valueImpact ?? 0);
      if (v !== 0) return v;
    }
    return a.displaySymbol.localeCompare(b.displaySymbol);
  });

  return {
    asOfDate: ctx.asOfDate,
    clientId: ctx.clientId,
    clientName: ctx.clientName,
    market: ctx.market,
    currency: ctx.currency,
    rows,
    summary: summarize(rows),
  };
}

export function summarize(rows: ReconciliationRow[]): ReconciliationSummary {
  const byStatus: Record<ReconciliationStatus, number> = {
    MATCHED: 0,
    QTY_MISMATCH: 0,
    MISSING_IN_GGC: 0,
    MISSING_IN_DEMAT: 0,
  };
  let net = 0;
  let gross = 0;
  let unpriced = 0;
  for (const r of rows) {
    byStatus[r.status] += 1;
    if (r.status === 'MATCHED') continue;
    if (r.valueImpact === null) {
      unpriced += 1;
      continue;
    }
    net += r.valueImpact;
    gross += Math.abs(r.valueImpact);
  }
  return {
    total: rows.length,
    matched: byStatus.MATCHED,
    discrepancies: rows.length - byStatus.MATCHED,
    byStatus,
    netUnreconciledValue: net,
    grossUnreconciledValue: gross,
    unpriced,
  };
}

/* ── Fix hints ───────────────────────────────────────────────────────────── */

/**
 * A ratio between the two quantities that points to an unrecorded corporate
 * action rather than a missing trade, e.g. demat = 2 × Orbit360 after a 1:1 bonus
 * or a 2-for-1 split. Null when the gap looks like an ordinary trade.
 */
export function corporateActionHint(ggcQty: number, dematQty: number): string | null {
  if (ggcQty <= QTY_TOLERANCE || dematQty <= QTY_TOLERANCE) return null;
  const ratio = dematQty / ggcQty;
  const near = (x: number) => Math.abs(ratio - x) < 0.002;
  for (const k of [2, 3, 4, 5, 10]) {
    if (near(k)) {
      return `The demat holds exactly ${k}× Orbit360's quantity. That fits an unrecorded ${k}-for-1 split or a ${k - 1}:1 bonus issue. Apply it from the Corporate Actions Hub, so every client who held it gets it.`;
    }
  }
  for (const [a, b] of [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 4]] as const) {
    if (near(1 + a / b)) {
      return `The demat holds ${(ratio).toFixed(4)}× Orbit360's quantity. That fits an unrecorded ${a}:${b} bonus issue (${a} new share for every ${b} held). Apply it from the Corporate Actions Hub.`;
    }
  }
  if (ratio < 1) {
    for (const k of [2, 5, 10]) {
      if (near(1 / k)) {
        return `The demat holds 1/${k} of Orbit360's quantity. That fits an unrecorded 1-for-${k} reverse split. Apply it from the Corporate Actions Hub rather than as a sale.`;
      }
    }
  }
  return null;
}

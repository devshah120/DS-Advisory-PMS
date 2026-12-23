/**
 * Market scope — the frontend half of the API's common/market-scope.ts.
 *
 * The two files are deliberately kept in sync by hand rather than shared through
 * a package: this one carries only what the UI needs to render (label, flag,
 * currency, locale), and the server stays authoritative for which symbols and
 * indices belong to a book.
 */

export type Market = 'US' | 'INDIA';

export const DEFAULT_MARKET: Market = 'US';

/**
 * Where the selected book is persisted, so a reload doesn't snap back to the US.
 *
 * The 'atlas:' prefix is a leftover from the interim product name and is kept
 * deliberately: it is a key already written into every user's browser, so
 * renaming it would silently discard their saved market and snap the whole desk
 * back to the US book on next load. Never displayed anywhere.
 */
export const MARKET_STORAGE_KEY = 'atlas:market';

export interface MarketMeta {
  code: Market;
  label: string;
  /** Short form for the header button, where horizontal space is tight. */
  shortLabel: string;
  /**
   * Kept for non-visual uses (report titles, exported filenames) only.
   *
   * Do NOT render this in the UI: it is a regional indicator pair, and Windows
   * has no font that composes one into a flag, so Chrome and Edge there draw the
   * bare letters "US"/"IN" instead. Use <FlagIcon market={code} />, which draws
   * the flag as SVG and looks the same everywhere.
   */
  flag: string;
  currency: string;
  /**
   * Intl locale used for BOTH currency and plain number formatting.
   *
   * 'en-IN' is what produces the Indian digit grouping (1,25,00,000 rather than
   * 12,500,000) — the lakh/crore convention every Indian client statement uses.
   * Getting this wrong doesn't just look foreign, it makes figures genuinely
   * hard to read at a glance for the audience they are for.
   */
  locale: string;
}

export const MARKET_META: Record<Market, MarketMeta> = {
  US: {
    code: 'US',
    label: 'United States',
    shortLabel: 'US',
    flag: '🇺🇸',
    currency: 'USD',
    locale: 'en-US',
  },
  INDIA: {
    code: 'INDIA',
    label: 'India',
    shortLabel: 'India',
    flag: '🇮🇳',
    currency: 'INR',
    locale: 'en-IN',
  },
};

export const ALL_MARKETS: Market[] = ['US', 'INDIA'];

/**
 * Benchmarks offerable per book, mirroring `benchmarksFor(market)` on the API
 * (the strip's indices plus the book's extra benchmarks). The server rejects a
 * code outside the mandate's book, so this list and that one must agree.
 *
 * The client form used to take the benchmark as free text, which is how rows
 * reading "qaa" and "aaaaaaaaaaaa" reached the database. That column cannot be
 * joined to a price series at all (see the note in schema.prisma), so a typo
 * there silently left the client with no usable benchmark and the analytics
 * fell through to the market default. Offering the real, seeded codes makes the
 * stored value meaningful.
 *
 * `code` matches the seeded Benchmark.code, so the value stored here is exactly
 * what `resolveBenchmark` looks up.
 */
export const MARKET_BENCHMARKS: Record<Market, ReadonlyArray<{ code: string; label: string }>> = {
  US: [
    { code: 'SP500', label: 'S&P 500' },
    { code: 'NASDAQ', label: 'Nasdaq' },
    { code: 'DOWJONES', label: 'Dow Jones' },
    { code: 'RUSSELL2000', label: 'Russell 2000' },
  ],
  INDIA: [
    { code: 'NIFTY50', label: 'Nifty 50' },
    { code: 'NIFTY500', label: 'Nifty 500' },
    { code: 'SENSEX', label: 'Sensex' },
    { code: 'BANKNIFTY', label: 'Nifty Bank' },
    { code: 'NIFTYMIDCAP', label: 'Nifty Midcap 50' },
    // The S&P 500 converted to rupees day by day (^GSPC × USDINR), so a rupee
    // portfolio with US exposure is compared like for like.
    { code: 'SP500_INR', label: 'S&P 500 (in INR)' },
  ],
};

/** The benchmark a new mandate in this book gets by default. */
export const DEFAULT_BENCHMARK: Record<Market, string> = {
  US: 'SP500',
  INDIA: 'NIFTY50',
};

export function parseMarket(value: unknown): Market {
  if (typeof value !== 'string') return DEFAULT_MARKET;
  const upper = value.trim().toUpperCase();
  return (ALL_MARKETS as string[]).includes(upper) ? (upper as Market) : DEFAULT_MARKET;
}

/** Strips the exchange suffix for display — 'RELIANCE.NS' reads as 'RELIANCE'. */
export function displayTicker(symbol: string): string {
  const s = (symbol ?? '').trim().toUpperCase();
  for (const suffix of ['.NS', '.BO']) {
    if (s.endsWith(suffix)) return s.slice(0, -suffix.length);
  }
  return s;
}

// ── Global Consolidated view ──────────────────────────────────────────────

/**
 * The header's third option: both books at once, converted into one base
 * currency at the USD/INR spot rate. It is a VIEW, not a third Market: the
 * API turns an unknown `?market=` into US, so a page that sent "GLOBAL" as a
 * market would silently show the US book. Pages that support Global call the
 * /consolidated endpoints instead; every other book-scoped page asks for a book.
 */
export type BaseCurrency = 'INR' | 'USD';
export const BASE_CURRENCIES: BaseCurrency[] = ['INR', 'USD'];
export const DEFAULT_BASE_CURRENCY: BaseCurrency = 'INR';

/** localStorage: 'book' or 'global', and the Global view's base currency. */
export const VIEW_STORAGE_KEY = 'atlas:view';
export const BASE_CURRENCY_STORAGE_KEY = 'atlas:base-currency';

export function parseBaseCurrency(value: unknown): BaseCurrency {
  return value === 'USD' || value === 'INR' ? value : DEFAULT_BASE_CURRENCY;
}

/** The book whose calendar and benchmarks a base-currency figure is reported on. */
export function baseMarketFor(base: BaseCurrency): Market {
  return base === 'INR' ? 'INDIA' : 'US';
}

/** Pages that show both books in the Global view. */
export const GLOBAL_ROUTES = ['/dashboard', '/holdings', '/performance'];

/**
 * Pages about one book that have no Global form yet. While Global is
 * selected they show a "choose a book" screen instead of quietly loading one
 * book. Pages not listed (settings, users, subscription) are not
 * about a book and are unaffected.
 */
export const BOOK_ONLY_ROUTES = [
  '/clients',
  '/events',
  '/imports',
  '/market-scanner',
  '/news',
  '/reconciliation',
  '/reports',
  '/symbols',
  '/transactions',
  '/watchlist',
  '/zerodha',
];

export function isBookOnlyRoute(pathname: string): boolean {
  return BOOK_ONLY_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

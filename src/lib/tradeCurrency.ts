/**
 * The arithmetic of a trade made in a currency other than the book's.
 *
 * Two rates, two jobs. The TRADE-DATE rate turns what was paid (or received)
 * into the book's currency and never moves again; the SPOT rate values the
 * position today. Every figure here is either wholly native or wholly in the
 * book's currency. Subtracting one from the other is the bug this replaced.
 */

/** Currencies the dropdown offers. The API validates the same set (common/trade-currency.ts). */
export const TRADE_CURRENCIES = [
  'USD', 'INR', 'EUR', 'GBP', 'JPY', 'CHF', 'HKD', 'SGD', 'CAD', 'AUD', 'NZD',
  'KRW', 'CNY', 'TWD', 'SEK', 'DKK', 'NOK', 'ZAR', 'ILS',
] as const;

/**
 * Fallback for when the lookup itself is unavailable; a successful lookup
 * always carries the currency. Mirrors the API's common/exchange-suffix.ts.
 */
const SUFFIX_CURRENCY: Record<string, string> = {
  T: 'JPY', L: 'GBP',
  PA: 'EUR', DE: 'EUR', F: 'EUR', AS: 'EUR', MI: 'EUR', MC: 'EUR', BR: 'EUR', VI: 'EUR', LS: 'EUR', HE: 'EUR', IR: 'EUR',
  SW: 'CHF', HK: 'HKD', SI: 'SGD', TO: 'CAD', V: 'CAD', AX: 'AUD', KS: 'KRW', KQ: 'KRW',
  ST: 'SEK', CO: 'DKK', OL: 'NOK', NZ: 'NZD', TW: 'TWD', TWO: 'TWD', SS: 'CNY', SZ: 'CNY', JO: 'ZAR', TA: 'ILS',
  NS: 'INR', BO: 'INR',
};

/** The currency a typed ticker's suffix implies; null when it implies none. */
export function currencyFromSuffix(ticker: string): string | null {
  const s = ticker.trim().toUpperCase();
  const dot = s.lastIndexOf('.');
  return dot > 0 ? SUFFIX_CURRENCY[s.slice(dot + 1)] ?? null : null;
}

/** Which side of a pair is quoted first, the way a broker prints it: EUR/USD, USD/JPY. */
const QUOTE_ORDER = [
  'EUR', 'GBP', 'AUD', 'NZD', 'USD', 'CHF', 'CAD', 'SGD', 'ILS', 'CNY', 'HKD', 'DKK', 'NOK', 'SEK', 'ZAR', 'TWD', 'INR', 'JPY', 'KRW',
];

export interface FxPair {
  /** 'USD/JPY' */
  label: string;
  /** The currency there is one of, and the currency the rate counts. */
  one: string;
  counts: string;
}

export function fxPair(trade: string, book: string): FxPair {
  const tradeFirst = QUOTE_ORDER.indexOf(trade) < QUOTE_ORDER.indexOf(book);
  const [one, counts] = tradeFirst ? [trade, book] : [book, trade];
  return { label: `${one}/${counts}`, one, counts };
}

/** A rate as printed ('161.77' for USD/JPY) to book currency per one unit traded, and back: it is its own inverse. */
export function flipRate(rate: number, pair: FxPair, trade: string): number {
  if (!(rate > 0)) return 0;
  return pair.one === trade ? rate : 1 / rate;
}

/** Enough figures to be exact on a statement without printing a float's tail. */
export function formatRate(rate: number): string {
  if (!(rate > 0)) return '—';
  return String(Number(rate.toFixed(rate >= 20 ? 2 : rate >= 1 ? 4 : 6)));
}

/** The auto-filled value of the rate box: as quoted, to more places than are displayed. */
export function rateInput(rate: number): string {
  return rate > 0 ? String(Number(rate.toPrecision(8))) : '';
}

/**
 * A typed rate this far from the market's is a slip (usually the pair the
 * wrong way up), not a broker's spread.
 */
export function rateLooksWrong(typed: number, market: number | null): boolean {
  if (!(typed > 0) || !market) return false;
  const ratio = typed / market;
  return ratio > 1.5 || ratio < 1 / 1.5;
}

export interface BuyLeg {
  marketValue: number;
  cost: number;
  pnl: number;
  pct: number;
}

function leg(marketValue: number, cost: number): BuyLeg {
  const pnl = marketValue - cost;
  return { marketValue, cost, pnl, pct: cost ? (pnl / cost) * 100 : 0 };
}

/** A buy valued twice: in its own currency, and in the book's. `base` is null until both rates are known. */
export function previewBuy(input: {
  quantity: number;
  price: number;
  amountNative: number;
  /** Book currency per one unit traded. */
  tradeRate: number;
  spotRate: number;
}): { native: BuyLeg; base: BuyLeg | null } {
  const { quantity, price, amountNative, tradeRate, spotRate } = input;
  return {
    native: leg(quantity * price, amountNative),
    base: tradeRate > 0 && spotRate > 0 ? leg(quantity * price * spotRate, amountNative * tradeRate) : null,
  };
}

export interface SellLeg {
  proceeds: number;
  salePrice: number;
  costOfSold: number;
  basisPerShare: number;
  realized: number;
  pct: number;
  remainingValue: number;
  remainingUnrealized: number;
}

/**
 * One side of a sell. Proceeds use the sale's own rate, the basis is what the
 * lot already carries, and what is left is marked at spot, so the caller passes
 * each figure already in the leg's currency.
 */
export function previewSell(input: {
  quantity: number;
  proceeds: number;
  price: number;
  basisPerShare: number;
  held: number;
}): SellLeg {
  const { quantity, proceeds, price, basisPerShare, held } = input;
  const costOfSold = basisPerShare * quantity;
  const realized = proceeds - costOfSold;
  const remaining = Math.max(held - quantity, 0);
  return {
    proceeds,
    salePrice: quantity > 0 ? proceeds / quantity : 0,
    costOfSold,
    basisPerShare,
    realized,
    pct: costOfSold ? (realized / costOfSold) * 100 : 0,
    remainingValue: remaining * price,
    remainingUnrealized: remaining * (price - basisPerShare),
  };
}

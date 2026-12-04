import { isMutualFundSymbol } from '@/lib/asset-class';
import type { Market } from '@/lib/market-scope';

/**
 * Held symbol → TradingView symbol.
 *
 * Indian names go through the BSE: NSE does not license its data to the free
 * embeds, which then render "only available on TradingView" instead of a chart.
 */

/** Series tags a broker or Yahoo appends to the NSE symbol: RELIANCE-EQ, AIMTRON-SM. */
const SERIES = /-(EQ|BE|BZ)$/;
/** NSE Emerge (SME) series. These companies list on NSE alone. */
const EMERGE = /-(SM|ST)$/;

/**
 * Held names with no BSE listing and no Emerge suffix to say so (checked
 * against TradingView's symbol list, 4 Dec 2026). Add to this when a tear-sheet
 * reports an invalid symbol.
 */
const NOT_ON_BSE = new Set(['KNACKPACK', 'VIVIANA']);

/** Yahoo's exchange names → TradingView's prefix. */
const US_EXCHANGE: Array<[RegExp, string]> = [
  [/^nasdaq/i, 'NASDAQ'],
  [/arca|amex|nyse american/i, 'AMEX'],
  [/^nyse/i, 'NYSE'],
  [/cboe|bats/i, 'CBOE'],
];

/**
 * The symbol to hand a TradingView widget, or null when none would be right:
 * mutual funds (held by ISIN) and names not on BSE. Callers show the in-house
 * price history for those.
 *
 * A US symbol needs its exchange ("NasdaqGS", "NYSEArca") and is null without
 * one. Bare, TradingView searches the world: CRC opens Central Retail in
 * Bangkok, not California Resources. Pass the exchange from `/market/lookup`,
 * not the one stored on a holding, which goes stale when a company moves (GM is
 * stored as NYSE and trades on Nasdaq).
 */
export function toTradingViewSymbol(
  ticker: string | null | undefined,
  market: Market,
  exchange?: string | null,
): string | null {
  const symbol = (ticker ?? '').trim().toUpperCase();
  if (!symbol || isMutualFundSymbol(symbol)) return null;

  const suffixed = /\.(NS|BO)$/.test(symbol);
  if (suffixed || market === 'INDIA') {
    const base = symbol.replace(/\.(NS|BO)$/, '');
    if (EMERGE.test(base)) return null;
    const name = base.replace(SERIES, '');
    if (!name || (!symbol.endsWith('.BO') && NOT_ON_BSE.has(name))) return null;
    // TradingView writes M&M as M_M and BAJAJ-AUTO as BAJAJ_AUTO.
    return `BSE:${name.replace(/[&-]/g, '_')}`;
  }

  // Drop an exchange suffix; a class share (Yahoo's HEI-A, BRK-B) keeps its
  // letter, which TradingView writes with a dot.
  const name = symbol.replace(/\.(US|OQ|O|N|K)$/, '').replace(/-([A-Z])$/, '.$1');
  const prefix = exchange && US_EXCHANGE.find(([re]) => re.test(exchange.trim()))?.[1];
  return prefix ? `${prefix}:${name}` : null;
}

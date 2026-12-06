/**
 * Asset class of a held symbol, and the Asset View (All / Equities / Mutual
 * Funds) the Holdings, Performance and Reports pages are scoped by.
 *
 * Mirrors the API's common/asset-class.ts. A mutual fund is held under its
 * ISIN, so an `INF…` symbol is a fund and anything else (stocks, exchange-
 * traded funds) is on the Equities side — the split an Indian CAS and MProfit
 * both draw.
 */

export type AssetSleeve = 'EQUITY' | 'MF';
export type AssetScope = 'ALL' | AssetSleeve;

export const ASSET_SCOPE_STORAGE_KEY = 'atlas:asset-scope';

export const ASSET_SCOPES: readonly AssetScope[] = ['ALL', 'EQUITY', 'MF'];

/** As the dropdown reads. */
export const ASSET_SCOPE_OPTION: Record<AssetScope, string> = {
  ALL: 'All Assets (Cumulative)',
  EQUITY: 'Equities Only',
  MF: 'Mutual Funds Only',
};

/** As a report title or a section heading reads. */
export const ASSET_SCOPE_LABEL: Record<AssetScope, string> = {
  ALL: 'All Assets',
  EQUITY: 'Equities',
  MF: 'Mutual Funds',
};

export const SLEEVE_LABEL: Record<AssetSleeve, string> = { EQUITY: 'Equities', MF: 'Mutual Funds' };
export const SLEEVE_PILL: Record<AssetSleeve, string> = { EQUITY: 'EQ', MF: 'MF' };

const MF_ISIN = /^INF[A-Z0-9]{9}$/;

export function isMutualFundSymbol(symbol: string | null | undefined): boolean {
  return !!symbol && MF_ISIN.test(symbol.trim().toUpperCase());
}

export function sleeveOf(symbol: string): AssetSleeve {
  return isMutualFundSymbol(symbol) ? 'MF' : 'EQUITY';
}

/**
 * What a reader should see for a holding: the ticker, or for a fund its scheme
 * name ("Parag Parikh Flexi Cap Fund Direct Growth"), since a fund's symbol is
 * an ISIN. The plan and option stay in: they are different funds with
 * different NAVs.
 */
export function holdingLabel(symbol: string, name?: string | null): string {
  if (!name || !isMutualFundSymbol(symbol)) return symbol;
  return name
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(plan|option)\b/gi, ' ')
    .replace(/\s*[-–—]+\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The headline a holding is shown under on screen: the company ("Senores
 * Pharmaceuticals Ltd."), or a fund's scheme name. Falls back to the ticker,
 * without its exchange suffix, only when no name is known.
 *
 * Used on screen (HoldingLabel), in PDFs (pdfChrome's holdingCell) and in
 * workbooks (excelFont's holdingRichText): the name leads and the ticker sits
 * small beneath it (`holdingCode`).
 */
export function holdingName(symbol: string, name?: string | null): string {
  if (isMutualFundSymbol(symbol)) return holdingLabel(symbol, name);
  const n = (name ?? '').trim();
  return n && n.toUpperCase() !== symbol.toUpperCase() ? n : shortTicker(symbol);
}

/** The small line under a holding's name: the ticker sans ".NS"/".BO", or a fund's ISIN. */
export function holdingCode(symbol: string): string {
  return isMutualFundSymbol(symbol) ? symbol : shortTicker(symbol);
}

/** Same rule as market-scope's displayTicker, kept here so this module imports nothing. */
function shortTicker(symbol: string): string {
  const s = (symbol ?? '').trim().toUpperCase();
  for (const suffix of ['.NS', '.BO']) {
    if (s.endsWith(suffix)) return s.slice(0, -suffix.length);
  }
  return s;
}

/** A row with no symbol (fees) belongs to the whole book only. */
export function inAssetScope(symbol: string | null | undefined, scope: AssetScope): boolean {
  if (scope === 'ALL') return true;
  if (!symbol) return false;
  return sleeveOf(symbol) === scope;
}

export function parseAssetScope(value: unknown): AssetScope {
  return value === 'EQUITY' || value === 'MF' ? value : 'ALL';
}

/** The `?scope=` query parameter, omitted for the whole book. */
export function scopeParams(scope: AssetScope | undefined): { scope?: string } {
  return scope && scope !== 'ALL' ? { scope: scope.toLowerCase() } : {};
}

/**
 * The positions of one sleeve, re-weighted against that sleeve's own value,
 * with the totals that depend on them recomputed. 'ALL' returns the input.
 * Cash belongs to the whole book, so a sleeve carries none.
 */
export function scopePositions<
  P extends { ticker: string; marketValue: number; costBasisTotal?: number; weight?: number },
>(positions: P[], scope: AssetScope): P[] {
  if (scope === 'ALL') return positions;
  const inScope = positions.filter((p) => inAssetScope(p.ticker, scope));
  const total = inScope.reduce((s, p) => s + p.marketValue, 0);
  return inScope.map((p) => ({ ...p, weight: total > 0 ? p.marketValue / total : 0 }));
}

export interface SleeveTotals {
  value: number;
  cost: number;
  pnl: number;
  count: number;
}

/** Value, cost and P&L per sleeve, for the summary strip and subtotal rows. */
export function sleeveTotals<T>(
  rows: T[],
  pick: (row: T) => { ticker: string; value: number; cost: number },
): Record<AssetSleeve, SleeveTotals> {
  const out: Record<AssetSleeve, SleeveTotals> = {
    EQUITY: { value: 0, cost: 0, pnl: 0, count: 0 },
    MF: { value: 0, cost: 0, pnl: 0, count: 0 },
  };
  for (const row of rows) {
    const { ticker, value, cost } = pick(row);
    const t = out[sleeveOf(ticker)];
    t.value += value;
    t.cost += cost;
    t.pnl += value - cost;
    t.count += 1;
  }
  return out;
}

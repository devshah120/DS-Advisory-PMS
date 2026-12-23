import type { ReconciliationContext } from '@/lib/reconciliation.api';
import type { PreviewRow } from '@/lib/universal-import.api';
import { isMutualFundSymbol } from '@/lib/asset-class';
import {
  corporateActionHint,
  normalizeTicker,
  reconcile,
  type ReconciliationStatus,
  type StatementHolding,
} from '@/services/reconciliationEngine';
import type { NormalizedRow } from './types';

/**
 * A holdings snapshot against one client's book. The comparison is the
 * reconciliation engine's own; this file only feeds it the rows of the upload
 * and turns each difference into the one trade that would close it.
 */

export type SnapshotStatus = 'UNCHANGED' | 'CHANGED' | 'NEW' | 'MISSING';

const STATUS: Record<ReconciliationStatus, SnapshotStatus> = {
  MATCHED: 'UNCHANGED',
  QTY_MISMATCH: 'CHANGED',
  MISSING_IN_GGC: 'NEW',
  MISSING_IN_DEMAT: 'MISSING',
};

/** Where every Orbit360 book opens. An empty book takes its positions on this date. */
export const OPENING_DATE = '2026-06-30';
/** The first day a trade counts as made after that opening. */
export const FIRST_TRADE_DATE = '2026-07-01';

export interface SnapshotLine {
  id: string;
  clientId: string;
  status: SnapshotStatus;
  symbol: string | null;
  isin: string | null;
  company: string;
  bookQty: number;
  fileQty: number;
  /** The trade that brings the book to the file. Null when they agree. */
  side: 'BUY' | 'SELL' | null;
  quantity: number;
  /** Per unit, for the user to accept or correct. */
  price: number | null;
  priceNote: string | null;
  date: string;
  /** Ticked when the preview opens. */
  include: boolean;
  bookable: boolean;
  reason: string | null;
  /** 1-based file lines behind this holding. */
  lines: number[];
}

export interface SnapshotComparison {
  lines: SnapshotLine[];
  /** Rows of the file that no comparison can use: another currency, no client. */
  notCompared: Array<{ row: NormalizedRow; reason: string }>;
  /** Positions left out of Missing because the file holds only the other asset class. */
  hiddenFunds: number;
  hiddenShares: number;
}

/** One client's rows, with the lots and exchanges of a security summed. */
export function statementHoldings(rows: Array<{ row: NormalizedRow; seen: PreviewRow }>): StatementHolding[] {
  const byKey = new Map<string, StatementHolding & { cost: number; costQty: number }>();
  for (const { row, seen } of rows) {
    const key = seen.symbol ?? seen.isin ?? seen.securityKey ?? row.key;
    const quantity = row.quantity ?? 0;
    const h = byKey.get(key) ?? {
      key,
      isin: seen.isin,
      rawSymbol: row.rawSymbol,
      ticker: normalizeTicker(seen.symbol ?? row.symbol),
      name: seen.company ?? row.name,
      quantity: 0,
      avgPrice: null,
      price: row.ltp,
      lines: [],
      cost: 0,
      costQty: 0,
    };
    h.quantity += quantity;
    if (row.avgCost) {
      h.cost += row.avgCost * quantity;
      h.costQty += quantity;
    }
    h.price ??= row.ltp;
    h.isin ??= seen.isin;
    h.lines.push(row.line);
    byKey.set(key, h);
  }
  return [...byKey.values()].map(({ cost, costQty, ...h }) => ({ ...h, avgPrice: costQty > 0 ? cost / costQty : null }));
}

export function compareSnapshot(
  ctx: ReconciliationContext,
  rows: Array<{ row: NormalizedRow; seen: PreviewRow }>,
  opts: { emptyBook: boolean; asOf: string },
): SnapshotComparison {
  const usable = rows.filter(({ seen }) => seen.status !== 'NOT_BOOKED' && seen.status !== 'NO_CLIENT');
  const notCompared = rows
    .filter((r) => !usable.includes(r))
    .map(({ row, seen }) => ({ row, reason: seen.reason ?? 'Not compared' }));
  const holdings = statementHoldings(usable);

  // The preview has already resolved each security, BSE holdings included, so
  // the engine is given those answers rather than resolving them again.
  const symbolByIsin = { ...ctx.symbolByIsin };
  const symbolByTicker = { ...ctx.symbolByTicker };
  const firstLook = new Map<number, PreviewRow>();
  for (const { row, seen } of usable) {
    firstLook.set(row.line, seen);
    if (!seen.symbol) continue;
    if (seen.isin) symbolByIsin[seen.isin] = seen.symbol;
    const t = normalizeTicker(seen.symbol);
    if (t) symbolByTicker[t] = seen.symbol;
  }
  const report = reconcile({ ...ctx, symbolByIsin, symbolByTicker }, holdings);

  // A fund statement says nothing about shares, and a demat file nothing about funds.
  const hasFunds = usable.some(({ row, seen }) => row.isFund || isMutualFundSymbol(seen.symbol));
  const hasShares = usable.some(({ row, seen }) => !row.isFund && !isMutualFundSymbol(seen.symbol));
  let hiddenFunds = 0;
  let hiddenShares = 0;

  const lines: SnapshotLine[] = [];
  report.rows.forEach((r) => {
    const status = STATUS[r.status];
    if (status === 'MISSING') {
      const fund = isMutualFundSymbol(r.symbol);
      if (fund && !hasFunds) {
        hiddenFunds += 1;
        return;
      }
      if (!fund && !hasShares) {
        hiddenShares += 1;
        return;
      }
    }

    const flagged = r.lines.map((l) => firstLook.get(l)).find((s) => s && s.status !== 'NEW');
    let price: number | null;
    let priceNote: string | null = null;
    if (status === 'NEW') {
      price = r.statementAvgPrice ?? r.price;
      if (r.statementAvgPrice !== null) priceNote = 'Average cost in the file';
      else if (price !== null) priceNote = 'No average cost in the file. This is the market price, so the gain to date would read as zero.';
    } else {
      price = r.price;
      if (status !== 'UNCHANGED' && price !== null) {
        priceNote = r.priceSource === 'STATEMENT' ? 'Price in the file. Enter the price actually dealt at.' : `Close on ${ctx.asOfDate}. Enter the price actually dealt at.`;
      }
    }

    let reason: string | null = null;
    if (status === 'NEW') {
      reason = !r.symbol ? flagged?.reason ?? 'Enter the symbol for this security above' : flagged?.reason ?? null;
    } else if (status === 'CHANGED') {
      reason = corporateActionHint(r.ggcQty, r.dematQty) ? 'The gap fits a split or a bonus issue. Check corporate actions before booking a trade.' : null;
    } else if (status === 'MISSING') {
      reason = 'In Orbit360 but not in the file. Nothing changes unless you book a sale.';
    }

    lines.push({
      id: `${ctx.clientId}:${r.id}`,
      clientId: ctx.clientId,
      status,
      symbol: r.symbol,
      isin: r.isin,
      company: r.company,
      bookQty: r.ggcQty,
      fileQty: r.dematQty,
      side: status === 'UNCHANGED' ? null : r.diff > 0 ? 'BUY' : 'SELL',
      quantity: Number(Math.abs(r.diff).toFixed(6)),
      price: price !== null && Number.isFinite(price) && price > 0 ? price : null,
      priceNote,
      date: status === 'NEW' && opts.emptyBook ? OPENING_DATE : opts.asOf < FIRST_TRADE_DATE ? FIRST_TRADE_DATE : opts.asOf,
      // Only a position the book has never seen, at a cost the file states, is
      // safe to book without a second look. A changed quantity is some trade,
      // but the file does not say which, when or at what price.
      include: status === 'NEW' && !!r.symbol && !flagged && r.statementAvgPrice !== null,
      bookable: status !== 'UNCHANGED' && !!r.symbol,
      reason,
      lines: r.lines,
    });
  });
  return { lines, notCompared, hiddenFunds, hiddenShares };
}

/** Why a ticked line cannot be booked yet, or null. */
export function lineProblem(line: Pick<SnapshotLine, 'price' | 'date' | 'status'>, emptyBook: boolean, today: string): string | null {
  if (!line.price || !(line.price > 0)) return 'Enter a price';
  if (!line.date) return 'Enter a date';
  if (line.date > today) return 'The date is in the future';
  if (line.date < FIRST_TRADE_DATE && !(line.status === 'NEW' && emptyBook)) return 'Date it 1 July 2026 or later';
  return null;
}

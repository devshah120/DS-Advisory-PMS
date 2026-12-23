import type { ReconciliationContext } from '@/lib/reconciliation.api';
import type { PreviewRow } from '@/lib/universal-import.api';
import { compareSnapshot, lineProblem, statementHoldings } from './snapshot';
import type { NormalizedRow } from './types';

const row = (o: Partial<NormalizedRow>): NormalizedRow => ({
  key: String(o.line ?? 2), line: 2, action: 'BUY', isin: null, symbol: null, rawSymbol: null, name: null, exchange: null, amfiCode: null, folio: null,
  assetClass: null, isFund: false, quantity: 10, price: null, amount: null, charges: 0, avgCost: null, ltp: null, date: null, tradeId: null, currency: 'INR',
  fxRate: null, account: null, notes: null, warnings: [], needsCheck: false, ...o,
});
const seen = (o: Partial<PreviewRow>): PreviewRow => ({
  key: '2', clientId: 'c1', securityKey: null, symbol: null, isin: null, company: null, security: 'KNOWN', status: 'NEW', reason: null, include: true, bookable: true,
  reference: null, fxRateToUsd: null, ...o,
});
const pos = (ticker: string, quantity: number, isin: string | null = null, closingPrice = 100) => ({
  ticker, displayTicker: ticker.replace(/\.(NS|BO)$/, ''), company: ticker, isin, quantity, closingPrice, priceDate: null, priceStatus: 'close' as const, marketValue: 0,
});
const ctx = (positions: ReturnType<typeof pos>[]): ReconciliationContext => ({
  clientId: 'c1', clientName: 'A', market: 'INDIA', currency: 'INR', asOfDate: '2026-12-22', positions, storedQuantities: {}, symbolByIsin: {}, symbolByTicker: {}, quotes: {}, priceExceptions: [],
});
const run = (positions: ReturnType<typeof pos>[], rows: Array<[Partial<NormalizedRow>, Partial<PreviewRow>]>, emptyBook = false) =>
  compareSnapshot(ctx(positions), rows.map(([r, s], i) => ({ row: row({ line: i + 2, ...r }), seen: seen(s) })), { emptyBook, asOf: '2026-12-22' });

describe('compareSnapshot', () => {
  it('sums lots of one security and weights their cost', () => {
    const h = statementHoldings([
      { row: row({ line: 2, quantity: 10, avgCost: 100 }), seen: seen({ symbol: 'TCS.NS' }) },
      { row: row({ line: 3, quantity: 30, avgCost: 200 }), seen: seen({ symbol: 'TCS.NS' }) },
    ]);
    expect(h).toHaveLength(1);
    expect(h[0]).toMatchObject({ quantity: 40, avgPrice: 175, lines: [2, 3] });
  });

  it('sorts holdings into unchanged, changed, new and missing', () => {
    const { lines } = run(
      [pos('TCS.BO', 10), pos('INFY.NS', 5), pos('WIPRO.NS', 7)],
      [[{ quantity: 10 }, { symbol: 'TCS.BO' }], [{ quantity: 8 }, { symbol: 'INFY.NS' }], [{ quantity: 4, avgCost: 50 }, { symbol: 'ITC.NS' }]],
    );
    const by = Object.fromEntries(lines.map((l) => [l.symbol, l]));
    expect(by['TCS.BO']).toMatchObject({ status: 'UNCHANGED', side: null, bookable: false, include: false });
    expect(by['INFY.NS']).toMatchObject({ status: 'CHANGED', side: 'BUY', quantity: 3, price: 100, include: false, bookable: true });
    expect(by['ITC.NS']).toMatchObject({ status: 'NEW', side: 'BUY', quantity: 4, price: 50, include: true, date: '2026-12-22' });
    expect(by['WIPRO.NS']).toMatchObject({ status: 'MISSING', side: 'SELL', quantity: 7, include: false });
  });

  it('opens an empty book on 30 June 2026', () => {
    expect(run([], [[{ avgCost: 50 }, { symbol: 'ITC.NS' }]], true).lines[0].date).toBe('2026-06-30');
  });

  it('never ticks a new holding that has no cost, no symbol or a warning', () => {
    const { lines } = run([], [
      [{ ltp: 90 }, { symbol: 'A.NS' }],
      [{ avgCost: 9, name: 'Mystery' }, { company: 'Mystery', securityKey: 'N:MYSTERY', status: 'CHECK', reason: 'Enter the symbol', bookable: false }],
      [{ avgCost: 9 }, { symbol: 'C.NS', status: 'CHECK', reason: 'New security. Check the symbol.' }],
    ]);
    expect(lines.map((l) => l.include)).toEqual([false, false, false]);
    expect(lines.find((l) => l.symbol === 'A.NS')!.price).toBe(90);
    expect(lines.find((l) => !l.symbol)).toMatchObject({ bookable: false, reason: 'Enter the symbol' });
  });

  it('does not call funds missing from a file of shares, nor shares from a fund file', () => {
    const positions = [pos('TCS.NS', 10), pos('INF846K01EW2', 100)];
    const shares = run(positions, [[{ quantity: 10 }, { symbol: 'TCS.NS' }]]);
    expect(shares.lines.map((l) => l.status)).toEqual(['UNCHANGED']);
    expect(shares.hiddenFunds).toBe(1);
    const funds = run(positions, [[{ quantity: 100, isFund: true }, { symbol: 'INF846K01EW2', isin: 'INF846K01EW2' }]]);
    expect(funds.lines.map((l) => l.status)).toEqual(['UNCHANGED']);
    expect(funds.hiddenShares).toBe(1);
  });

  it('points at a corporate action when the quantity doubled', () => {
    expect(run([pos('TCS.NS', 10)], [[{ quantity: 20 }, { symbol: 'TCS.NS' }]]).lines[0].reason).toMatch(/split or a bonus/);
  });

  it('keeps rows in another currency out of the comparison and lists them', () => {
    const r = run([], [[{ currency: 'GBP' }, { status: 'NOT_BOOKED', bookable: false, reason: 'In GBP.' }]]);
    expect(r.lines).toHaveLength(0);
    expect(r.notCompared).toHaveLength(1);
  });

  it('checks the price and date the user typed', () => {
    const l = { price: 10, date: '2026-06-30', status: 'NEW' as const };
    expect(lineProblem(l, true, '2026-12-22')).toBeNull();
    expect(lineProblem(l, false, '2026-12-22')).toMatch(/1 July/);
    expect(lineProblem({ ...l, price: null }, true, '2026-12-22')).toBe('Enter a price');
    expect(lineProblem({ ...l, date: '2027-01-01' }, true, '2026-12-22')).toMatch(/future/);
  });
});

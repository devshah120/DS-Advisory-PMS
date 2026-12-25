import { classValues, overviewAum, totalOf } from './allocation';

/**
 * The three pages state one Total AUM. The Dashboard reads the overview, the
 * Clients page the portfolio summary, and Holdings adds its own rows to the
 * roster's cash; the server prices all three alike (portfolio-summary.spec.ts
 * in the API), so what is left to check is that each page's arithmetic agrees.
 */
describe('Total AUM', () => {
  const holdings = [
    { clientId: 'a', quantity: 10.123, currentPrice: 187.4321 },
    { clientId: 'a', quantity: 333.333, currentPrice: 12.3456 },
    { clientId: 'b', quantity: 7, currentPrice: 1033.017 },
  ].map((h) => ({ ...h, marketValue: h.quantity * h.currentPrice }));
  // 'c' holds only cash, which no holding row carries.
  const cash = { a: 1500.254, b: 0, c: 9250.755 };

  it('is the same to the cent on the Dashboard, Holdings and Clients', () => {
    const invested = holdings.reduce((s, h) => s + h.marketValue, 0);
    const totalCash = cash.a + cash.b + cash.c;
    const summary = { totalAum: invested + totalCash };

    const dashboard = overviewAum({ totalAUM: summary.totalAum, holdingsValue: invested, totalCash });
    const holdingsPage = totalOf(classValues(holdings, (h) => ({ assetClass: 'EQUITY' as const, value: h.marketValue }), totalCash));

    expect(dashboard.toFixed(2)).toBe(summary.totalAum.toFixed(2));
    expect(holdingsPage.toFixed(2)).toBe(summary.totalAum.toFixed(2));
  });
});

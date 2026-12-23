import { currencyFromSuffix, flipRate, formatRate, fxPair, previewBuy, previewSell, rateInput, rateLooksWrong } from './tradeCurrency';
import { formatCurrency, formatSignedCurrency, formatSignedPct } from './utils';

describe('fx direction', () => {
  it('prints USD/JPY and stores dollars per yen', () => {
    const pair = fxPair('JPY', 'USD');
    expect(pair).toEqual({ label: 'USD/JPY', one: 'USD', counts: 'JPY' });
    expect(flipRate(161.77, pair, 'JPY')).toBeCloseTo(0.0061816, 7);
    expect(flipRate(flipRate(161.77, pair, 'JPY'), pair, 'JPY')).toBeCloseTo(161.77, 10);
  });
  it('prints GBP/USD the way a broker does, with no inversion', () => {
    const pair = fxPair('GBP', 'USD');
    expect(pair.label).toBe('GBP/USD');
    expect(flipRate(1.2755, pair, 'GBP')).toBe(1.2755);
  });
  it('handles the rupee book', () => {
    expect(fxPair('USD', 'INR').label).toBe('USD/INR');
    expect(fxPair('JPY', 'INR').label).toBe('INR/JPY');
  });
  it('catches a rate entered upside down, and allows a broker spread', () => {
    expect(rateLooksWrong(0.006182, 161.77)).toBe(true);
    expect(rateLooksWrong(163.5, 161.77)).toBe(false);
    expect(rateLooksWrong(163.5, null)).toBe(false);
  });
  it('fills the box closely enough to keep the cents', () => {
    expect(rateInput(161.8070068359375)).toBe('161.80701');
    expect(formatRate(161.8070068359375)).toBe('161.81');
    expect(formatRate(0.0061816)).toBe('0.006182');
  });
});

describe('7203.T in the US book, ten shares at ¥2,500', () => {
  const rate = 1 / 161.77;
  const { native, base } = previewBuy({ quantity: 10, price: 3595, amountNative: 25000, tradeRate: rate, spotRate: rate });

  it('is all yen in the native section', () => {
    expect(formatCurrency(native.marketValue, 'JPY')).toBe('¥35,950');
    expect(formatCurrency(native.cost, 'JPY')).toBe('¥25,000');
    expect(formatSignedCurrency(native.pnl, 'JPY')).toBe('+¥10,950');
    expect(formatSignedPct(native.pct)).toBe('+43.80%');
  });
  it('is all dollars in the base section', () => {
    expect(formatCurrency(base!.marketValue, 'USD')).toBe('$222.23');
    expect(formatCurrency(base!.cost, 'USD')).toBe('$154.54');
    expect(formatSignedCurrency(base!.pnl, 'USD')).toBe('+$67.69');
  });
  it('lets the currency move the dollar return but not the yen one', () => {
    const later = previewBuy({ quantity: 10, price: 3595, amountNative: 25000, tradeRate: 1 / 150, spotRate: 1 / 160 });
    expect(later.native.pct).toBeCloseTo(43.8, 6);
    expect(later.base!.pct).toBeCloseTo((1.438 * 150) / 160 * 100 - 100, 6);
  });
  it('has no dollar section without a rate', () => {
    expect(previewBuy({ quantity: 10, price: 3595, amountNative: 25000, tradeRate: 0, spotRate: rate }).base).toBeNull();
  });
});

it('sells against the basis and marks the rest', () => {
  expect(previewSell({ quantity: 4, proceeds: 14000, price: 3600, basisPerShare: 2500, held: 10 })).toMatchObject({
    salePrice: 3500, costOfSold: 10000, realized: 4000, pct: 40, remainingValue: 21600, remainingUnrealized: 6600,
  });
});

it('reads a currency from a suffix, and none from a share class', () => {
  expect(currencyFromSuffix('7203.t')).toBe('JPY');
  expect(currencyFromSuffix('BRK.B')).toBeNull();
  expect(currencyFromSuffix('AAPL')).toBeNull();
});

it('formats each currency with its own symbol and decimals', () => {
  expect(formatCurrency(2500.5, 'JPY')).toBe('¥2,500.5');
  expect(formatCurrency(180800, 'KRW')).toBe('₩180,800');
  expect(formatCurrency(1.267, 'GBP')).toBe('£1.27');
  expect(formatCurrency(12, 'EUR')).toBe('€12.00');
  expect(formatCurrency(1234.5, 'USD')).toBe('$1,234.50');
  expect(formatCurrency(125000, 'INR')).toBe('₹1,25,000.00');
});

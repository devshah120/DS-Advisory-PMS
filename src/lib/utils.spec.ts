import { clampZero, formatCompactCurrency, formatCurrency, formatPct, formatPercent, formatSignedCurrency, formatSignedPct } from './utils';

describe('figures that round to zero', () => {
  it('print as zero, without a sign', () => {
    expect(formatPct(-0.0001)).toBe('0.00%');
    expect(formatPercent(-0.00001)).toBe('0.00%'); // takes a fraction
    expect(formatSignedPct(-0.0001)).toBe('0.00%');
    expect(formatSignedPct(0.0001)).toBe('0.00%');
    expect(formatCurrency(-0.0001)).toBe('$0.00');
    expect(formatSignedCurrency(-0.0001)).toBe('$0.00');
    expect(formatSignedCurrency(0.004)).toBe('$0.00');
    expect(formatCurrency(-0.0001, 'INR')).toBe('₹0.00');
    expect(formatCompactCurrency(-0.0001, 'INR')).not.toContain('-');
  });

  it('leave everything from half a cent up alone', () => {
    expect(clampZero(0.005)).toBe(0.005);
    expect(clampZero(-0.0049)).toBe(0);
    expect(formatSignedPct(-0.01)).toBe('-0.01%');
    expect(formatSignedPct(1.8)).toBe('+1.80%');
    expect(formatCurrency(-1234.5)).toBe('-$1,234.50');
  });
});

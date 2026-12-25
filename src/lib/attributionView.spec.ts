import { bridgeLine, bridgeText, tableTotal } from './attributionView';

const row = (gain: number, contribution: number | null) => ({ gain, contribution });
const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);

describe('contributors and detractors', () => {
  it('total to exactly the sum of the rows as printed', () => {
    // Exactly 2,701.35 and 1.80%: rounded once at the end, each would print one off its rows.
    const rows = [row(1500.45, 0.010046), row(900.45, 0.006046), row(300.45, 0.002046)];
    const total = tableTotal(rows);
    expect(total.gain).toBe(sum([1500, 900, 300]));
    expect((total.contribution! * 100).toFixed(2)).toBe(sum([1.0, 0.6, 0.2]).toFixed(2));
  });

  it('total a detractors table the same way, and leave a missing share out', () => {
    expect(tableTotal([row(-120.4, -0.0021), row(-80.4, null)])).toEqual({ gain: -200, contribution: -0.0021 });
    expect(tableTotal([row(-80.4, null)]).contribution).toBeNull();
  });
});

describe('the bridge to Net Gain', () => {
  const bridge = { unrealizedChange: 1200.4, realized: -150.4, income: 40.4, fees: 25.4, adjustments: 0.3, netGain: 1065.3 };

  it('foots to the Net Gain once every part is rounded', () => {
    const { parts, netGain } = bridgeLine(bridge);
    expect(netGain).toBe(1065);
    expect(sum(parts.map((p) => p.value))).toBe(netGain);
    expect(parts.map((p) => p.label)).toEqual(['Unrealized P&L', 'Realized P&L', 'Dividends/Income', 'Fees/FX/Cash Adj']);
  });

  it('takes fees off rather than adding them', () => {
    expect(bridgeLine(bridge).parts[3].value).toBe(-25);
    expect(bridgeText(bridge, String)).toBe(
      'Unrealized P&L 1200 + Realized P&L -150 + Dividends/Income 40 - Fees/FX/Cash Adj 25 = Net Gain 1065',
    );
  });
});

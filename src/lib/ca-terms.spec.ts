import type { HubEvent } from './ca-hub.api';
import { EMPTY_TERMS, appliesFrom, editsFrom, ratioInWords, termErrors, termsOf } from './ca-terms';

const event = (over: Partial<HubEvent>): HubEvent => ({
  id: 'a', symbol: 'ORLY', company: null, market: 'US', actionType: 'STOCK_SPLIT', status: 'PENDING_APPROVAL', label: '', exDate: '2026-08-10', recordDate: null,
  paymentDate: null, effectiveDate: '2026-08-10', oldRatio: 1, newRatio: 8, ratioLabel: '8:1', additive: false, cashAmount: null, currency: null, newSymbol: null,
  newCompany: null, details: {}, purpose: null, sources: [], sourceUrl: null, conflicts: [], hasConflict: false, confidence: 'high', confidenceScore: 90,
  reviewReason: null, problems: [], notes: null, ...over,
});

describe('corporate action terms', () => {
  it('sends only what was changed', () => {
    const from = termsOf(event({}));
    expect(editsFrom('STOCK_SPLIT', from, from)).toBeUndefined();
    expect(editsFrom('STOCK_SPLIT', { ...from, newRatio: '10' }, from)).toEqual({ newRatio: 10 });
    expect(editsFrom('STOCK_SPLIT', { ...from, exDate: '2026-08-11' }, from)).toEqual({ exDate: '2026-08-11' });
  });

  it('clears an optional date, and never the ex-date', () => {
    const from = termsOf(event({ actionType: 'DIVIDEND', cashAmount: 2, recordDate: '2026-08-10', paymentDate: '2026-08-20' }));
    expect(editsFrom('DIVIDEND', { ...from, paymentDate: '', exDate: '' }, from)).toEqual({ paymentDate: null });
  });

  it('puts a demerger’s cost share among the details', () => {
    const form = { ...EMPTY_TERMS, exDate: '2026-08-10', newSymbol: 'newco', entitlementRatio: '1', resultingCostPct: '38.5' };
    expect(termErrors('DEMERGER', form)).toEqual({});
    expect(editsFrom('DEMERGER', form)).toEqual({ exDate: '2026-08-10', newSymbol: 'NEWCO', details: { entitlementRatio: 1, resultingCostPct: 38.5 } });
    expect(termErrors('DEMERGER', { ...form, resultingCostPct: '138' }).resultingCostPct).toBeDefined();
    expect(termErrors('DEMERGER', { ...form, resultingCostPct: '' }).resultingCostPct).toBe('Required');
  });

  it('accepts a merger paid in cash alone, in shares alone, or both with a cost share', () => {
    const base = { ...EMPTY_TERMS, exDate: '2026-08-10' };
    expect(termErrors('MERGER', { ...base, cashPerShare: '40' })).toEqual({});
    expect(termErrors('MERGER', { ...base, exchangeRatio: '0.5', newSymbol: 'ACQ' })).toEqual({});
    expect(termErrors('MERGER', { ...base, exchangeRatio: '0.5', newSymbol: 'ACQ', cashPerShare: '10' }).cashCostPct).toBeDefined();
    expect(termErrors('MERGER', { ...base, exchangeRatio: '0.5' }).newSymbol).toBe('Required');
    expect(termErrors('MERGER', base).exchangeRatio).toBeDefined();
  });

  it('refuses a ratio of zero and a split that changes nothing, and allows a US split its earlier record date', () => {
    const base = { ...EMPTY_TERMS, exDate: '2026-08-10', newRatio: '1', oldRatio: '1' };
    expect(termErrors('STOCK_SPLIT', base).newRatio).toBeDefined();
    expect(termErrors('BONUS_ISSUE', base)).toEqual({});
    expect(termErrors('BONUS_ISSUE', { ...base, oldRatio: '0' }).oldRatio).toBeDefined();
    expect(termErrors('STOCK_SPLIT', { ...base, newRatio: '8', recordDate: '2026-08-03' })).toEqual({});
  });

  it('says what a ratio does to a holding', () => {
    const form = { ...EMPTY_TERMS, newRatio: '1', oldRatio: '1' };
    expect(ratioInWords('BONUS_ISSUE', form)).toBe('1 share becomes 2.');
    expect(ratioInWords('STOCK_SPLIT', { ...form, oldRatio: '10' })).toBe('10 shares become 1.');
    expect(ratioInWords('DIVIDEND', form)).toBeNull();
  });

  it('applies a dividend from its payment day', () => {
    const form = { ...EMPTY_TERMS, exDate: '2026-08-10', paymentDate: '2026-08-25' };
    expect(appliesFrom('DIVIDEND', form)).toBe('2026-08-25');
    expect(appliesFrom('BUYBACK', form)).toBe('2026-08-10');
  });
});

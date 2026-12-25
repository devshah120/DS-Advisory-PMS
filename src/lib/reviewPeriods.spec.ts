import { subjectOptions } from './reportSubject';
import { defaultReviewPeriod, lastCalendarQuarter, reviewPeriods } from './reviewPeriods';
import type { PeriodOption } from './portfolio-history.api';

const TODAY = '2026-12-25';
const option = (code: string, group: PeriodOption['group'], label = code): PeriodOption => ({
  code, label, group, hint: `${code} window`, inceptionIso: '2026-09-15',
});

describe('review pack periods', () => {
  it('offers every standard range before, or without, an answer from the server', () => {
    expect(reviewPeriods('US', null, TODAY).map((p) => p.code)).toEqual([
      'MTD', 'QTD', 'FYTD', 'Q3-CY26', 'INCEPTION', 'CUSTOM',
    ]);
    expect(defaultReviewPeriod('US', null, TODAY)).toBe('Q3-CY26');
  });

  it('adds the subject’s own older periods without listing one twice', () => {
    const server = [
      option('QTD', 'Current'), option('FYTD', 'Current'), option('CYTD', 'Current'), option('MTD', 'Current'),
      option('INCEPTION', 'Current'), option('Q3-CY26', 'Quarters'), option('Q2-CY26', 'Quarters'), option('CUSTOM', 'Custom'),
    ];
    const codes = reviewPeriods('US', server, TODAY).map((p) => p.code);
    expect(codes).toEqual(['MTD', 'QTD', 'FYTD', 'Q3-CY26', 'INCEPTION', 'CUSTOM', 'Q2-CY26']);
    expect(new Set(codes).size).toBe(codes.length);
    expect(reviewPeriods('US', server, TODAY)[0].inceptionIso).toBe('2026-09-15');
  });

  it('keeps the calendar year apart from the financial year on the Indian book', () => {
    const server = [option('FYTD', 'Current'), option('CYTD', 'Current')];
    expect(reviewPeriods('INDIA', server, TODAY).map((p) => p.code)).toContain('CYTD');
  });

  it('opens on the running quarter for an account that has closed none', () => {
    expect(defaultReviewPeriod('US', [option('QTD', 'Current')], TODAY)).toBe('QTD');
  });

  it.each([
    ['US', '2026-12-25', 'Q3-CY26', 'Jul to Sep 2026'],
    ['US', '2027-01-02', 'Q4-CY26', 'Oct to Dec 2026'],
    ['INDIA', '2026-12-25', 'Q2-FY27', 'Jul to Sep 2026'],
    ['INDIA', '2027-02-01', 'Q3-FY27', 'Oct to Dec 2026'],
    ['INDIA', '2027-04-10', 'Q4-FY27', 'Jan to Mar 2027'],
    ['INDIA', '2027-07-10', 'Q1-FY28', 'Apr to Jun 2027'],
  ] as const)('names the last calendar quarter in %s on %s', (market, today, code, months) => {
    const last = lastCalendarQuarter(market, today);
    expect(last.code).toBe(code);
    expect(last.label).toContain(months);
  });
});

describe('review pack subjects', () => {
  it('lists households, then every account, straight from the unpriced roster', () => {
    const subjects = subjectOptions([{ id: 'f1', name: 'Shah', memberCount: 2 }], [{ id: 'c1', name: 'Asha' }, { id: 'c2', name: 'Dev' }]);
    expect(subjects.map((s) => s.value)).toEqual(['family:f1', 'client:c1', 'client:c2']);
    expect(subjects[0].label).toContain('household');
  });
});

import { EMPTY_LEAD, leadErrors, leadPayload, type LeadValues } from './lead';

const full: LeadValues = { ...EMPTY_LEAD, organizationType: 'Wealth management firm', topic: 'Pricing', fullName: ' Aarti Sharma ', businessEmail: ' Aarti@Example.com ', company: 'Example Advisors', designation: 'Partner', phone: '+91 98200 12345', message: 'Hello', consent: true };

describe('lead form rules', () => {
  it('lists every missing required field of an empty demo request', () => {
    expect(Object.keys(leadErrors(EMPTY_LEAD, 'demo'))).toEqual(['organizationType', 'fullName', 'businessEmail', 'company', 'designation', 'phone', 'consent']);
  });
  it('accepts a complete request', () => {
    expect(leadErrors(full, 'demo')).toEqual({});
    expect(leadErrors(full, 'contact')).toEqual({});
  });
  it('does not ask an individual investor for a company or a designation', () => {
    expect(leadErrors({ ...full, organizationType: 'Individual investor', company: '', designation: '' }, 'demo')).toEqual({});
  });
  it('rejects a malformed email, phone and an over-long message', () => {
    expect(Object.keys(leadErrors({ ...full, businessEmail: 'aarti@', phone: '12', message: 'x'.repeat(1001) }, 'demo'))).toEqual(['businessEmail', 'phone', 'message']);
  });
  it('sends only the fields that form shows, trimmed', () => {
    const p = leadPayload(full, 'contact', '/contact', new Date(0));
    expect(p).toEqual({ kind: 'contact', topic: 'Pricing', fullName: 'Aarti Sharma', businessEmail: 'aarti@example.com', company: 'Example Advisors', message: 'Hello', consent: true, source: 'orbit360-website', page: '/contact', submittedAt: '1970-01-01T00:00:00.000Z' });
  });
});

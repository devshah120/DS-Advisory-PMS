/**
 * Credibility content. Two rules:
 *  1. A figure about the business appears only once it is verified. Put the
 *     confirmed number in `value`; an empty value keeps the item off the site.
 *  2. A testimonial appears only once the customer has approved the wording.
 */

export type ProofPoint = { value: string; label: string };

/** Business figures. All blank until confirmed, so none of these is shown yet. */
export const BUSINESS_PROOF: ProofPoint[] = [
  { value: '', label: 'years of experience' },
  { value: '', label: 'investment portfolios managed' },
  { value: '', label: 'in assets tracked' },
  { value: '', label: 'cities with customers' },
];

/** Facts about the product itself, each one checkable in the application. */
export const PRODUCT_PROOF: ProofPoint[] = [
  { value: '2', label: 'home markets. Indian books are kept in rupees and US books in dollars, then combined at a rate you can see.' },
  { value: '7', label: 'reports ready to run, from the quarterly client review pack to Schedule 112A and Schedule FA.' },
  { value: '1', label: 'dated ledger behind every holding, return and report, so they always agree with each other.' },
];

export const PROOF = [...BUSINESS_PROOF.filter((p) => p.value), ...PRODUCT_PROOF];

export type Testimonial = { quote: string; name: string; designation: string; company: string; photo?: string };

/** Approved customer testimonials. While this is empty the site shows SCENARIOS, labelled as examples. */
export const TESTIMONIALS: Testimonial[] = [];

/** Situations, not quotes. Nothing here is attributed to a customer. */
export const SCENARIOS: { who: string; setting: string; situation: string; answer: string }[] = [
  {
    who: 'The family office principal',
    setting: 'Four portfolios, two countries',
    situation: 'My sister’s portfolio is up 21% and mine is up 11%. So how is the family doing?',
    answer: 'The household gets one return, worked out from everyone’s dated cash flows. It is not an average of the four.',
  },
  {
    who: 'The wealth manager',
    setting: 'The morning after a stock split',
    situation: 'Which of our clients held it on the record date, and have their books been corrected?',
    answer: 'The split is matched to every portfolio that held the share, and each ledger shows the dated entry.',
  },
  {
    who: 'The chartered accountant',
    setting: 'Filing season',
    situation: 'The broker’s gain and our gain don’t match. Which lot did they sell?',
    answer: 'Every sale lists the lots it used, first in first out, with the purchase date and cost of each.',
  },
  {
    who: 'The individual investor',
    setting: 'After adding money mid-year',
    situation: 'My account has doubled. Did I actually do well, or did I just deposit more?',
    answer: 'Value and return are reported separately, so new money never passes for performance.',
  },
];

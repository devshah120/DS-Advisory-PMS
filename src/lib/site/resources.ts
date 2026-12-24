/** Guides in the order they are listed. The text of each is in components/site/resources/articles.tsx. */
export type Guide = { slug: string; title: string; summary: string; topic: 'Returns' | 'Records' | 'Tax'; published: string };

export const GUIDES: Guide[] = [
  { slug: 'xirr-explained', title: 'XIRR, explained with two deposits', summary: 'Why a 10% gain can be a 13.4% return, and why both numbers are right.', topic: 'Returns', published: '2026-12-25' },
  { slug: 'why-family-returns-are-not-averages', title: 'Why a family’s return isn’t the average of its members’', summary: 'The average treats the smallest account like the largest one. Here’s what to do instead.', topic: 'Returns', published: '2026-12-25' },
  { slug: 'splits-bonuses-and-demergers', title: 'Splits, bonuses and demergers: what happens to your cost', summary: 'Your statement looks alarming the next morning. Usually, nothing has been lost.', topic: 'Records', published: '2026-12-25' },
  { slug: 'checking-a-demat-statement', title: 'How to check your records against a demat statement', summary: 'A short job once a quarter, and the five differences you’re most likely to find.', topic: 'Records', published: '2026-12-25' },
  { slug: 'which-shares-did-you-sell', title: 'Which shares did you sell? First in, first out', summary: 'You bought the same share three times and sold some of it once. The rule decides your gain.', topic: 'Tax', published: '2026-12-25' },
];

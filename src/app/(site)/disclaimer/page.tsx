import Link from 'next/link';
import { pageMetadata } from '@/lib/site/seo';
import { LegalDoc } from '@/components/site/sections/LegalDoc';

export const metadata = pageMetadata({ title: 'Disclaimer', path: '/disclaimer', description: 'What Orbit 360 is, what it is not, and how to read the figures on this website and in the platform.' });

const SECTIONS = [
  { id: 'software', title: 'Software, not advice' },
  { id: 'samples', title: 'Sample figures' },
  { id: 'returns', title: 'Returns and past performance' },
  { id: 'data', title: 'Market data' },
  { id: 'tax', title: 'Tax reports' },
  { id: 'names', title: 'Names and trademarks' },
  { id: 'contact', title: 'Questions' },
];

export default function DisclaimerPage() {
  return (
    <LegalDoc title="Disclaimer" path="/disclaimer" updated="25 December 2026" sections={SECTIONS}>
      <h2 id="software" className="!mt-0">Software, not advice</h2>
      <p>Orbit 360 is software for recording, measuring and reporting on investment portfolios. Nothing on this website or in the platform is investment, legal, accounting or tax advice, or a recommendation to buy, sell or hold any security. Market scanner results and news are information only. Decisions about investments are made by users and their clients.</p>
      <h2 id="samples">Sample figures</h2>
      <p>Portfolios, people, values and returns shown on this website are invented to explain how the product works. They are not the results of any client, portfolio or model. Where an example refers to a real company or a real corporate event, the holding shown is still invented.</p>
      <h2 id="returns">Returns and past performance</h2>
      <p>Investments can fall as well as rise in value. A past return does not indicate a future one. Returns depend on the transactions, dates and prices recorded, and can change if those records are corrected.</p>
      <h2 id="data">Market data</h2>
      <p>Prices, exchange rates, fund values, corporate actions and news come from third parties and public sources. They can be delayed, incomplete or corrected later. Please confirm important figures with your broker, depository, fund house or exchange.</p>
      <h2 id="tax">Tax reports</h2>
      <p>Capital gains statements, foreign asset schedules and tax estimates are working papers. They have not been approved by any tax authority, and tax rules and forms change. Have them reviewed by a qualified professional before filing.</p>
      <h2 id="names">Names and trademarks</h2>
      <p>Third-party names on this website belong to their owners. We mention them to describe a file format, data source or technical connection. That does not mean they endorse Orbit 360 or have a partnership with us.</p>
      <h2 id="contact">Questions</h2>
      <p>Ask us through the <Link href="/contact">contact page</Link>. Our <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link> also apply.</p>
    </LegalDoc>
  );
}

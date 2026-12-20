import Link from 'next/link';
import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { LegalDoc } from '@/components/site/sections/Blocks';

export const metadata = pageMetadata({
  title: 'Terms & Conditions',
  path: '/terms',
  description: 'Terms governing use of the D-Profit website by Giriraj Global Consultants.',
});

const UPDATED = '21 December 2026';

const SECTIONS = [
  { id: 'about', title: 'About these terms' },
  { id: 'site', title: 'Use of this website' },
  { id: 'previews', title: 'Product previews and sample data' },
  { id: 'advice', title: 'No investment advice' },
  { id: 'data', title: 'Third-party data' },
  { id: 'platform', title: 'Use of the platform' },
  { id: 'ip', title: 'Intellectual property' },
  { id: 'liability', title: 'Limitation of liability' },
  { id: 'changes', title: 'Changes' },
  { id: 'contact', title: 'Contact' },
];

export default function TermsPage() {
  return (
    <>
      <header className="bg-paper pb-12 pt-[calc(var(--nav-h)+3rem)]">
        <div className="shell">
          <Breadcrumbs items={[{ label: 'Terms & conditions', href: '/terms' }]} />
          <p className="eyebrow">Legal</p>
          <h1 className="mt-5 text-display-lg font-extrabold">Terms &amp; Conditions</h1>
          <p className="mt-4 text-sm text-muted">Last updated {UPDATED}</p>
        </div>
      </header>
      <div className="bg-paper">
        <LegalDoc sections={SECTIONS}>
          <h2 id="about" className="!mt-0">About these terms</h2>
          <p>
            These terms apply to your use of this website, operated by Giriraj Global Consultants (“we”, “us”) to provide information about D-Profit. By using the website you agree to them. Access to the D-Profit platform itself is governed by a separate agreement with each subscribing firm.
          </p>

          <h2 id="site">Use of this website</h2>
          <p>You may use this website to learn about D-Profit and to request a demonstration. You must not misuse it — for example by attempting to interfere with its operation, gain unauthorised access, or submit false or automated requests.</p>

          <h2 id="previews">Product previews and sample data</h2>
          <p>
            Screens shown on this website are product previews populated with illustrative sample data. Figures such as values, returns and holdings are not the results of any client, portfolio or model and must not be read as a record or indication of performance. Where a preview refers to a real corporate event, only the event is real; the portfolios shown are not.
          </p>

          <h2 id="advice">No investment advice</h2>
          <p>
            Nothing on this website is investment, legal or tax advice, or a recommendation to buy or sell any security. D-Profit is software for managing and reporting on portfolios; investment decisions remain the responsibility of its users and their clients. Tax reports produced by the platform are aids for preparation and should be reviewed by a qualified adviser.
          </p>

          <h2 id="data">Third-party data</h2>
          <p>
            D-Profit uses market, reference and fundamentals data from third parties and public sources. Such data may be delayed, incomplete or corrected after the fact, and its availability depends on the provider. Third-party names are trademarks of their owners; their mention indicates a technical integration, not a partnership or endorsement.
          </p>

          <h2 id="platform">Use of the platform</h2>
          <p>
            Use of the D-Profit platform requires an account and is subject to the subscription terms agreed with your firm. Users are responsible for the accuracy of the information they record and for keeping their sign-in credentials secure.
          </p>

          <h2 id="ip">Intellectual property</h2>
          <p>The D-Profit name, wordmark, website content and software are owned by or licensed to Giriraj Global Consultants. You may not copy or reuse them except as the law allows or with our written permission.</p>

          <h2 id="liability">Limitation of liability</h2>
          <p>
            This website is provided “as is”. To the extent the law allows, we do not accept liability for loss arising from use of, or reliance on, the website or its content. Nothing in these terms limits liability that cannot be limited by law.
          </p>

          <h2 id="changes">Changes</h2>
          <p>We may update these terms. The date at the top shows when they last changed, and continued use of the website means you accept the current version.</p>

          <h2 id="contact">Contact</h2>
          <p>
            Questions about these terms can be sent through the <Link href="/contact">contact page</Link>.
          </p>
        </LegalDoc>
      </div>
    </>
  );
}

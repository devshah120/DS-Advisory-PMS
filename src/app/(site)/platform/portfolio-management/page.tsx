import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { DefinitionList } from '@/components/site/ui/DefinitionList';
import { LedgerStory } from '@/components/site/interactive/LedgerStory';
import { Reconciler } from '@/components/site/interactive/Reconciler';
import { BookTree } from '@/components/site/previews/BookTree';

export const metadata = pageMetadata({
  title: 'Portfolio Management: Clients, Families and Ledger',
  path: '/platform/portfolio-management',
  description:
    'Manage portfolios, families, cash and fees on one dated ledger. Orbit 360 works out holdings and first in, first out cost from recorded activity, and checks them against the demat record.',
  keywords: ['Portfolio Management Software', 'Wealth Management Software', 'Portfolio Reconciliation'],
});

export default function PortfolioManagementPage() {
  return (
    <>
      <PageHero
        tone="white"
        crumbs={[
          { label: 'Features', href: '/platform' },
          { label: 'Portfolio management', href: '/platform/portfolio-management' },
        ]}
        title="Every holding has a history. Keep it."
        lede="In a spreadsheet, a holding is a number somebody typed. In Orbit 360 it is the result of every buy, sale, bonus and split behind it, each with its own date."
        actions={
          <>
            <ButtonLink href={DEMO_URL} size="lg" arrow>
              Book a Personal Demo
            </ButtonLink>
            <ButtonLink href="#ledger" variant="secondary" size="lg">
              Follow one holding
            </ButtonLink>
          </>
        }
      />

      <section id="ledger" aria-labelledby="ledger-title" className="scroll-mt-24 bg-mist py-20 sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal>
            <h2 id="ledger-title" className="max-w-[18ch] text-display-lg font-bold text-balance">
              How 50 shares became 600
            </h2>
            <p className="lede mt-5 max-w-measure">Two purchases, a bonus and a split on the same day, then a sale. Scroll through the entries and watch the holding follow.</p>
          </Reveal>
          <LedgerStory />
        </div>
      </section>

      <Section tone="white" aria-labelledby="tree-title">
        <div className="shell">
          <Reveal className="max-w-3xl">
            <h2 id="tree-title" className="text-display-lg font-bold text-balance">
              Everyone sees their part of the book
            </h2>
            <p className="lede mt-5 max-w-measure">Portfolios belong to families, and families to the manager who looks after them. What each person can open follows from that.</p>
          </Reveal>
          <Reveal className="mt-14 lg:mt-20">
            <BookTree />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="recon-title">
        <div className="shell grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-20">
          <Reveal className="order-2 lg:order-1">
            <Reconciler />
          </Reveal>
          <Reveal className="order-1 lg:order-2">
            <h2 id="recon-title" className="text-display-md font-bold text-balance">
              Check the book against the demat statement
            </h2>
            <p className="lede mt-5">Upload the holdings file from the broker or depository. Orbit 360 compares it with the ledger and shows only what differs. You settle each difference with a dated entry, so the fix is on record too.</p>
            <TextLink href="/integrations" className="mt-6">
              Files it can read
            </TextLink>
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="also-title">
        <div className="shell">
          <SectionHeader id="also-title" title="The rest of the desk" />
          <Reveal className="mt-12 lg:mt-16">
            <DefinitionList
              items={[
                { term: 'Cash', body: 'Deposits, withdrawals, dividends and settled trades all move one cash balance, so uninvested money is never a guess.' },
                { term: 'Fees', body: 'Each portfolio has its own fee schedule. A household invoice adds up its members’ own fees and never applies a blended rate.' },
                { term: 'Corrections', body: 'Fix the entry and the holding is worked out again. A file import can be undone from its history, unless later changes depend on it.' },
                { term: 'Rupee and dollar books', body: 'Indian portfolios are kept in rupees and US portfolios in dollars. Combined views convert at a rate shown on the page.' },
              ]}
            />
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Bring one portfolio. See its whole story." body="Pick a portfolio you know well and we’ll walk through how it looks as a ledger." />
    </>
  );
}

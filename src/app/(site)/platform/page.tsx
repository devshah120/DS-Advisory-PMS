import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { Architecture } from '@/components/site/sections/Architecture';
import { CapabilityGrid, ModuleIndex } from '@/components/site/sections/Blocks';
import { DualMarket } from '@/components/site/previews/DualMarket';
import { HoldingsPreview } from '@/components/site/previews/HoldingsPreview';
import { SECURITY } from '@/components/site/home/Sections';

export const metadata = pageMetadata({
  title: 'Platform Overview',
  path: '/platform',
  description:
    'How Orbit360 works: a ledger-first portfolio management system where holdings, valuations, XIRR analytics and client reports are all derived from one transaction ledger, across INR and USD books.',
  keywords: ['Portfolio Management System', 'Portfolio Analytics Software', 'Investment Portfolio Tracking'],
});

const MODULES = [
  { title: 'Portfolio management', body: 'Clients, families, mandates, cash, fee schedules and the transaction ledger.', href: '/platform/portfolio-management' },
  { title: 'Performance analytics', body: 'Money-weighted returns, benchmarks, contribution, allocation and daily snapshots.', href: '/platform/performance-analytics' },
  { title: 'Corporate actions', body: 'Splits, bonuses, dividends and demergers detected, gated and booked with an audit trail.', href: '/platform/corporate-actions' },
  { title: 'Reporting & review packs', body: 'Quarterly review packs, performance summaries, fee and tax reports in PDF and Excel.', href: '/platform/reporting' },
  { title: 'Market intelligence', body: 'Security master, sector classification, filings, watchlists and scanner.', href: '/platform/market-intelligence' },
];

export default function PlatformPage() {
  return (
    <>
      <PageHero
        seal="ledger"
        crumbs={[{ label: 'Platform', href: '/platform' }]}
        title="Every figure comes from one ledger."
        lede="Investment activity is recorded once, with a date. Holdings, valuations, returns and reports are worked out from it, so any number can be traced back to the entries behind it."
        actions={
          <>
            <ButtonLink href="/contact" size="lg">
              Request a demo
            </ButtonLink>
            <ButtonLink href="#architecture" variant="secondary" size="lg">
              See the architecture
            </ButtonLink>
          </>
        }
        visual={
          <div>
            <HoldingsPreview />
            <SampleNote className="mt-3" />
          </div>
        }
      />

      <Section tone="white" id="architecture" aria-labelledby="arch-title" bordered>
        <div className="shell">
          <SectionHeader
            id="arch-title"
            title="From the first trade to the final report"
            lede="Six layers, each worked out from the one before. Nothing further along is typed in, which is why a client report and a tax schedule agree."
          />
          <Reveal className="mt-14">
            <Architecture />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="modules-title">
        <div className="shell">
          <SectionHeader id="modules-title" title="What you work in" />
          <div className="mt-12">
            <ModuleIndex modules={MODULES} />
          </div>
        </div>
      </Section>

      <Section tone="white" id="markets" aria-labelledby="pm-markets-title">
        <div className="shell">
          <SectionHeader
            id="pm-markets-title"
            title="Two books, two currencies, one total"
            lede="Each client book is scoped to India or the United States, with its own currency, price sources and default benchmark. Firm and household views bring them together at a stated exchange rate."
          />
          <Reveal className="mt-14">
            <DualMarket />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" id="security" aria-labelledby="sec-title">
        <div className="shell">
          <SectionHeader
            id="sec-title"
            title="Who can see what, and how it is protected"
            lede="Who can sign in, what they can see, and how stored settings are protected. Orbit360 does not claim certifications or independent audits it has not undergone."
          />
          <div className="mt-14">
            <CapabilityGrid columns={4} items={SECURITY} />
          </div>
          <TextLink href="/contact#talk" className="mt-12">
            Send us your compliance team’s questions
          </TextLink>
        </div>
      </Section>

      <CtaBand title="See the platform on your own books." body="A private walkthrough of the ledger, analytics and reporting, shaped around the portfolios you manage." />
    </>
  );
}

import { BarChart3, Briefcase, CalendarClock, FileText, Network } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal, Stagger, StaggerItem } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { Architecture } from '@/components/site/sections/Architecture';
import { ModuleIndex } from '@/components/site/sections/Blocks';
import { DualMarket } from '@/components/site/previews/DualMarket';
import { HoldingsPreview } from '@/components/site/previews/HoldingsPreview';
import { SECURITY } from '@/components/site/home/Sections';

export const metadata = pageMetadata({
  title: 'Platform Overview',
  path: '/platform',
  description:
    'How D-Profit works: a ledger-first portfolio management system where holdings, valuations, XIRR analytics and client reports are all derived from one transaction ledger, across INR and USD books.',
  keywords: ['Portfolio Management System', 'Portfolio Analytics Software', 'Investment Portfolio Tracking'],
});

const MODULES = [
  { icon: Briefcase, title: 'Portfolio management', body: 'Clients, families, mandates, cash, fee schedules and the transaction ledger.', href: '/platform/portfolio-management' },
  { icon: BarChart3, title: 'Performance analytics', body: 'Money-weighted returns, benchmarks, contribution, allocation and daily snapshots.', href: '/platform/performance-analytics' },
  { icon: CalendarClock, title: 'Corporate actions', body: 'Splits, bonuses, dividends and demergers detected, gated and booked with an audit trail.', href: '/platform/corporate-actions' },
  { icon: FileText, title: 'Reporting & review packs', body: 'Quarterly review packs, performance summaries, fee and tax reports in PDF and Excel.', href: '/platform/reporting' },
  { icon: Network, title: 'Market intelligence', body: 'Security master, fundamentals, sector classification, filings, watchlists and scanner.', href: '/platform/market-intelligence' },
];

export default function PlatformPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Platform', href: '/platform' }]}
        eyebrow="Platform overview"
        title="One ledger. Every figure derived from it."
        lede="D-Profit is built in layers. Investment activity is recorded once, in a dated transaction ledger; holdings, valuations, returns and reports are all computed from it — so every number can be traced back to the entries that produced it."
        actions={
          <>
            <ButtonLink href="/contact" size="lg" arrow>
              Request a Private Demo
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
            index="01"
            eyebrow="Architecture"
            title="Ledger-first, from the first fill to the final report."
            lede="Six layers, each derived from the one before it. Nothing downstream is entered by hand, which is what keeps a client report, a holdings screen and a tax schedule in agreement."
          />
          <Reveal className="mt-14">
            <Architecture />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="modules-title">
        <div className="shell">
          <SectionHeader id="modules-title" index="02" eyebrow="Modules" title="Five modules, one record." />
          <div className="mt-12">
            <ModuleIndex modules={MODULES} />
          </div>
        </div>
      </Section>

      <Section tone="navy" id="markets" aria-labelledby="pm-markets-title">
        <div className="shell">
          <SectionHeader
            id="pm-markets-title"
            index="03"
            eyebrow="Two markets"
            title="Separate books. Consolidated sight."
            lede="Each client book is scoped to India or the United States, with its own currency, price sources and default benchmark. Firm and household views bring them together at a stated exchange rate."
            dark
          />
          <Reveal className="mt-14">
            <DualMarket />
          </Reveal>
        </div>
      </Section>

      <Section tone="white" id="security" aria-labelledby="sec-title">
        <div className="shell">
          <SectionHeader
            id="sec-title"
            index="04"
            eyebrow="Security & access"
            title="Controls that match the responsibility."
            lede="Who can sign in, what they can see, and how stored settings are protected — stated plainly. D-Profit does not claim certifications or independent audits it has not undergone."
          />
          <Stagger className="mt-12 grid gap-px overflow-hidden rounded-[16px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY.map((s) => (
              <StaggerItem key={s.title} className="bg-white p-6 sm:p-7">
                <s.icon className="h-5 w-5 text-emerald-deep" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-5 text-base font-bold">{s.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{s.body}</p>
              </StaggerItem>
            ))}
            <StaggerItem className="flex flex-col justify-between bg-navy-900 p-6 text-white sm:p-7">
              <p className="font-display text-lg font-bold">Questions from your compliance team?</p>
              <ButtonLink href="/contact#talk" variant="light" size="sm" className="mt-6 self-start" arrow>
                Talk to our team
              </ButtonLink>
            </StaggerItem>
          </Stagger>
        </div>
      </Section>

      <CtaBand title="See the platform on your own books." body="A private walkthrough of the ledger, analytics and reporting, shaped around the portfolios you manage." />
    </>
  );
}

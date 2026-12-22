import { CalendarRange, History, Landmark, PieChart, Scale, Users } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal, Stagger, StaggerItem } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { CapabilityGrid, FeatureBlock } from '@/components/site/sections/Blocks';
import { ValuationVsReturn } from '@/components/site/sections/ValuationVsReturn';
import { PerformanceChart } from '@/components/site/charts/PerformanceChart';
import { FamilyPreview } from '@/components/site/previews/FamilyPreview';

export const metadata = pageMetadata({
  title: 'Performance Analytics — XIRR, Benchmarks & Attribution',
  path: '/platform/performance-analytics',
  description:
    'Money-weighted XIRR for clients and households, period returns without false annualisation, benchmark comparison, contribution to return, allocation and daily valuation snapshots.',
  keywords: ['XIRR Portfolio Management', 'Portfolio Analytics Software', 'Portfolio Performance Measurement'],
});

const METHOD = [
  {
    t: 'Money-weighted by default',
    d: 'Returns are calculated from the dated cash flows in the ledger and the closing valuation. Contributions and withdrawals are capital, not performance, so they never inflate or depress a return.',
  },
  {
    t: 'Annualise only what deserves it',
    d: 'For a window of a year or longer, Orbit360 reports annualised XIRR. For anything shorter it reports the period’s money-weighted return as-is — a strong month is never extrapolated into an annual rate.',
  },
  {
    t: 'Windows open on the prior close',
    d: 'A period starts from the valuation at the previous close, and only flows inside the valued window are counted, so consecutive periods chain without gaps or double counting.',
  },
  {
    t: 'Benchmarks per market',
    d: 'Each market has its own default benchmark, so an Indian book is compared with an Indian index and a US book with a US index, each in its own currency.',
  },
  {
    t: 'Households are one portfolio',
    d: 'A family’s return is one XIRR over every member’s combined cash flows and combined value — not an average of member returns, which ignores timing and size.',
  },
  {
    t: 'Contribution on capital at work',
    d: 'A holding’s contribution is its gain over the capital it actually had invested during the window (a Modified Dietz base), not today’s weight multiplied by its return.',
  },
];

export default function PerformanceAnalyticsPage() {
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Platform', href: '/platform' },
          { label: 'Performance analytics', href: '/platform/performance-analytics' },
        ]}
        eyebrow="Performance analytics"
        title="Returns you can defend, on a method you can explain."
        lede="Orbit360 measures what the invested capital actually earned — client by client and household by household — and compares it fairly with the right benchmark for each market."
        actions={
          <>
            <ButtonLink href="/contact" size="lg" arrow>
              Request a Private Demo
            </ButtonLink>
            <ButtonLink href="#methodology" variant="secondary" size="lg">
              Read the methodology
            </ButtonLink>
          </>
        }
        visual={<PerformanceChart compact />}
      />

      <Section tone="navy" id="methodology" aria-labelledby="method-title">
        <div className="shell">
          <SectionHeader
            id="method-title"
            eyebrow="Methodology"
            title="Six rules behind every return Orbit360 reports."
            lede="Performance numbers are only useful if everyone reading them knows how they were made. These are the rules the platform applies."
            dark
          />
          <Stagger className="mt-14 grid gap-px overflow-hidden rounded-[16px] border border-white/10 bg-white/10 md:grid-cols-2 lg:grid-cols-3">
            {METHOD.map((m, i) => (
              <StaggerItem key={m.t} className="bg-navy-900 p-7">
                <span className="num font-display text-sm font-extrabold text-emerald-bright">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-5 text-lg font-bold text-white">{m.t}</h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-dark">{m.d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="val-title">
        <div className="shell">
          <SectionHeader id="val-title" eyebrow="Valuation and return" title="What it’s worth, and how well it did." />
          <Reveal className="mt-12">
            <ValuationVsReturn />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-label="Household performance">
        <div className="shell">
          <FeatureBlock
            eyebrow="Household performance"
            title="One family, one return."
            body={
              <p>
                Group a family’s mandates and Orbit360 treats them as a single portfolio for measurement: positions merged, cash flows combined, one XIRR. Member-level returns remain available beside it.
              </p>
            }
            points={['Combined cash flows across members', 'Merged, de-duplicated holdings', 'Member and household figures side by side']}
            visual={<FamilyPreview />}
          />
        </div>
      </Section>

      <Section tone="white" aria-labelledby="more-title">
        <div className="shell">
          <SectionHeader id="more-title" eyebrow="Beyond returns" title="Snapshots, history and exposure." />
          <div className="mt-12">
            <CapabilityGrid
              items={[
                { icon: CalendarRange, title: 'Daily snapshots', body: 'Portfolio values are captured each day, building a valuation history for charts and period returns.' },
                { icon: History, title: 'Historical reconstruction', body: 'Rebuild a portfolio for a past date from the ledger and historical prices, adjusted correctly for splits.' },
                { icon: Landmark, title: 'Benchmark comparison', body: 'Portfolio against the market’s benchmark over the same window, with the difference in percentage points.' },
                { icon: PieChart, title: 'Asset allocation', body: 'Asset classes as shares of the total; positions as shares of their own sleeve, so each table adds to 100%.' },
                { icon: Scale, title: 'Sector & market cap', body: 'Equity-only sector and market-cap tables, with crore-based bands for India and dollar bands for the US.' },
                { icon: Users, title: 'Client & household views', body: 'Every measure is available for a single mandate or for a combined household.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <CtaBand title="See your performance, measured properly." body="Walk through XIRR, household returns and benchmark comparison on a private demo." />
    </>
  );
}

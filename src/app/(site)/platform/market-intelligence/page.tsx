import { Database, Fingerprint, Newspaper, PieChart, Radar, Ruler, Star, Tags } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { CapabilityGrid, FeatureBlock } from '@/components/site/sections/Blocks';
import { ResearchPreview } from '@/components/site/previews/ResearchPreview';
import { HoldingsPreview } from '@/components/site/previews/HoldingsPreview';

export const metadata = pageMetadata({
  title: 'Market Intelligence — Security Master, Fundamentals & Scanner',
  path: '/platform/market-intelligence',
  description:
    'A security master with identifier resolution, company fundamentals, sector and market-cap classification, exchange filings and news, watchlists and a market scanner for India and the US.',
  keywords: ['Portfolio Analytics Software', 'Market Scanner India', 'Security Master'],
});

export default function MarketIntelligencePage() {
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Platform', href: '/platform' },
          { label: 'Market intelligence', href: '/platform/market-intelligence' },
        ]}
        eyebrow="Market intelligence"
        title="Research that knows what’s in the portfolio."
        lede="Prices, identifiers, fundamentals, filings and scans — organised around the securities your clients actually hold, in both markets."
        actions={
          <>
            <ButtonLink href="/contact" size="lg" arrow>
              Request a Private Demo
            </ButtonLink>
            <ButtonLink href="/integrations#data" variant="secondary" size="lg">
              Data sources
            </ButtonLink>
          </>
        }
        visual={
          <div>
            <ResearchPreview />
            <SampleNote className="mt-3">Identifiers and classification shown are factual; price, ratios and dates are illustrative.</SampleNote>
          </div>
        }
      />

      <Section tone="white" bordered aria-label="Security master">
        <div className="shell">
          <FeatureBlock
            eyebrow="Security master"
            title="One record per security, resolved across identifiers."
            body={
              <>
                <p>Each security carries its exchange symbols, ISIN and, where available, its FIGI from OpenFIGI. Contract notes and statements are matched to it by identifier, not by guesswork on names.</p>
                <p>Where a source is wrong or silent, an administrator can correct the record — including a manual or par price for an instrument no public feed prices — and the change flows through to valuation.</p>
              </>
            }
            points={['Exchange symbols, ISIN and FIGI', 'Manual corrections with an edit dialog', 'Manual or par pricing for unlisted instruments', 'Pre-export check for unresolved securities']}
            visual={<HoldingsPreview />}
            flip
          />
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="mi-title">
        <div className="shell">
          <SectionHeader id="mi-title" eyebrow="Research tools" title="Context for every position." />
          <div className="mt-12">
            <CapabilityGrid
              columns={4}
              items={[
                { icon: Database, title: 'Market prices', body: 'Latest and closing prices from public sources for NSE, BSE and US listings; mutual funds at AMFI NAV.' },
                { icon: Ruler, title: 'Fundamentals', body: 'Company fundamentals from financial data providers, shown beside the position.' },
                { icon: PieChart, title: 'Market capitalisation', body: 'Crore-based bands for Indian listings and dollar bands for US listings, by listing currency.' },
                { icon: Tags, title: 'Sector classification', body: 'Fund rules, then provider and exchange data; manual sectors can be set per security.' },
                { icon: Newspaper, title: 'Filings & news', body: 'BSE corporate filings and news feeds for Indian names; provider news for US names.' },
                { icon: Star, title: 'Watchlists', body: 'Track securities you do not yet hold and export the list to Excel.' },
                { icon: Radar, title: 'Market scanner', body: 'Scan the Indian market from exchange end-of-day data, and the US market from listed-company universes.' },
                { icon: Fingerprint, title: 'Identifier resolution', body: 'ISINs and FIGIs link imports, prices and corporate actions to the right security.' },
              ]}
            />
          </div>
          <Reveal>
            <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted">
              Market data comes from third-party and public sources. Timeliness and coverage depend on the provider and exchange, and quotes may be delayed. D-Profit does not provide investment advice or recommendations.
            </p>
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Research and portfolio, finally in one place." />
    </>
  );
}

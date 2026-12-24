import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { DefinitionList } from '@/components/site/ui/DefinitionList';
import { Dossier } from '@/components/site/previews/Dossier';
import { ScannerPreview } from '@/components/site/interactive/ScannerPreview';

export const metadata = pageMetadata({
  title: 'Market Intelligence: Filings, News and Market Scanner',
  path: '/platform/market-intelligence',
  description:
    'Company filings, news, prices and classification for the securities your clients hold, plus watchlists and an end-of-day market scanner for India and the United States.',
  keywords: ['Market Scanner India', 'Portfolio News and Filings', 'Security Master'],
});

export default function MarketIntelligencePage() {
  return (
    <>
      <header className="overflow-hidden bg-deep-900 pb-24 pt-[calc(var(--nav-h)+2rem)] text-white lg:pb-32">
        <div className="on-dark shell">
          <Breadcrumbs
            dark
            items={[
              { label: 'Features', href: '/platform' },
              { label: 'Market intelligence', href: '/platform/market-intelligence' },
            ]}
          />
          <h1 className="rise mt-10 max-w-[15ch] text-display-xl font-bold !text-white text-balance lg:mt-16">News about what you own. Not all the news.</h1>
          <div className="rise mt-7 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between" style={{ animationDelay: '80ms' }}>
            <p className="max-w-[34rem] text-lg leading-[1.65] text-muted-dark">Orbit 360 already knows which companies are in your portfolios, so it gathers filings, headlines and dates for those and leaves the rest.</p>
            <ButtonLink href={DEMO_URL} size="lg" arrow className="self-start lg:self-auto">
              Book a Personal Demo
            </ButtonLink>
          </div>
        </div>
        <div className="rise shell mt-14 lg:mt-20" style={{ animationDelay: '160ms' }}>
          <Dossier />
        </div>
      </header>

      <Section tone="white" aria-labelledby="scan-title">
        <div className="shell">
          <Reveal className="max-w-3xl">
            <h2 id="scan-title" className="text-display-lg font-bold text-balance">
              Scan the market, then narrow it to your clients
            </h2>
            <p className="lede mt-5 max-w-measure">Each evening the scanner finds 52-week highs, 52-week lows and unusual volume in India and the US. One tap shows only the names your clients hold, or the ones on a watchlist.</p>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <ScannerPreview />
          </Reveal>
        </div>
      </Section>

      <Section tone="mist" aria-labelledby="id-title">
        <div className="shell">
          <Reveal>
            <h2 id="id-title" className="max-w-[18ch] text-display-lg font-bold text-balance">
              One record for each security
            </h2>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <DefinitionList
              items={[
                { term: 'Identity', body: 'The exchange symbol, ISIN and global identifier point to the same security, so a contract note, a fund statement and a price feed all find it.' },
                { term: 'Sector', body: 'Assigned from fund rules, then market and exchange data. You can set it by hand where you see it differently, and your choice stays.' },
                { term: 'Size', body: 'Large, mid and small bands in crore for Indian listings, and in dollars for US ones.' },
                { term: 'Price', body: 'From public market sources. For something no feed covers, set the price or par value yourself.' },
              ]}
            />
          </Reveal>
          <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">Market data comes from public and third-party sources and may be delayed or incomplete. Orbit 360 does not recommend investments.</p>
        </div>
      </Section>

      <CtaBand title="See the news that matters to your clients." body="We’ll load a sample book and look at what it surfaces on an ordinary morning." />
    </>
  );
}

import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { FeatureBlock, Principle, Steps } from '@/components/site/sections/Blocks';
import { ClientsPreview } from '@/components/site/previews/ClientsPreview';
import { ReviewPackPreview } from '@/components/site/previews/ReviewPackPreview';
import { PerformanceChart } from '@/components/site/charts/PerformanceChart';
import { CorporateActionPipeline } from '@/components/site/previews/CorporateActionPipeline';

export const metadata = pageMetadata({
  title: 'Wealth Management Software for Wealth Managers',
  path: '/solutions/wealth-managers',
  description:
    'Wealth manager software for running many client portfolios: one ledger per client, money-weighted performance, automated corporate actions and quarterly review packs across Indian and US markets.',
  keywords: ['Wealth Manager Software', 'Wealth Management Software', 'Investment Reporting Software'],
});

export default function WealthManagersPage() {
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Solutions', href: '/#audiences' },
          { label: 'Wealth managers', href: '/solutions/wealth-managers' },
        ]}
        eyebrow="For wealth managers"
        title="Run every client book to the same standard."
        lede="As a practice grows, the hard part is consistency: the same method for every client’s returns, every corporate action booked everywhere it applies, every report built the same way. Orbit360 makes that the default."
        actions={
          <ButtonLink href="/contact" size="lg" arrow>
            Request a Private Demo
          </ButtonLink>
        }
        visual={
          <div>
            <ClientsPreview />
            <SampleNote className="mt-3" />
          </div>
        }
      />

      <Section tone="white" bordered aria-labelledby="quarter-title">
        <div className="shell">
          <SectionHeader
            id="quarter-title"
            eyebrow="The practice, end to end"
            title="From onboarding to the quarterly review."
            lede="The same workflow for the tenth client as for the first."
          />
          <div className="mt-12">
            <Steps
              steps={[
                { title: 'Onboard', body: 'Set up the client’s mandate, market, fee schedule and family grouping, and assign the portfolio manager who owns it.' },
                { title: 'Record', body: 'Import contract notes and statements or sync Zerodha trades; reconcile against the demat record.' },
                { title: 'Monitor', body: 'Daily valuation, XIRR and benchmark comparison, with corporate actions booked as they fall due.' },
                { title: 'Review', body: 'Generate the quarter’s review pack, add commentary, approve and issue it alongside the fee report.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="paper" aria-label="Capabilities for wealth managers">
        <div className="shell space-y-24 lg:space-y-32">
          <FeatureBlock
            eyebrow="Performance"
            title="One method for every client’s returns."
            body={<p>Every client is measured on money-weighted XIRR from their own dated cash flows, compared with the right benchmark for their market. When a client asks how they did, the answer is consistent and explainable.</p>}
            points={['XIRR per client and household', 'Period returns never annualised', 'Benchmarks set per market']}
            visual={<PerformanceChart compact />}
          />
          <FeatureBlock
            eyebrow="Corporate actions"
            title="Booked once, everywhere it applies."
            body={<p>When a security in several client books splits or demerges, Orbit360 books it into each affected ledger after its automated checks — no spreadsheet of who held what on the record date.</p>}
            points={['Matched to every holding portfolio', 'Gated before booking', 'Audit history per action']}
            visual={<CorporateActionPipeline />}
            flip
          />
          <FeatureBlock
            eyebrow="Client reporting"
            title="Review packs that look like your practice."
            body={<p>Quarterly packs bring performance, allocation, holdings, activity and your commentary together, approved before they’re issued, with fee reports drawn from the same figures.</p>}
            points={['Commentary and approval', 'Client or household packs', 'PDF for clients, Excel for checking']}
            visual={<ReviewPackPreview className="pt-4" />}
          />
        </div>
      </Section>

      <Section tone="white" aria-label="Principle">
        <div className="shell">
          <Principle attribution="The idea Orbit360 is built around">“Every figure a client sees should trace back to a transaction you can point to.”</Principle>
        </div>
      </Section>

      <CtaBand title="Give every client the same clarity." />
    </>
  );
}

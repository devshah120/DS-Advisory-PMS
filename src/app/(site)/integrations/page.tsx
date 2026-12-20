import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { Steps } from '@/components/site/sections/Blocks';
import { IntegrationGrid, INTEGRATIONS } from '@/components/site/sections/IntegrationGrid';

export const metadata = pageMetadata({
  title: 'Integrations — Market Data, Broker & Payments',
  path: '/integrations',
  description:
    'D-Profit integrates with NSE, BSE, AMFI, Yahoo Finance, OpenFIGI, Financial Modeling Prep and Finnhub for data, Zerodha Kite for broker trades, and Razorpay for subscription billing.',
  keywords: ['Portfolio Management Software Integrations', 'Zerodha Portfolio Tracking', 'AMFI NAV'],
});

const count = INTEGRATIONS.reduce((s, g) => s + g.items.length, 0);

export default function IntegrationsPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Integrations', href: '/integrations' }]}
        eyebrow="Integrations"
        title="Connected to the financial ecosystem."
        lede={`${count} integrations, each with one job: exchange and reference data to price and identify securities, a broker connection to bring trades in, and payments for the platform itself.`}
        actions={
          <>
            <ButtonLink href="/contact" size="lg" arrow>
              Request a Private Demo
            </ButtonLink>
            <ButtonLink href="#data" variant="secondary" size="lg">
              Browse integrations
            </ButtonLink>
          </>
        }
      />

      <Section tone="white" bordered aria-labelledby="all-int-title">
        <div className="shell">
          <h2 id="all-int-title" className="sr-only">
            All integrations
          </h2>
          <Reveal>
            <IntegrationGrid detailed />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="flow-title">
        <div className="shell">
          <SectionHeader
            id="flow-title"
            eyebrow="How data flows"
            title="Sources feed the record. They never replace it."
            lede="Outside data is matched to a security and applied through the ledger and the security master, so a provider outage or correction is visible and fixable rather than silently changing a client’s history."
          />
          <div className="mt-12">
            <Steps
              steps={[
                { title: 'Identify', body: 'ISINs, exchange codes and FIGIs resolve every import and price to one security.' },
                { title: 'Price', body: 'Exchange closes, market prices and AMFI NAVs value each book in its own currency.' },
                { title: 'Record', body: 'Broker trades and corporate actions arrive as dated ledger entries.' },
                { title: 'Correct', body: 'Where a source is wrong, the security master or the ledger entry is corrected and figures recompute.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <CtaBand title="See the integrations working together." body="We’ll show how prices, broker trades and corporate actions arrive in a client’s ledger." />
    </>
  );
}

import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL, CONTACT_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { DefinitionList } from '@/components/site/ui/DefinitionList';
import { SourceFinder } from '@/components/site/interactive/SourceFinder';
import { FileToLedger } from '@/components/site/previews/FileToLedger';

export const metadata = pageMetadata({
  title: 'Integrations and Investment Consolidation',
  path: '/integrations',
  description:
    'Bring investments together from Zerodha, broker Excel and CSV files, Kotak Neo statements, CAMS and KFintech mutual fund statements, and demat holdings files. See exactly what Orbit 360 reads.',
  keywords: ['Investment Consolidation', 'Zerodha Portfolio Integration', 'Mutual Fund CAS Import'],
});

export default function IntegrationsPage() {
  return (
    <>
      <header className="bg-white pb-20 pt-[calc(var(--nav-h)+2rem)] lg:pb-32">
        <div className="shell">
          <Breadcrumbs
            items={[
              { label: 'Features', href: '/platform' },
              { label: 'Integrations', href: '/integrations' },
            ]}
          />
          <h1 className="rise mt-10 max-w-[14ch] text-display-xl font-bold text-balance lg:mt-14">Start with whatever you already get.</h1>
          <p className="rise mt-7 max-w-[36rem] text-lg leading-[1.65] text-copy" style={{ animationDelay: '80ms' }}>
            A broker login, a monthly spreadsheet, a PDF from the fund registrar. Choose what is on your desk and see how it comes in.
          </p>
          <div className="rise mt-12 lg:mt-16" style={{ animationDelay: '160ms' }}>
            <SourceFinder />
          </div>
        </div>
      </header>

      <Section tone="mist" aria-labelledby="see-title">
        <div className="shell">
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 id="see-title" className="text-display-lg font-bold text-balance">You see it before it’s saved</h2>
            <p className="lede mx-auto mt-5 max-w-measure">Match the columns once and the layout is remembered. Each row is paired with the right security and shown to you first. If a file turns out to be wrong, undo the whole import.</p>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <FileToLedger />
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="feeds-title">
        <div className="shell">
          <Reveal>
            <h2 id="feeds-title" className="max-w-[17ch] text-display-lg font-bold text-balance">Where the market data comes from</h2>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <DefinitionList
              dense
              items={[
                { term: 'NSE and BSE', body: 'End-of-day files, security lists and company filings for Indian shares and ETFs.' },
                { term: 'AMFI', body: 'Net asset values and scheme categories for Indian mutual funds.' },
                { term: 'Yahoo Finance', body: 'Quotes, price history and dividends for Indian and US listings.' },
                { term: 'SEC EDGAR and OpenFIGI', body: 'Company names and global identifiers for US securities.' },
                { term: 'State Bank of India', body: 'Telegraphic transfer buying rates, used to convert dollars in tax reports.' },
              ]}
            />
          </Reveal>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted">These are public or third-party sources. Naming them describes a technical connection and doesn’t suggest a partnership or endorsement.</p>
        </div>
      </Section>

      <section aria-labelledby="not-title" className="bg-sand py-20 sm:py-28">
        <div className="shell grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <Reveal>
            <h2 id="not-title" className="text-display-md font-bold text-balance">What it doesn’t connect to yet</h2>
            <p className="lede mt-5">Better to know now than after you sign up.</p>
          </Reveal>
          <div>
            <ul className="border-b border-deep-900/25 text-lg leading-relaxed text-deep-900">
            {['Bank accounts. Record deposits and withdrawals yourself, or bring them in from a file.', 'Automatic trade sync with brokers other than Zerodha. Use their Excel or CSV export.', 'PDF contract notes from brokers other than Kotak Neo.', 'Property, private equity and insurance. These have no import of their own.'].map((t) => (
              <li key={t} className="border-t border-deep-900/25 py-5">{t}</li>
            ))}
            </ul>
            <TextLink href={CONTACT_URL} className="mt-8">Ask about a source you need</TextLink>
          </div>
        </div>
      </section>

      <CtaBand title="Send us the awkward file." body="Bring a sample export with the names removed and we’ll import it live during your demo." />
    </>
  );
}

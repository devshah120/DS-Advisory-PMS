import Link from 'next/link';
import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { Glyph, type GlyphName } from '@/components/site/ui/Glyph';
import { TraceNumber } from '@/components/site/previews/TraceNumber';

export const metadata = pageMetadata({
  title: 'Features: The Whole Platform',
  path: '/platform',
  description:
    'Everything in Orbit 360: portfolio records, investment tracking, XIRR analytics, corporate actions, client reports, tax schedules, market intelligence and file imports for Indian and US investments.',
  keywords: ['Wealth Management Platform', 'Portfolio Management System', 'Investment Management Software'],
});

const GROUPS: { title: string; items: { name: string; href: string; glyph: GlyphName; list: string[] }[] }[] = [
  {
    title: 'Keep the records',
    items: [
      { name: 'Portfolio management', href: '/platform/portfolio-management', glyph: 'portfolio', list: ['Portfolios, families and managers', 'Dated ledger with cost by lot', 'Cash and fee schedules', 'Demat reconciliation'] },
      { name: 'Integrations and imports', href: '/integrations', glyph: 'consolidation', list: ['Zerodha trade sync', 'Broker Excel and CSV files', 'Mutual fund statements', 'Preview, history and undo'] },
      { name: 'Corporate actions', href: '/platform/corporate-actions', glyph: 'tracking', list: ['Splits, bonuses and dividends', 'Demergers with cost split', 'Rights, buybacks and mergers', 'Approval queue'] },
    ],
  },
  {
    title: 'Understand them',
    items: [
      { name: 'Portfolio analytics', href: '/platform/performance-analytics', glyph: 'analytics', list: ['XIRR for portfolios and families', 'Benchmarks for each market', 'Contribution by holding', 'Sector and size exposure'] },
      { name: 'Investment tracking', href: '/platform/investment-tracking', glyph: 'investor', list: ['Indian and US prices', 'Fund values from AMFI', 'Events for what you hold', 'Value saved every night'] },
      { name: 'Market intelligence', href: '/platform/market-intelligence', glyph: 'wealth', list: ['Filings and news', 'Watchlists for each client', 'End-of-day market scanner', 'Sector classification'] },
    ],
  },
  {
    title: 'Share them',
    items: [
      { name: 'Client reporting', href: '/platform/reporting', glyph: 'reporting', list: ['Quarterly review packs', 'Holdings statements', 'Risk and exposure', 'Household invoices'] },
      { name: 'Tax and capital gains', href: '/platform/tax-reporting', glyph: 'tax', list: ['Gains by lot, oldest first', 'Schedule 112A', 'Schedule FA, table A3', 'US capital gains'] },
    ],
  },
];

const SECURITY = [
  { t: 'Two-factor sign-in', b: 'A one-time code from an authenticator app, asked for at every sign-in once it is turned on.' },
  { t: 'Access by role', b: 'Managers open the clients they own. A family login opens its own household and can’t change anything.' },
  { t: 'A record of changes', b: 'Who changed what, and when, is kept in an audit trail that can be added to but not edited.' },
  { t: 'Sessions you can end', b: 'Every signed-in device is listed. End one and it can’t renew its access.' },
  { t: 'Encrypted credentials', b: 'Stored connection keys are encrypted with AES-256-GCM.' },
];

export default function PlatformPage() {
  return (
    <>
      <header className="relative overflow-hidden bg-mist pb-20 pt-[calc(var(--nav-h)+2rem)] lg:pb-36">
        <div className="measure-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
        <div className="shell relative">
          <Breadcrumbs items={[{ label: 'Features', href: '/platform' }]} />
          <h1 className="rise mt-10 max-w-[16ch] text-display-xl font-bold text-balance lg:mt-14">Follow any number back to where it began.</h1>
          <div className="rise mt-7 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between" style={{ animationDelay: '80ms' }}>
            <p className="max-w-[35rem] text-lg leading-[1.65] text-copy">Every feature in Orbit 360 reads from the same dated records. That is why a figure on a client’s report can be traced, step by step, to the file it came from.</p>
            <ButtonLink href={DEMO_URL} size="lg" arrow className="self-start lg:self-auto">
              Book a Personal Demo
            </ButtonLink>
          </div>
          <div className="mt-16 lg:mt-24">
            <TraceNumber />
          </div>
        </div>
      </header>

      <Section tone="white" aria-labelledby="all-title">
        <div className="shell">
          <Reveal>
            <h2 id="all-title" className="text-display-lg font-bold">Everything it does</h2>
          </Reveal>
          <div className="mt-14 space-y-20 lg:mt-20 lg:space-y-28">
            {GROUPS.map((g) => (
              <section key={g.title} aria-label={g.title} className="grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-16">
                <h3 className="text-2xl font-bold tracking-[-0.035em] text-azure-deep lg:sticky lg:top-32 lg:self-start">{g.title}</h3>
                <ul className="border-b border-line-strong">
                  {g.items.map((it) => (
                    <li key={it.href}>
                      <Link href={it.href} className="group grid gap-x-10 gap-y-5 border-t border-line-strong py-8 sm:grid-cols-[4.5rem_1fr] lg:grid-cols-[5rem_1.1fr_1.2fr] lg:py-10">
                        <Glyph name={it.glyph} className="h-16 w-16 transition-transform duration-500 ease-smooth group-hover:rotate-12" />
                        <span className="self-center text-2xl font-bold leading-tight tracking-[-0.04em] text-deep-900 transition-colors group-hover:text-azure-deep sm:text-[1.875rem]">{it.name}</span>
                        <span className="grid gap-1.5 text-[0.9375rem] text-copy max-lg:sm:col-start-2">
                          {it.list.map((x) => (
                            <span key={x}>{x}</span>
                          ))}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </Section>

      <section id="security" aria-labelledby="sec-title" className="scroll-mt-20 bg-aqua-soft py-20 sm:py-28 lg:py-36">
        <div className="shell grid gap-14 lg:grid-cols-[1fr_1.25fr] lg:gap-24">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="sec-title" className="text-display-lg font-bold text-balance">Private means private.</h2>
            <p className="mt-6 max-w-measure text-lg leading-[1.65] text-copy">What each person can see is decided on the server, not hidden on the screen. We don’t claim certifications we haven’t been through, so ask us anything your compliance team needs to know.</p>
            <TextLink href="/contact" className="mt-6">Send us your questions</TextLink>
          </Reveal>
          <dl className="border-b border-deep-900/20">
            {SECURITY.map((s) => (
              <div key={s.t} className="border-t border-deep-900/20 py-7">
                <dt className="text-xl font-bold tracking-[-0.03em] text-deep-900 sm:text-2xl">{s.t}</dt>
                <dd className="mt-2 max-w-[34rem] leading-[1.65] text-copy">{s.b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <CtaBand title="See it with your own questions." body="Tell us what you find hardest to answer today and we’ll build the demo around it." />
    </>
  );
}

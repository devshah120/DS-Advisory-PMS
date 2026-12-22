import Link from 'next/link';
import { FAQ } from '@/lib/site/faq';
import { jsonLd } from '@/lib/site/seo';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { TextLink } from '@/components/site/ui/Button';
import { Accordion } from '@/components/site/ui/Accordion';
import { Rosette } from '@/components/site/ui/Rosette';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { DualMarket } from '@/components/site/previews/DualMarket';
import { LedgerPreview } from '@/components/site/previews/LedgerPreview';
import { CorporateActionPipeline } from '@/components/site/previews/CorporateActionPipeline';
import { FAMILY } from '@/components/site/previews/FamilyPreview';
import { ReviewPackPreview } from '@/components/site/previews/ReviewPackPreview';
import { PerformanceChart } from '@/components/site/charts/PerformanceChart';

/* Two markets ─────────────────────────────────────────────────────────── */

export function TwoMarkets() {
  return (
    <Section tone="white" id="markets" aria-labelledby="markets-title">
      <div className="shell">
        <SectionHeader
          id="markets-title"
          title="Rupees stay rupees. Dollars stay dollars."
          lede="Each book keeps its own currency, prices and benchmark. When you want the whole picture, Orbit360 combines them at a rate it shows you."
        />
        <Reveal className="mt-14 lg:mt-20">
          <DualMarket />
        </Reveal>
      </div>
    </Section>
  );
}

/* Ledger ──────────────────────────────────────────────────────────────── */

export function TransactionLedger() {
  return (
    <Section tone="paper" aria-labelledby="ledger-title">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:items-center lg:gap-20">
        <div>
          <SectionHeader
            id="ledger-title"
            stacked
            title="Nobody types in a holding."
            lede="Eighty shares became eight hundred when Bajaj Finance issued a bonus and a split together. In Orbit360 that is two dated entries, and the quantity, cost and gain follow from them."
          />
          <TextLink href="/platform/portfolio-management#ledger" className="mt-8">
            How the ledger works
          </TextLink>
        </div>
        <Reveal delay={0.1}>
          <LedgerPreview />
          <SampleNote className="mt-3">Real corporate actions from June 2025. The trades, prices and client are illustrative.</SampleNote>
        </Reveal>
      </div>
    </Section>
  );
}

/* Returns ─────────────────────────────────────────────────────────────── */

const average = FAMILY.members.reduce((s, m) => s + m.x, 0) / FAMILY.members.length;

export function Returns() {
  return (
    <Section tone="white" aria-labelledby="returns-title">
      <div className="shell">
        <SectionHeader
          id="returns-title"
          title="A return you can explain to the client."
          lede="Money-weighted, from dated cash flows. New deposits never pass for performance, and three good months are never stretched into a yearly rate."
        />
        <Reveal className="mt-14 lg:mt-20">
          <PerformanceChart />
        </Reveal>

        <Reveal className="mt-20 grid gap-10 lg:mt-28 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-20">
          <div className="grid grid-cols-2 border-t-2 border-deep-900">
            <div className="border-r border-line-strong py-6 pr-6">
              <p className="text-sm text-muted">Averaging four members</p>
              <p className="num mt-3 font-display text-[clamp(2.5rem,7vw,5.5rem)] font-medium leading-none tracking-[-0.04em] text-muted-soft line-through decoration-2">{average.toFixed(1)}%</p>
            </div>
            <div className="py-6 pl-6">
              <p className="text-sm text-muted">One household XIRR</p>
              <p className="num mt-3 font-display text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-none tracking-[-0.04em] text-azure">{FAMILY.householdXirr.toFixed(1)}%</p>
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-semibold sm:text-[1.75rem]">A family is one portfolio, not an average.</h3>
            <p className="mt-4 leading-relaxed text-muted">Every member’s cash flows go into a single calculation, so who invested how much, and when, counts. Sample figures shown.</p>
            <TextLink href="/solutions/family-offices" className="mt-6">
              For family offices
            </TextLink>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

/* Corporate actions ───────────────────────────────────────────────────── */

export function CorporateActions() {
  return (
    <Section tone="mist" aria-labelledby="ca-title" className="overflow-hidden">
      <Rosette seal="actions" still className="absolute -left-96 -top-40 w-[60rem] text-azure/25 max-lg:hidden" />
      <div className="shell relative grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-20">
        <Reveal className="order-2 lg:order-1">
          <CorporateActionPipeline />
        </Reveal>
        <div className="order-1 lg:order-2">
          <SectionHeader
            id="ca-title"
            stacked
            title="The split is booked before you ask."
            lede="Splits, bonuses, dividends and demergers are found, checked and written into every affected ledger, lot by lot. Each one leaves a record of what changed."
          />
          <TextLink href="/platform/corporate-actions" className="mt-8">
            How booking works
          </TextLink>
        </div>
      </div>
    </Section>
  );
}

/* Reporting ───────────────────────────────────────────────────────────── */

export function Reporting() {
  return (
    <Section tone="paper" aria-labelledby="reports-title" className="overflow-hidden">
      <div className="shell grid gap-16 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-20">
        <div>
          <SectionHeader
            id="reports-title"
            stacked
            title="The pack your client reads, from the figures you checked."
            lede="Add your commentary, approve it, issue the PDF. Fee, capital gains and Schedule FA reports draw on the same ledger, so they agree with it."
          />
          <TextLink href="/platform/reporting" className="mt-8">
            See the reports
          </TextLink>
        </div>
        <Reveal delay={0.1} className="py-8">
          <ReviewPackPreview />
        </Reveal>
      </div>
    </Section>
  );
}

/* Audiences ───────────────────────────────────────────────────────────── */

const AUDIENCES = [
  { title: 'Wealth managers', body: 'Many client books, measured and reported the same way.', href: '/solutions/wealth-managers', cls: 'bg-aqua-soft', ink: 'text-aqua/50', seal: 'rupee' },
  { title: 'Family offices', body: 'Members, HUFs and trusts, seen together and apart.', href: '/solutions/family-offices', cls: 'bg-azure-soft', ink: 'text-azure/50', seal: 'family' },
] as const;

export function Audiences() {
  return (
    <section id="audiences" aria-labelledby="audiences-title">
      <h2 id="audiences-title" className="sr-only">
        Who uses Orbit360
      </h2>
      <div className="grid md:grid-cols-2">
        {AUDIENCES.map((a) => (
          <Link key={a.href} href={a.href} className={`group relative flex min-h-[24rem] flex-col justify-end overflow-hidden p-8 text-deep-900 focus-visible:-outline-offset-4 sm:p-12 lg:min-h-[34rem] lg:p-16 ${a.cls}`}>
            <Rosette
              seal={a.seal}
              still
              className={`absolute -right-24 -top-32 w-[30rem] ${a.ink} [mask-image:linear-gradient(to_bottom,black_45%,transparent_80%)] transition-transform duration-1000 ease-out group-hover:scale-[1.06] lg:-right-32 lg:-top-40 lg:w-[42rem]`}
            />
            <span className="relative font-display text-display-lg font-semibold">{a.title}</span>
            <span className="relative mt-4 max-w-sm text-lg leading-relaxed text-copy/85">{a.body}</span>
            <span className="relative mt-7 self-start border-b border-azure pb-0.5 font-semibold group-hover:text-azure">Read more</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* Security, shared with the platform page ─────────────────────────────── */

export const SECURITY = [
  { title: 'Authenticated requests', body: 'Signed access tokens paired with refresh tokens; every API request is authenticated.' },
  { title: 'Two-factor sign-in', body: 'One-time codes from an authenticator app, enforced at sign-in once enabled.' },
  { title: 'Defined roles', body: 'Each role has its own permissions, down to read-only access for a household.' },
  { title: 'Ownership isolation', body: 'Portfolio managers see the clients they own. Firm-wide views are scoped the same way.' },
  { title: 'Encrypted settings', body: 'Stored integration secrets are encrypted with AES-256-GCM, so the database alone does not reveal them.' },
  { title: 'Sessions you can revoke', body: 'Each sign-in is a recorded session. Revoking one ends that device’s ability to refresh.' },
  { title: 'A trail to follow', body: 'Booked corporate actions keep their history, and positions change only through dated entries.' },
];

/* FAQ ─────────────────────────────────────────────────────────────────── */

export function Faq() {
  return (
    <Section tone="white" id="faq" aria-labelledby="faq-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        })}
      />
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <SectionHeader id="faq-title" stacked title="Questions people ask first" className="lg:sticky lg:top-32 lg:self-start" />
        <Reveal delay={0.05}>
          <Accordion items={FAQ} />
        </Reveal>
      </div>
    </Section>
  );
}

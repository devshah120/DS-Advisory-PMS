import { ArrowDown } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { AsOfStatement } from '@/components/site/interactive/AsOfStatement';

export const metadata = pageMetadata({
  title: 'For CA and Trusteeship Firms',
  path: '/solutions/ca-trusteeship',
  description:
    'Investment records you can sign against. Orbit 360 gives chartered accountants capital gains traced to each lot, and gives trustees a statement of holdings for any past date.',
  keywords: ['Capital Gains Software for CA', 'Trust Investment Reporting', 'Trusteeship Portfolio Records'],
});

const PATHS = [
  { href: '#tax', who: 'You prepare the return', ask: 'Where did this gain come from?', cls: 'bg-azure-soft text-deep-900 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]' },
  { href: '#oversight', who: 'You hold assets for others', ask: 'What did the trust own on that day?', cls: 'on-dark bg-deep-900 text-white lg:pr-[max(2rem,calc((100vw-80rem)/2+2rem))]' },
];

export default function CaTrusteeshipPage() {
  return (
    <>
      <header className="bg-white pt-[calc(var(--nav-h)+2rem)]">
        <div className="shell">
          <Breadcrumbs items={[{ label: 'CA and trusteeship firms', href: '/solutions/ca-trusteeship' }]} />
          <div className="mt-10 grid gap-6 pb-14 lg:mt-16 lg:grid-cols-[1.7fr_1fr] lg:items-end lg:gap-16 lg:pb-20">
            <h1 className="rise text-[clamp(2.375rem,5vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.05em] text-balance">Simplify investment reporting and financial oversight.</h1>
            <p className="rise text-lg leading-[1.65] text-copy" style={{ animationDelay: '90ms' }}>Your name goes on the document. The records behind it should be ones you can check yourself.</p>
          </div>
        </div>
        <nav aria-label="Choose your work" className="grid lg:grid-cols-2">
          {PATHS.map((p) => (
            <a key={p.href} href={p.href} className={`group flex min-h-[17rem] flex-col justify-between gap-10 px-5 py-9 sm:px-8 lg:min-h-[24rem] lg:px-14 lg:py-14 ${p.cls}`}>
              <span className="text-lg">{p.who}</span>
              <span className="flex items-end justify-between gap-6">
                <span className="max-w-[15ch] text-[clamp(1.875rem,3.6vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.045em] text-balance">{p.ask}</span>
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-current transition-transform duration-300 group-hover:translate-y-1.5"><ArrowDown className="h-6 w-6" aria-hidden="true" /></span>
              </span>
            </a>
          ))}
        </nav>
      </header>

      <Section id="tax" tone="white" className="scroll-mt-10" aria-labelledby="tax-title">
        <div className="shell">
          <Reveal className="max-w-3xl">
            <h2 id="tax-title" className="text-display-lg font-bold text-balance">Every gain leads back to a purchase</h2>
            <p className="lede mt-5">One sale can use up several purchases, some held long enough to be long term and some not. Orbit 360 splits it for you, oldest first, and leaves the working in the file.</p>
          </Reveal>
          <Reveal className="mt-14 lg:mt-20">
            <GainTrace />
          </Reveal>
        </div>
      </Section>

      <Section tone="sand" aria-labelledby="hand-title">
        <div className="shell">
          <Reveal>
            <h2 id="hand-title" className="max-w-[18ch] text-display-md font-bold text-balance">What we prepare, and what stays with you</h2>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-3xl bg-line-strong lg:grid-cols-[1.6fr_1fr]">
            <div className="bg-white p-7 sm:p-10">
              <h3 className="text-lg font-bold tracking-[-0.025em] text-deep-900">In the workbooks</h3>
              <ul className="mt-5 border-b border-line">
                {[
                  ['Capital gains with Schedule 112A', 'Indian holdings, by financial year, lot by lot'],
                  ['Schedule FA, table A3', 'US holdings, by calendar year, at SBI’s telegraphic transfer buying rate'],
                  ['US capital gains statement', 'Short and long term, in dollars'],
                  ['Transactions', 'Every entry, dividends included, as a CSV file'],
                ].map(([t, b]) => (
                  <li key={t} className="grid gap-1 border-t border-line py-5 sm:grid-cols-[1fr_1.15fr] sm:gap-8"><span className="font-bold tracking-[-0.02em] text-deep-900">{t}</span><span className="text-copy">{b}</span></li>
                ))}
              </ul>
              <TextLink href="/platform/tax-reporting" className="mt-7">See inside each one</TextLink>
            </div>
            <div className="bg-azure-soft p-7 sm:p-10">
              <h3 className="text-lg font-bold tracking-[-0.025em] text-deep-900">On your desk</h3>
              <ul className="mt-5 space-y-5 text-copy">
                <li>Entering 31 January 2018 fair market values for older holdings.</li>
                <li>Checking the schedules against broker and depository statements.</li>
                <li>The professional judgement, the filing and the advice. Orbit 360 doesn’t file returns, and its tax estimate is only an estimate.</li>
              </ul>
            </div>
          </div>
        </div>
      </Section>

      <section id="oversight" aria-labelledby="ov-title" className="on-dark scroll-mt-10 bg-deep-900 py-20 text-white sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="ov-title" className="max-w-[14ch] text-display-lg font-bold !text-white text-balance">Any day you’re asked about</h2>
            <p className="max-w-measure text-lg leading-[1.6] text-muted-dark">Choose a date and the statement is rebuilt as it stood at that day’s close: the quantities, the prices and the cash. A price that couldn’t be confirmed for that day is marked on the sheet.</p>
          </Reveal>
          <Reveal className="mt-14 lg:mt-20">
            <AsOfStatement />
          </Reveal>
        </div>
      </section>

      <Section tone="white" aria-labelledby="keep-title">
        <div className="shell grid gap-12 lg:grid-cols-2 lg:gap-24">
          <Reveal>
            <h2 id="keep-title" className="text-display-lg font-bold text-balance">Kept apart, kept on record</h2>
          </Reveal>
          <Reveal className="space-y-9 text-lg leading-[1.65] text-copy">
            <p><strong className="font-bold text-deep-900">Each trust has its own ledger.</strong> Its entries, cash and return never mix with another’s, even when both belong to one family.</p>
            <p><strong className="font-bold text-deep-900">Changes leave a trail.</strong> The audit record says who changed what and when, and can only be added to.</p>
            <p><strong className="font-bold text-deep-900">Beneficiaries can look without touching.</strong> A read-only login shows the household and nothing else.</p>
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Test it on a return you’ve already filed." body="Bring last year’s trades and compare our schedules with your own working, line by line." />
    </>
  );
}

/** One sale of 150 shares, and the two purchases it used. Bands are drawn to scale. */
function GainTrace() {
  const lots = [
    { d: '12 Feb 2024', q: 100, cost: '₹1,402.00', gain: '₹20,075', term: 'Long term', fill: '#356AE6', top: 0, h: 160 },
    { d: '20 Mar 2026', q: 50, cost: '₹1,488.50', gain: '₹5,713', term: 'Short term', fill: '#C98A1B', top: 220, h: 80 },
  ];
  return (
    <figure className="ui num" aria-label="A sale of 150 shares traced to two purchases">
      <div className="grid gap-6 lg:grid-cols-[17rem_1fr_24rem] lg:gap-0">
        <div className="flex flex-col justify-center rounded-3xl bg-deep-900 p-7 text-white lg:my-[30px] lg:h-[240px] lg:rounded-r-none">
          <p className="text-sm text-muted-dark">Sold on 7 Nov 2026</p>
          <p className="mt-1 text-3xl font-bold tracking-[-0.045em]">150 Infosys</p>
          <p className="mt-1 text-muted-dark">at ₹1,602.75</p>
          <p className="mt-5 border-t border-white/20 pt-4 text-sm text-muted-dark">Gain <span className="ml-1 text-xl font-bold tracking-[-0.03em] text-white">₹25,788</span></p>
        </div>
        <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="hidden h-[300px] w-full lg:block" aria-hidden="true">
          <path d="M0 30C200 30 200 0 400 0V160C200 160 200 190 0 190Z" fill="#356AE6" fillOpacity="0.22" />
          <path d="M0 190C200 190 200 220 400 220V300C200 300 200 270 0 270Z" fill="#C98A1B" fillOpacity="0.28" />
        </svg>
        <ul className="flex flex-col gap-4 lg:gap-[60px]">
          {lots.map((l) => (
            <li key={l.d} className="flex flex-col justify-center rounded-3xl border-l-[10px] bg-mist p-6 lg:rounded-l-none lg:py-0" style={{ borderColor: l.fill, minHeight: l.h }}>
              <div className="flex items-baseline justify-between gap-4"><p className="font-bold tracking-[-0.02em] text-deep-900">{l.q} bought {l.d}</p><p className="text-xl font-bold tracking-[-0.04em] text-deep-900">{l.gain}</p></div>
              <div className="mt-1 flex justify-between gap-4 text-sm text-copy"><span>at {l.cost}</span><span>{l.term}</span></div>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-6 text-xs text-muted">Sample trades. Gains are rounded to the nearest rupee.</figcaption>
    </figure>
  );
}

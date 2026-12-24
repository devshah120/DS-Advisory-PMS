import { jsonLd, pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { Faq } from '@/components/site/ui/Faq';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { PricingRequest } from '@/components/site/interactive/PricingRequest';

export const metadata = pageMetadata({
  title: 'Pricing',
  path: '/pricing',
  description: 'Orbit 360 is priced by quote. See what a quote depends on, which features matter for each kind of user, and send a pricing request in a minute.',
  keywords: ['Portfolio Management Software Pricing', 'Wealth Management Software Cost'],
});

const DRIVERS = [
  ['Portfolios', 'Each person, HUF, trust or company whose investments are kept separately counts as one.'],
  ['People', 'The managers, advisors and analysts who sign in to do the work.'],
  ['Markets', 'India, the United States, or both.'],
  ['History', 'How much past record you’d like brought in, and what shape it’s in.'],
];

const FITS = [
  { t: 'For your own investments', b: 'A single picture of what you own, your real return, and the tax schedules at year end.', s: '1 portfolio' },
  { t: 'For a family', b: 'Separate books for each member, HUF and trust, with one total and one household return.', s: 'A few portfolios' },
  { t: 'For a practice', b: 'Client reviews, reports and an events calendar, with a read-only login for each client.', s: 'Tens of portfolios' },
  { t: 'For a firm', b: 'Several managers with clients of their own, one method throughout, and an audit record.', s: 'Hundreds of portfolios' },
];

/** 2 = you'll use it every week, 1 = now and then, 0 = probably not. */
const WHO = ['Investor', 'Family office', 'Wealth manager', 'Advisor', 'CA or trustee'];
const NEEDS: [string, number[]][] = [
  ['Everything in one place', [2, 2, 2, 2, 2]],
  ['Household totals and returns', [1, 2, 2, 1, 1]],
  ['Returns and benchmarks', [2, 2, 2, 2, 1]],
  ['Corporate actions', [1, 2, 2, 1, 2]],
  ['Review packs', [0, 1, 2, 2, 0]],
  ['Fee invoices', [0, 1, 2, 1, 0]],
  ['Capital gains and Schedule FA', [1, 2, 1, 1, 2]],
  ['Demat reconciliation', [1, 1, 2, 1, 2]],
  ['Market scanner and news', [1, 0, 2, 2, 0]],
];
const WORDS = ['Rarely', 'Sometimes', 'Often'];

const QUESTIONS = [
  { q: 'Why don’t you publish a price?', a: 'Because one investor with a single demat account and a firm with two hundred clients would both be looking at the wrong number. Tell us what you look after and we’ll send you a quote for that.' },
  { q: 'Does asking for a quote commit me to anything?', a: 'No. You’ll get a reply to your question, and what you do next is up to you.' },
  { q: 'Can I bring my existing records?', a: 'Yes. Orbit 360 reads spreadsheets and CSV files from any broker once you’ve matched the columns, along with CAMS and KFintech mutual fund statements and Kotak Neo equity transaction statements. If you have something else, mention it in your request.' },
  { q: 'Can I take my data out again?', a: 'Yes. Holdings download as Excel workbooks and transactions as CSV files, so your records aren’t tied to Orbit 360.' },
  { q: 'What if I start small and grow?', a: 'Portfolios and people can be added as you need them. Ask for the terms in your quote, so there are no surprises later.' },
  { q: 'Can I see it before I decide?', a: 'Please do. A personal demo uses a sample portfolio shaped like yours, so you can judge it without sharing anyone’s data.' },
];

export default function PricingPage() {
  return (
    <>
      <header className="bg-sand pt-[calc(var(--nav-h)+2rem)]">
        <div className="shell">
          <Breadcrumbs items={[{ label: 'Pricing', href: '/pricing' }]} />
          <div className="mt-10 grid gap-6 lg:mt-16 lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-16">
            <h1 className="rise text-display-xl font-bold text-balance">Pay for what you look after</h1>
            <p className="rise text-lg leading-[1.65] text-copy" style={{ animationDelay: '90ms' }}>Orbit 360 is priced by quote. Describe your situation below and we’ll come back with a figure for it.</p>
          </div>
          <div className="rise pb-20 pt-12 lg:pb-28 lg:pt-16" style={{ animationDelay: '160ms' }}>
            <PricingRequest />
          </div>
        </div>
      </header>

      <Section tone="white" aria-labelledby="drives-title">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-24">
          <Reveal>
            <h2 id="drives-title" className="text-display-lg font-bold text-balance">Four things move the price</h2>
          </Reveal>
          <Reveal>
            <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
              {DRIVERS.map(([t, b]) => (
                <div key={t}>
                  <dt className="text-2xl font-bold tracking-[-0.04em] text-deep-900 sm:text-3xl">{t}</dt>
                  <dd className="mt-3 leading-[1.7] text-copy">{b}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </Section>

      <section aria-labelledby="fits-title" className="bg-azure-soft py-20 sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal>
            <h2 id="fits-title" className="max-w-[16ch] text-display-lg font-bold text-balance">Which one sounds like you?</h2>
          </Reveal>
          {/* Each step is wider than the last, as the number of portfolios is. */}
          <ul className="mt-14 space-y-2 lg:mt-20">
            {FITS.map((f, i) => (
              <li key={f.t} className="reveal" style={{ ['--w' as string]: `${64 + i * 12}%` }}>
                <div className="grid gap-x-10 gap-y-3 rounded-2xl bg-white p-6 sm:p-8 lg:w-[var(--w)] lg:grid-cols-[17rem_1fr] lg:items-center">
                  <div>
                    <h3 className="text-xl font-bold tracking-[-0.035em] text-deep-900 sm:text-2xl">{f.t}</h3>
                    <p className="mt-1 text-sm text-muted">{f.s}</p>
                  </div>
                  <p className="leading-[1.65] text-copy">{f.b}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section tone="white" aria-labelledby="needs-title">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="needs-title" className="text-display-lg font-bold text-balance">What you’ll reach for most</h2>
            <p className="lede max-w-measure">How often each kind of user tends to need a feature. It isn’t a list of what’s included: your quote sets that out.</p>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <div className="relative">
              <table className="w-full table-fixed text-left">
                <thead>
                  <tr className="border-b-2 border-deep-900">
                    <th scope="col" className="w-[42%] pb-4 sm:w-[30%]"><span className="sr-only">Feature</span></th>
                    {WHO.map((w) => <th key={w} scope="col" className="pb-4 text-center align-bottom text-sm font-bold tracking-[-0.02em] text-deep-900 sm:text-[0.9375rem]"><span className="inline-block max-sm:rotate-180 max-sm:[writing-mode:vertical-rl]">{w}</span></th>)}
                  </tr>
                </thead>
                <tbody>
                  {NEEDS.map(([t, s]) => (
                    <tr key={t} className="border-b border-line-strong">
                      <th scope="row" className="py-4 pr-3 font-bold leading-snug tracking-[-0.02em] text-deep-900 max-sm:text-[0.9375rem]">{t}</th>
                      {s.map((x, i) => (
                        <td key={i} className="py-4 text-center">
                          <span className="mx-auto grid h-9 w-9 place-items-center" aria-hidden="true">
                            <span className={`rounded-full ${x === 2 ? 'h-6 w-6 bg-azure sm:h-8 sm:w-8' : x === 1 ? 'h-3 w-3 bg-azure/45 sm:h-4 sm:w-4' : 'h-1.5 w-1.5 bg-line-strong'}`} />
                          </span>
                          <span className="sr-only">{WORDS[x]}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-copy" aria-hidden="true">
              <span className="flex items-center gap-3"><span className="h-6 w-6 rounded-full bg-azure" />Often</span>
              <span className="flex items-center gap-3"><span className="h-4 w-4 rounded-full bg-azure/45" />Sometimes</span>
              <span className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-muted-soft" />Rarely</span>
            </p>
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="pfaq-title">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QUESTIONS.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) })} />
        <div className="shell grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="pfaq-title" className="text-display-md font-bold text-balance">Before you ask for a quote</h2>
          </Reveal>
          <Faq items={QUESTIONS} />
        </div>
      </Section>

      <CtaBand title="Rather talk it through?" body="Some set-ups don’t fit a form. Tell us about yours in a demo, or write to the team." />
    </>
  );
}

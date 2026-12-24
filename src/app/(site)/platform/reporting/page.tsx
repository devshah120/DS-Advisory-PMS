import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { AnnotatedPack } from '@/components/site/interactive/AnnotatedPack';

export const metadata = pageMetadata({
  title: 'Client Reporting: Review Packs, Statements and Invoices',
  path: '/platform/reporting',
  description:
    'Quarterly review packs with commentary, holdings statements with working formulas, risk and exposure reports, capital gains, Schedule FA and fee invoices, all drawn from one set of records.',
  keywords: ['Investment Reporting Software', 'Client Review Pack', 'Portfolio Statement PDF Excel'],
});

const LIBRARY = [
  { name: 'Client review pack', asks: 'How did the quarter go?', scope: 'Portfolio or household', as: 'PDF' },
  { name: 'Holdings statement', asks: 'What do we own, and what is it worth?', scope: 'Portfolio or household', as: 'Excel' },
  { name: 'Risk and exposure', asks: 'Are we leaning too far on anything?', scope: 'Portfolio', as: 'PDF' },
  { name: 'Capital gains and Schedule 112A', asks: 'What did we realise this year?', scope: 'Indian portfolio', as: 'Excel' },
  { name: 'Capital gains statement', asks: 'And in the US account?', scope: 'US portfolio', as: 'Excel' },
  { name: 'Schedule FA, table A3', asks: 'What foreign holdings must be declared?', scope: 'US portfolio', as: 'Excel' },
  { name: 'Fee schedule', asks: 'What do we owe, and how was it worked out?', scope: 'Portfolio or household', as: 'PDF' },
];
const PATH = [
  { t: 'Draft', b: 'Choose the portfolio or household and the quarter. Figures are filled in, and AI drafts the commentary from them.' },
  { t: 'Edit', b: 'Change any of it. You know the client, so the last word is yours.' },
  { t: 'Approve', b: 'Someone signs it off by name. Earlier versions stay on file.' },
  { t: 'Send', b: 'Download the PDF and share it the way you already do.' },
];

export default function ReportingPage() {
  return (
    <>
      <header className="bg-sand pb-20 pt-[calc(var(--nav-h)+2rem)] lg:pb-32">
        <div className="shell">
          <Breadcrumbs
            items={[
              { label: 'Features', href: '/platform' },
              { label: 'Client reporting', href: '/platform/reporting' },
            ]}
          />
          <div className="mx-auto mt-12 max-w-4xl text-center lg:mt-20">
            <h1 className="rise text-display-xl font-bold text-balance">Reports people read to the end.</h1>
            <p className="rise mx-auto mt-7 max-w-[36rem] text-lg leading-[1.65] text-copy" style={{ animationDelay: '80ms' }}>
              A good report answers the question the client is about to ask. Here is a review pack page, and why each part is on it.
            </p>
            <div className="rise mt-9 flex flex-wrap justify-center gap-3" style={{ animationDelay: '140ms' }}>
              <ButtonLink href={DEMO_URL} size="lg" arrow>
                Book a Personal Demo
              </ButtonLink>
              <ButtonLink href="#library" variant="secondary" size="lg">
                See all seven reports
              </ButtonLink>
            </div>
          </div>
          <div className="mt-16 lg:mt-24">
            <AnnotatedPack />
          </div>
        </div>
      </header>

      <Section tone="white" id="library" aria-labelledby="lib-title" className="scroll-mt-16">
        <div className="shell">
          <Reveal>
            <h2 id="lib-title" className="max-w-[16ch] text-display-lg font-bold text-balance">
              Seven reports, seven questions
            </h2>
          </Reveal>
          <ul className="mt-12 border-b border-deep-900 lg:mt-16">
            {LIBRARY.map((r) => (
              <li key={r.name} className="grid gap-x-8 gap-y-1 border-t border-deep-900/25 py-6 first:border-deep-900 md:grid-cols-[1.5fr_1.2fr_11rem_4.5rem] md:items-baseline lg:py-8">
                <p className="text-2xl font-bold leading-tight tracking-[-0.035em] text-azure-deep lg:text-[1.75rem]">{r.asks}</p>
                <p className="font-semibold text-deep-900">{r.name}</p>
                <p className="text-[0.9375rem] text-copy">{r.scope}</p>
                <p className="text-[0.9375rem] font-bold text-deep-900 md:text-right">{r.as}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
            <p className="max-w-measure text-sm leading-relaxed text-muted">Transactions also export to CSV. Tax reports are workings for you and your adviser, not tax advice.</p>
            <TextLink href="/platform/tax-reporting">Look closer at the tax reports</TextLink>
          </div>
        </div>
      </Section>

      <Section tone="mist" aria-labelledby="path-title">
        <div className="shell">
          <Reveal>
            <h2 id="path-title" className="max-w-[18ch] text-display-lg font-bold text-balance">
              From quarter end to the client’s inbox
            </h2>
          </Reveal>
          <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-0">
            <span className="absolute left-0 right-0 top-[0.6875rem] h-0.5 bg-deep-900 max-md:hidden" aria-hidden="true" />
            <span className="absolute bottom-6 left-[0.6875rem] top-3 w-0.5 bg-deep-900 md:hidden" aria-hidden="true" />
            {PATH.map((p, i) => (
              <li key={p.t} className="relative max-md:pl-12 md:pr-10">
                <span className={`block h-6 w-6 rounded-full border-[6px] border-deep-900 max-md:absolute max-md:left-0 max-md:top-0.5 ${i === PATH.length - 1 ? 'bg-aqua' : 'bg-white'}`} aria-hidden="true" />
                <h3 className="text-2xl font-bold tracking-[-0.035em] md:mt-7">{p.t}</h3>
                <p className="mt-2 leading-[1.65] text-copy">{p.b}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="xls-title">
        <div className="shell grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:gap-20">
          <Reveal className="ui overflow-hidden rounded-2xl border border-line-strong shadow-float">
            <div className="num flex items-center border-b border-line text-sm">
              <span className="w-16 border-r border-line px-4 py-3 text-muted">E2</span>
              <span className="px-4 py-3 font-semibold text-deep-900">=C2/SUM(C$2:C$20)</span>
            </div>
            <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Sample holdings statement">
              <table className="num w-full min-w-[34rem] text-right text-[0.8125rem]">
                <thead className="bg-paper text-muted">
                  <tr>{['Holding', 'Cost ₹ Cr', 'Value ₹ Cr', 'Gain', 'Weight'].map((x, i) => <th key={x} scope="col" className={`border-b border-r border-line px-4 py-3 font-semibold last:border-r-0 ${i ? '' : 'text-left'}`}>{x}</th>)}</tr>
                </thead>
                <tbody>
                  {[['HDFC Bank', '3.83', '4.62', '20.6%', '9.5%'], ['Microsoft', '3.02', '4.18', '38.4%', '8.6%'], ['Parag Parikh Flexi Cap', '2.73', '3.90', '42.7%', '8.0%'], ['HDFC Corporate Bond', '3.38', '3.86', '14.2%', '7.9%'], ['Vanguard S&P 500 ETF', '2.62', '3.35', '27.9%', '6.9%']].map((r, n) => (
                    <tr key={r[0]}>
                      {r.map((v, c) => c === 0 ? <th key={c} scope="row" className="border-b border-r border-line px-4 py-3 text-left font-semibold text-deep-900">{v}</th> : <td key={c} className={`border-b border-r border-line px-4 py-3 last:border-r-0 ${n === 0 && c === 4 ? 'bg-azure-soft font-bold text-deep-900 shadow-[inset_0_0_0_2px_#356AE6]' : 'text-copy'}`}>{v}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-4 py-3 text-xs text-muted">Sample holdings statement</p>
          </Reveal>
          <Reveal>
            <h2 id="xls-title" className="text-display-md font-bold text-balance">
              Click a cell and see the sum
            </h2>
            <p className="lede mt-5">The holdings statement keeps its formulas. Weights, gains and totals recalculate in Excel, so whoever checks it can follow the arithmetic instead of taking it on trust.</p>
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Read a full pack before you decide." body="We’ll run one on sample data during the demo and go through it page by page." />
    </>
  );
}

import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { LotExplorer } from '@/components/site/interactive/LotExplorer';
import { TaxWorkbook } from '@/components/site/interactive/TaxWorkbook';

export const metadata = pageMetadata({
  title: 'Tax and Capital Gains Reporting',
  path: '/platform/tax-reporting',
  description:
    'Capital gains worked out lot by lot, first in first out, with Schedule 112A detail and grandfathered cost, Schedule FA for US holdings, and a capital gains statement for US portfolios.',
  keywords: ['Capital Gains Report', 'Schedule 112A', 'Schedule FA', 'FIFO Capital Gains India'],
});

const PAID = 980;
const FMV = 1420;
const SOLD = 3400;

export default function TaxReportingPage() {
  return (
    <>
      <PageHero
        tone="white"
        layout="split"
        orbitsClass="-left-[34rem] -bottom-[40rem] w-[60rem] text-chart-3/25 max-lg:hidden"
        crumbs={[
          { label: 'Features', href: '/platform' },
          { label: 'Tax and capital gains', href: '/platform/tax-reporting' },
        ]}
        title="Which shares did you sell?"
        lede="The answer decides the gain, and how long you held them decides the kind. Orbit 360 uses the oldest lot first and shows the working for every sale."
        actions={
          <ButtonLink href={DEMO_URL} size="lg" arrow>
            Book a Personal Demo
          </ButtonLink>
        }
        visual={<LotExplorer />}
      />

      <section aria-labelledby="book-title" className="bg-sand py-20 sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="book-title" className="max-w-[14ch] text-display-lg font-bold text-balance">
              A workbook your accountant can open
            </h2>
            <p className="lede max-w-measure">Each schedule arrives as its own Excel file, with the detail behind the totals. Try the three below.</p>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <TaxWorkbook />
          </Reveal>
        </div>
      </section>

      <Section tone="white" aria-labelledby="gf-title">
        <div className="shell grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-24">
          <Reveal>
            <h2 id="gf-title" className="text-display-md font-bold text-balance">
              Bought before February 2018?
            </h2>
            <p className="lede mt-5">For listed shares and equity funds bought by 31 January 2018, gains up to that day’s fair market value are protected. Enter the value once for each security and Orbit 360 applies the higher permitted cost to every lot that qualifies.</p>
            <dl className="num mt-8 border-b border-line-strong">
              {[['You paid', PAID], ['Fair market value, 31 Jan 2018', FMV], ['You sold at', SOLD], ['Cost used', FMV], ['Gain to report', SOLD - FMV]].map(([k, v], i) => (
                <div key={k as string} className="flex justify-between gap-4 border-t border-line-strong py-3.5">
                  <dt className={i > 2 ? 'font-bold text-deep-900' : 'text-copy'}>{k}</dt>
                  <dd className="font-bold text-deep-900">₹{(v as number).toLocaleString('en-IN')}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-muted">Per share, for an example company.</p>
          </Reveal>
          <Reveal>
            <div className="ui relative h-[24rem] rounded-3xl bg-mist p-6 sm:h-[30rem] sm:p-10" role="img" aria-label="Of a price of ₹3,400, the part up to ₹1,420 is cost and the ₹1,980 above it is the gain.">
              <div className="relative h-full" aria-hidden="true">
                <div className="absolute bottom-0 left-0 w-[58%] rounded-t-2xl bg-azure sm:w-[64%]" style={{ height: '100%' }}>
                  <p className="num p-5 text-white sm:p-7">
                    <span className="block text-sm text-white">Gain to report</span>
                    <span className="text-3xl font-bold tracking-[-0.045em] sm:text-5xl">₹1,980</span>
                  </p>
                </div>
                <div className="absolute bottom-0 left-0 w-[58%] rounded-t-md bg-[#8FAEF2] sm:w-[64%]" style={{ height: `${(FMV / SOLD) * 100}%` }}>
                  <p className="p-4 text-sm font-semibold text-deep-900 sm:px-7">Protected</p>
                </div>
                <div className="absolute bottom-0 left-0 w-[58%] bg-deep-900 sm:w-[64%]" style={{ height: `${(PAID / SOLD) * 100}%` }}>
                  <p className="p-4 text-sm font-semibold text-white sm:px-7">What you paid</p>
                </div>
                {[[SOLD, 'Sold'], [FMV, 'Value in 2018'], [PAID, 'Paid']].map(([v, l]) => (
                  <p key={l as string} className="num absolute right-0 w-[42%] border-t border-deep-900 pt-1.5 text-right text-xs text-copy sm:w-[36%] sm:text-sm" style={{ bottom: `${((v as number) / SOLD) * 100}%`, transform: 'translateY(100%)' }}>
                    <b className="text-deep-900">₹{(v as number).toLocaleString('en-IN')}</b>
                    <span className="block">{l}</span>
                  </p>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="note-title" className="lg:py-28">
        <div className="shell">
          <h2 id="note-title" className="max-w-[20ch] text-display-md font-bold text-balance">What these reports are, and aren’t</h2>
          <div className="mt-8 grid gap-8 leading-[1.7] text-copy md:grid-cols-2 md:gap-16">
            <p>They are workings: every sale, lot, date and rate that led to a figure, laid out for you and your tax adviser to check. The tax estimate is a guide to help you plan.</p>
            <p>They are not tax advice or a filed return. Rules and forms change, and some situations need judgement. Your adviser should review the figures before anything is submitted.</p>
          </div>
        </div>
      </Section>

      <CtaBand title="Start filing season with the working done." body="See a full year of sales, from first purchase to finished schedule, on sample data." />
    </>
  );
}

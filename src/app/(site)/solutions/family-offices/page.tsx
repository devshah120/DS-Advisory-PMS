import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { HouseholdComposer } from '@/components/site/interactive/HouseholdComposer';
import { CurrencyBridge } from '@/components/site/interactive/CurrencyBridge';
import { PORTFOLIOS, cr } from '@/lib/site/demo-book';

export const metadata = pageMetadata({
  title: 'For Family Offices',
  path: '/solutions/family-offices',
  description:
    'See family wealth as a whole and member by member. Orbit 360 consolidates individuals, HUFs and trusts across India and the US, with one true household return and reports for the family or one person.',
  keywords: ['Family Office Software India', 'Family Portfolio Consolidation', 'Household XIRR'],
});

const FEES = [0.2136, 0.1174, 0.0669, 0.0509];

export default function FamilyOfficesPage() {
  return (
    <>
      <PageHero
        tone="blue"
        layout="stage"
        aside
        orbitsClass="hidden"
        crumbs={[{ label: 'Family offices', href: '/solutions/family-offices' }]}
        title="Manage family wealth with complete clarity."
        lede="A family isn’t one investor. It is several, plus an HUF and perhaps a trust, each with accounts of their own. Choose who to include and see what they make together."
        actions={
          <ButtonLink href={DEMO_URL} size="lg" arrow>
            Book a Personal Demo
          </ButtonLink>
        }
        visual={
          <div className="border-t border-deep-900/15 py-14 lg:py-20">
            <HouseholdComposer />
          </div>
        }
      />

      <Section tone="white" aria-labelledby="avg-title">
        <div className="shell grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
          <Reveal>
            <h2 id="avg-title" className="text-display-xl font-bold text-balance">The average of four returns is not the family’s return.</h2>
          </Reveal>
          <Reveal>
            <p className="lede">It treats ₹6.78 crore in the trust as though it mattered as much as Rajiv’s ₹21.36 crore, and ignores when each rupee went in. Orbit 360 puts every deposit and withdrawal into one calculation instead.</p>
            <TextLink href="/resources/why-family-returns-are-not-averages" className="mt-5">The full explanation</TextLink>
          </Reveal>
        </div>
      </Section>

      <section aria-labelledby="fx-title" className="on-dark overflow-hidden bg-deep-900 py-20 text-white sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal className="max-w-3xl">
            <h2 id="fx-title" className="text-display-lg font-bold !text-white text-balance">Some of it is in New York</h2>
            <p className="mt-5 max-w-measure text-lg leading-[1.6] text-muted-dark">Dollar portfolios are kept in dollars and rupee ones in rupees. Only the family total is converted, and the rate it used is shown beside it.</p>
          </Reveal>
          <Reveal className="mt-14 lg:mt-20">
            <CurrencyBridge />
          </Reveal>
        </div>
      </section>

      <Section tone="sand" aria-labelledby="inv-title">
        <div className="shell grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-24">
          <Reveal>
            <h2 id="inv-title" className="text-display-lg font-bold text-balance">One invoice, no argument</h2>
            <p className="lede mt-5">Each member’s fee follows their own schedule, and money added during a quarter is charged only for the days it was invested. The household invoice adds those lines up and shows every one.</p>
          </Reveal>
          <Reveal>
            <figure className="mx-auto max-w-lg bg-white px-7 py-9 font-[Georgia,'Times_New_Roman',serif] text-deep-900 shadow-float sm:px-11 sm:py-12" aria-label="Sample household invoice">
              <p className="text-3xl">Fee invoice</p>
              <p className="mt-1 text-sm text-deep-900/70">Mehta household, October to December 2026</p>
              <table className="num mt-8 w-full text-[0.9375rem]">
                <thead><tr className="border-b border-deep-900 text-xs"><th scope="col" className="py-2 text-left font-normal">Portfolio</th><th scope="col" className="py-2 text-right font-normal">Value</th><th scope="col" className="py-2 text-right font-normal">Fee, ₹ lakh</th></tr></thead>
                <tbody>{PORTFOLIOS.map((p, i) => <tr key={p.name} className="border-b border-deep-900/15"><th scope="row" className="py-3 text-left font-normal">{p.name}</th><td className="py-3 text-right">{cr(p.value)}</td><td className="py-3 text-right">{(FEES[i] * 25).toFixed(2)}</td></tr>)}</tbody>
                <tfoot><tr className="text-lg"><th scope="row" className="pt-4 text-left font-normal">Total</th><td /><td className="pt-4 text-right">{FEES.reduce((s, f) => s + Number((f * 25).toFixed(2)), 0).toFixed(2)}</td></tr></tfoot>
              </table>
              <figcaption className="mt-8 font-sans text-xs text-muted">Sample invoice. Fees shown are illustrative.</figcaption>
            </figure>
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="who-title">
        <div className="shell">
          <Reveal>
            <h2 id="who-title" className="max-w-[16ch] text-display-lg font-bold text-balance">The right view for each person</h2>
          </Reveal>
          <ul className="mt-12 border-b-2 border-deep-900 lg:mt-16">
            {[
              { who: 'The person who runs the office', can: [['Whole family', 'Yes'], ['One member', 'Yes'], ['Make changes', 'Yes']] },
              { who: 'An assigned relationship manager', can: [['Whole family', 'If assigned to them'], ['One member', 'Yes'], ['Make changes', 'As their role allows']] },
              { who: 'The family', can: [['Whole family', 'Their own'], ['One member', 'Yes'], ['Make changes', 'No, read only']] },
            ].map((r) => (
              <li key={r.who} className="grid gap-5 border-t-2 border-deep-900 py-7 lg:grid-cols-[1fr_1.35fr] lg:gap-14 lg:py-9">
                <h3 className="text-xl font-bold tracking-[-0.03em] text-deep-900 lg:text-2xl">{r.who}</h3>
                <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-3">
                  {r.can.map(([k, v]) => (
                    <div key={k} className="max-sm:flex max-sm:justify-between max-sm:gap-6"><dt className="text-sm text-muted">{k}</dt><dd className="font-bold tracking-[-0.015em] text-deep-900 max-sm:text-right sm:mt-1">{v}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <CtaBand title="See your family’s wealth as one." body="Tell us how your family’s accounts are arranged and we’ll set up a sample household to match." />
    </>
  );
}

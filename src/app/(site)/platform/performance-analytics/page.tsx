import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { DefinitionList } from '@/components/site/ui/DefinitionList';
import { XirrExplorer } from '@/components/site/interactive/XirrExplorer';
import { Contribution } from '@/components/site/charts/Contribution';
import { PeriodTable } from '@/components/site/charts/PeriodTable';

export const metadata = pageMetadata({
  title: 'Portfolio Analytics: XIRR, Benchmarks and Contribution',
  path: '/platform/performance-analytics',
  description:
    'See what your money really earned. Orbit 360 measures XIRR from dated cash flows, compares each period with its benchmark, and shows which holdings added to the return and which took away.',
  keywords: ['Portfolio Analytics Software', 'XIRR Calculator Portfolio', 'Portfolio Performance Tracking'],
});

export default function PerformanceAnalyticsPage() {
  return (
    <>
      <header className="bg-gradient-to-b from-azure-soft to-white pb-20 pt-[calc(var(--nav-h)+2rem)] lg:pb-28">
        <div className="shell">
          <Breadcrumbs
            items={[
              { label: 'Features', href: '/platform' },
              { label: 'Portfolio analytics', href: '/platform/performance-analytics' },
            ]}
          />
          <div className="mt-10 grid gap-6 lg:mt-16 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-20">
            <h1 className="rise max-w-[13ch] text-display-xl font-bold text-balance">Did you do well, or just deposit more?</h1>
            <p className="rise max-w-measure text-lg leading-[1.65] text-copy lg:pb-2" style={{ animationDelay: '80ms' }}>
              A growing balance can hide a poor year, and a flat one can hide a good one. Move the deposit and watch the two numbers part ways.
            </p>
          </div>
          <div className="rise mt-12 lg:mt-16" style={{ animationDelay: '160ms' }}>
            <XirrExplorer />
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
            <ButtonLink href={DEMO_URL} size="lg" arrow>
              Book a Personal Demo
            </ButtonLink>
            <TextLink href="/resources/xirr-explained">XIRR explained in five minutes</TextLink>
          </div>
        </div>
      </header>

      <Section tone="white" aria-labelledby="drivers-title" className="lg:pt-24">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.7fr] lg:gap-24">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="drivers-title" className="text-display-lg font-bold text-balance">
              Which holdings did the work?
            </h2>
            <p className="lede mt-5">A holding can double and barely matter if you owned very little of it. Contribution weighs each gain by the money that was invested at the time.</p>
          </Reveal>
          <Reveal>
            <Contribution />
          </Reveal>
        </div>
      </Section>

      <section aria-labelledby="periods-title" className="on-dark bg-deep-800 py-20 text-white sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="periods-title" className="max-w-[15ch] text-display-lg font-bold !text-white text-balance">
              Every period, beside its benchmark
            </h2>
            <p className="max-w-measure text-lg leading-[1.6] text-muted-dark">Indian portfolios are compared with an Indian index and US portfolios with a US one, each in its own currency.</p>
          </Reveal>
          <Reveal className="mt-14 lg:mt-20">
            <PeriodTable />
          </Reveal>
        </div>
      </section>

      <Section tone="paper" aria-labelledby="rules-title">
        <div className="shell">
          <Reveal>
            <h2 id="rules-title" className="max-w-[20ch] text-display-lg font-bold text-balance">
              The rules behind every number
            </h2>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <DefinitionList
              items={[
                { term: 'Deposits are not performance', body: 'Money you add or take out is dated and set aside. Only what the investments did counts towards the return.' },
                { term: 'Short periods stay short', body: 'Anything under a year is shown as it happened. Three good months are never stretched into an annual rate.' },
                { term: 'Periods join up', body: 'Each one opens at the previous close, so no day is counted twice and none is left out.' },
                { term: 'A family is one portfolio', body: 'The household return comes from everybody’s cash flows together. Averaging the members would give a small account the same say as a large one.' },
              ]}
            />
          </Reveal>
          <TextLink href="/solutions/family-offices" className="mt-8">
            Try it with a family of four
          </TextLink>
        </div>
      </Section>

      <CtaBand title="Find out what your money earned." body="Bring one portfolio’s cash flows to the demo and we’ll work through its return together." />
    </>
  );
}

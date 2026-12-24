import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { BookWall } from '@/components/site/interactive/BookWall';
import { QuarterPlan } from '@/components/site/charts/QuarterPlan';

export const metadata = pageMetadata({
  title: 'For Wealth Managers',
  path: '/solutions/wealth-managers',
  description:
    'Run every client portfolio to one standard. Orbit 360 gives wealth managers one ledger per client, one way of measuring returns, corporate actions booked across every portfolio, and quarterly review packs.',
  keywords: ['Wealth Manager Software', 'Wealth Management Software India', 'Client Portfolio Management'],
});

const TOTAL = 36;
const SEES = [
  { who: 'The principal', sees: 36, from: 0, note: 'Every client, and the record of who changed what.' },
  { who: 'A portfolio manager', sees: 14, from: 0, note: 'Their own clients. Nobody else’s appear.' },
  { who: 'A relationship manager', sees: 6, from: 4, note: 'The clients assigned to them.' },
  { who: 'A client', sees: 1, from: 6, note: 'Their own portfolio, read only.' },
];

export default function WealthManagersPage() {
  return (
    <>
      <PageHero
        tone="mist"
        layout="stage"
        aside
        orbitsClass="hidden"
        crumbs={[{ label: 'Wealth managers', href: '/solutions/wealth-managers' }]}
        title="More client clarity. Better portfolio control."
        lede="The tenth client is easy. By the fortieth, one share split means an afternoon of looking up who holds it. Pick an event below and see how long it takes here."
        actions={
          <ButtonLink href={DEMO_URL} size="lg" arrow>
            Book a Personal Demo
          </ButtonLink>
        }
        visual={
          <div className="pb-20 lg:pb-28">
            <BookWall />
          </div>
        }
      />

      <Section tone="white" aria-labelledby="quarter-title">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="quarter-title" className="max-w-[15ch] text-display-lg font-bold text-balance">Most of the quarter looks after itself</h2>
            <p className="lede max-w-measure">What’s left is the part clients pay you for: deciding, checking, and explaining.</p>
          </Reveal>
          <Reveal className="mt-14 lg:mt-20">
            <QuarterPlan />
          </Reveal>
          <TextLink href="/platform/reporting" className="mt-8">How review packs are drafted and approved</TextLink>
        </div>
      </Section>

      <section aria-labelledby="sees-title" className="bg-aqua-soft py-20 sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal className="max-w-3xl">
            <h2 id="sees-title" className="text-display-lg font-bold text-balance">Grow the team without opening every file to it</h2>
          </Reveal>
          <ul className="mt-14 border-b border-deep-900/20 lg:mt-20">
            {SEES.map((s) => (
              <li key={s.who} className="grid gap-5 border-t border-deep-900/20 py-7 lg:grid-cols-[22rem_1fr] lg:items-center lg:gap-14">
                <div>
                  <p className="text-xl font-bold tracking-[-0.03em] text-deep-900 sm:text-2xl">{s.who}</p>
                  <p className="mt-1.5 text-copy">{s.note}</p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="grid flex-1 grid-cols-[repeat(18,minmax(0,1fr))] gap-1 sm:gap-1.5" aria-hidden="true">
                    {Array.from({ length: TOTAL }, (_, i) => (
                      <span key={i} className={`h-5 rounded-[4px] sm:h-7 sm:rounded-md ${i >= s.from && i < s.from + s.sees ? 'bg-deep-900' : 'bg-white/70'}`} />
                    ))}
                  </div>
                  <p className="num w-12 text-right text-4xl font-bold tracking-[-0.05em] text-deep-900">{s.sees}<span className="sr-only"> of {TOTAL} portfolios</span></p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">An example practice with {TOTAL} portfolios.</p>
        </div>
      </section>

      <Section tone="white" aria-labelledby="new-title">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="new-title" className="text-display-lg font-bold text-balance">Taking on a new client</h2>
            <p className="lede mt-5">Usually the worst week of the relationship. This is the whole of it.</p>
          </Reveal>
          <ol className="space-y-14 lg:space-y-20">
            {[
              ['Set the terms.', 'Name, market, benchmark, fee schedule, and the household they belong to.'],
              ['Bring in what they hold.', 'Upload their broker’s spreadsheet, mutual fund statement or contract notes. Match the columns once and save the layout for next time.'],
              ['Prove it.', 'Compare the result with the demat statement. Differences are listed share by share, with a suggested entry to fix each.'],
              ['Send the first report.', 'Holdings, allocation and return, in the same format as everyone else’s.'],
            ].map(([t, b]) => (
              <li key={t}>
                <Reveal>
                  <h3 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.045em] text-deep-900">{t}</h3>
                  <p className="mt-3 max-w-measure text-lg leading-[1.65] text-copy">{b}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <CtaBand title="Bring us your most complicated client." body="We’ll use a made-up version of their portfolio in the demo, so you can judge it on the hard case." />
    </>
  );
}

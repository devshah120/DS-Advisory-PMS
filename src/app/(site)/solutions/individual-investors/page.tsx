import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Orbits } from '@/components/site/ui/Orbits';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { DrawChart } from '@/components/site/charts/DrawChart';
import { Gain } from '@/components/site/previews/AppWindow';
import { seriesFor } from '@/lib/site/sample-data';

export const metadata = pageMetadata({
  title: 'For Individual Investors',
  path: '/solutions/individual-investors',
  description:
    'See every investment you own in one place. Orbit 360 brings shares, mutual funds, ETFs and US holdings together, shows your real return and prepares one consolidated report.',
  keywords: ['Investment Tracker', 'Portfolio Tracker India', 'Track Mutual Funds and Stocks Together'],
});

const OWN = [
  { n: 'Demat account', v: 1.31, d: '14 companies', c: 'bg-azure' },
  { n: 'Mutual funds', v: 0.82, d: '6 schemes', c: 'bg-aqua' },
  { n: 'US shares', v: 0.23, d: '3 companies', c: 'bg-chart-3' },
];
const TOTAL = 2.36;
const LINE = seriesFor('3Y', 80);

export default function IndividualInvestorsPage() {
  return (
    <>
      <header className="relative isolate overflow-hidden bg-azure pb-24 pt-[calc(var(--nav-h)+2rem)] text-white lg:pb-40">
        <Orbits meet={90} satellites={[{ orbit: 0, period: 72 }, { orbit: 3, period: 36 }]} className="absolute -bottom-[34rem] left-1/2 -z-10 w-[70rem] -translate-x-1/2 text-white/35 lg:-bottom-[46rem] lg:w-[96rem]" />
        <div className="on-dark shell">
          <Breadcrumbs dark className="[&_*]:!text-white" items={[{ label: 'Individual investors', href: '/solutions/individual-investors' }]} />
          <div className="mx-auto mt-14 max-w-5xl text-center lg:mt-24">
            <h1 className="rise text-[clamp(2.75rem,7.4vw,6.5rem)] font-bold leading-[1] tracking-[-0.05em] !text-white text-balance">Your investments. Your complete picture.</h1>
            <p className="rise mx-auto mt-8 max-w-[34rem] text-lg leading-[1.6] text-white sm:text-xl" style={{ animationDelay: '80ms' }}>
              Two brokers, a few funds, some shares in the US. You know roughly what you have. Orbit 360 tells you exactly.
            </p>
            <div className="rise mt-10" style={{ animationDelay: '150ms' }}>
              <ButtonLink href={DEMO_URL} variant="light" size="lg" arrow>
                Book a Personal Demo
              </ButtonLink>
            </div>
          </div>
        </div>
      </header>

      <Question q="What do I own?" a="All of it, added up. Accounts stay separate underneath, so you can still see what sits where." tone="bg-white">
        <figure className="ui" aria-label="Sample total across three accounts">
          <p className="num text-[clamp(3.25rem,9vw,7.5rem)] font-bold leading-[0.9] tracking-[-0.065em] text-deep-900">₹2.36 Cr</p>
          <div className="mt-10 flex h-16 gap-1 sm:h-24" aria-hidden="true">
            {OWN.map((o) => <span key={o.n} className={`grow-x h-full rounded-lg first:rounded-l-2xl last:rounded-r-2xl ${o.c}`} style={{ width: `${(o.v / TOTAL) * 100}%` }} />)}
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {OWN.map((o) => (
              <li key={o.n} className="flex items-start gap-3">
                <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-[4px] ${o.c}`} aria-hidden="true" />
                <span><span className="block text-sm text-muted">{o.n}, {o.d}</span><span className="num mt-0.5 block text-lg font-bold tracking-[-0.03em] text-deep-900">₹{o.v.toFixed(2)} Cr</span></span>
              </li>
            ))}
          </ul>
        </figure>
      </Question>

      <Question q="Am I doing well?" a="Your return is worked out from the dates you invested, then set beside the market’s. A big deposit won’t flatter it, and a withdrawal won’t spoil it." tone="bg-mist" flip>
        <figure className="ui rounded-3xl bg-white p-6 shadow-float sm:p-9" aria-label="Sample three-year performance">
          <div className="flex flex-wrap gap-x-12 gap-y-4">
            <div><p className="flex items-center gap-2 text-sm text-muted"><span className="h-0.5 w-5 bg-azure" aria-hidden="true" />You, a year</p><p className="num mt-1 text-4xl font-bold tracking-[-0.05em] text-deep-900">10.3%</p></div>
            <div><p className="flex items-center gap-2 text-sm text-muted"><span className="w-5 border-t-2 border-dashed border-chart-ctx" aria-hidden="true" />Benchmark, a year</p><p className="num mt-1 text-4xl font-bold tracking-[-0.05em] text-muted-soft">7.2%</p></div>
          </div>
          <DrawChart series={LINE.map((d) => d.p)} benchmark={LINE.map((d) => d.b)} height={260} className="mt-8 h-56 sm:h-72" label="Sample portfolio line above its benchmark over three years" />
          <figcaption className="mt-4 text-xs text-muted">Sample data, last three years.</figcaption>
        </figure>
      </Question>

      <Question q="What should I look at?" a="The largest holdings, the ones that moved, and anything with a date coming up. The rest can wait." tone="bg-white">
        <ul className="border-b-2 border-deep-900">
          {[
            { n: 'HDFC Bank', t: '11.4% of everything you own', v: 20.6 },
            { n: 'KEI Industries', t: 'Splits its shares on 7 January', v: -4.1 },
            { n: 'Parag Parikh Flexi Cap', t: 'Your best performer this year', v: 42.7 },
            { n: 'Visa', t: 'Pays a dividend on 12 January', v: 22.1 },
          ].map((x) => (
            <li key={x.n} className="flex items-center justify-between gap-6 border-t-2 border-deep-900 py-6">
              <span><span className="block text-2xl font-bold tracking-[-0.035em] text-deep-900 sm:text-3xl">{x.n}</span><span className="mt-1 block text-copy">{x.t}</span></span>
              <Gain v={x.v} className="text-lg sm:text-xl" />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">Sample holdings. The percentage is the gain or loss on cost.</p>
      </Question>

      <Question q="What do I give my accountant?" a="One Excel file with every sale, the lot it came from and whether the gain is long or short term. If you hold US shares, there is one for Schedule FA too." tone="bg-aqua-soft" flip>
        <div className="ui space-y-3">
          {[['Capital gains, FY 2026-27', 'Excel', '14 sales'], ['Schedule FA, 2026', 'Excel', '3 holdings'], ['Holdings statement', 'Excel', '23 investments']].map(([n, f, d], i) => (
            <Reveal key={n} className="flex items-center gap-5 rounded-2xl bg-white p-5 shadow-card sm:p-7">
              <svg viewBox="0 0 40 50" className="h-12 w-10 shrink-0" fill="none" stroke="#0C7569" strokeWidth="1.8" aria-hidden="true"><path d="M2 2h24l12 12v34H2Z" strokeLinejoin="round" /><path d="M26 2v12h12M10 24h20M10 31h20M10 38h20M20 24v14" /></svg>
              <span className="flex-1"><span className="block text-lg font-bold tracking-[-0.025em] text-deep-900 sm:text-xl">{n}</span><span className="num text-sm text-muted">{d}</span></span>
              <span className="text-sm font-bold text-emerald-deep">{f}</span>
              <span className="sr-only">File {i + 1}</span>
            </Reveal>
          ))}
          <TextLink href="/platform/tax-reporting" className="mt-4">Inside the tax reports</TextLink>
        </div>
      </Question>

      <CtaBand title="Find out exactly where you stand." body="Bring your statements. We’ll show you what they look like as one portfolio." />
    </>
  );
}

function Question({ q, a, tone, flip = false, children }: { q: string; a: string; tone: string; flip?: boolean; children: React.ReactNode }) {
  return (
    <section aria-label={q} className={`py-20 sm:py-28 lg:py-40 ${tone}`}>
      <div className={`shell grid gap-12 lg:items-center lg:gap-24 ${flip ? 'lg:grid-cols-[1.35fr_1fr]' : 'lg:grid-cols-[1fr_1.35fr]'}`}>
        <Reveal className={flip ? 'lg:order-2' : ''}>
          <h2 className="text-display-xl font-bold text-balance">{q}</h2>
          <p className="mt-6 max-w-measure text-lg leading-[1.65] text-copy">{a}</p>
        </Reveal>
        <Reveal className={flip ? 'lg:order-1' : ''}>{children}</Reveal>
      </div>
    </section>
  );
}

import { Check } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { SAMPLE_BOOK, consolidated, sparkline } from '@/lib/site/sample-data';
import { crore, usdM } from '@/lib/site/format';
import { Sparkline } from '@/components/site/charts/Sparkline';
import { SampleTag } from '@/components/site/ui/SampleTag';

const MARKETS = [
  {
    key: 'in',
    glyph: '₹',
    code: 'INR',
    name: 'Indian book',
    venues: ['NSE', 'BSE', 'AMFI'],
    value: crore(SAMPLE_BOOK.india.value),
    xirr: SAMPLE_BOOK.india.xirr,
    points: ['INR portfolio accounting', 'NSE and BSE securities', 'Indian mutual funds', 'AMFI NAV pricing', 'Corporate actions', 'Historical market prices'],
    accent: 'text-chart-1',
    ring: 'ring-chart-1/25',
    seed: 31,
  },
  {
    key: 'us',
    glyph: '$',
    code: 'USD',
    name: 'US book',
    venues: ['NYSE', 'Nasdaq'],
    value: usdM(SAMPLE_BOOK.us.value),
    xirr: SAMPLE_BOOK.us.xirr,
    points: ['USD portfolio accounting', 'US-listed securities', 'US market prices', 'Company fundamentals', 'Portfolio valuation', 'Investment performance'],
    accent: 'text-emerald',
    ring: 'ring-emerald/25',
    seed: 32,
  },
];

export function DualMarket() {
  const c = consolidated();
  return (
    <div className="relative">
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {MARKETS.map((m) => (
          <article key={m.key} className="relative overflow-hidden rounded-[16px] border border-white/10 bg-navy-800/70 p-6 sm:p-8">
            <span className={cn('pointer-events-none absolute -right-4 -top-10 select-none font-display text-[11rem] font-extrabold leading-none opacity-[0.07]', m.key === 'in' ? 'text-[#8FB2E6]' : 'text-emerald-bright')} aria-hidden="true">
              {m.glyph}
            </span>
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={cn('grid h-11 w-11 place-items-center rounded-xl bg-white font-display text-lg font-extrabold ring-4', m.accent, m.ring)} aria-hidden="true">
                  {m.glyph}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{m.name}</h3>
                  <p className="text-xs text-muted-dark">Accounted in {m.code}</p>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-1">
                {m.venues.map((v) => (
                  <span key={v} className="rounded border border-white/15 px-1.5 py-0.5 text-[0.625rem] font-semibold tracking-wide text-white/75">
                    {v}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative mt-7 flex items-end justify-between gap-4 border-y border-white/10 py-5">
              <div>
                <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted-dark">Sample book value</p>
                <p className="num mt-1 font-display text-3xl font-extrabold text-white">{m.value}</p>
                <p className="num mt-1 text-xs text-muted-dark">XIRR {m.xirr.toFixed(1)}% p.a. · in {m.code}</p>
              </div>
              <Sparkline values={sparkline(m.seed, 36, 0.006, 0.02)} width={120} height={44} className="h-11 w-28 [&_path]:stroke-emerald-bright [&_circle]:fill-emerald-bright" />
            </div>
            <ul className="relative mt-5 grid gap-2.5 sm:grid-cols-2">
              {m.points.map((p) => (
                <li key={p} className="flex items-center gap-2 text-sm text-white/80">
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-bright" strokeWidth={2.5} aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <div className="relative mx-auto mt-4 flex max-w-3xl flex-col items-center gap-4 rounded-[16px] border border-white/10 bg-white p-5 text-center sm:flex-row sm:justify-between sm:text-left lg:-mt-2">
        <div className="shrink-0">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted">Consolidated view</p>
          <p className="num mt-1 whitespace-nowrap font-display text-2xl font-extrabold text-navy-900">{crore(c.value)}</p>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-muted">
          Each book keeps its own currency, prices and benchmark. The consolidated figure converts the US book at a stated rate (sample USD/INR {SAMPLE_BOOK.fx.toFixed(2)}).
        </p>
        <SampleTag />
      </div>
    </div>
  );
}

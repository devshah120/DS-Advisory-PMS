import { cn } from '@/lib/site/cn';
import { pct } from '@/lib/site/format';
import { RANGES, seriesFor, windowStats } from '@/lib/site/sample-data';
import { SampleTag } from '@/components/site/ui/SampleTag';

/** Computed from the same seeded sample series the interactive chart draws. */
const HORIZONS = RANGES.map((r) => ({ r, ...windowStats(seriesFor(r)) }));

/** Sample contribution to return, in percentage points over the year (Modified Dietz capital base). */
const CONTRIB = [
  { n: 'HDFC Bank', v: 2.14 },
  { n: 'Infosys', v: 1.62 },
  { n: 'Larsen & Toubro', v: 1.38 },
  { n: 'Parag Parikh Flexi Cap', v: 0.91 },
  { n: 'Titan Company', v: -0.34 },
  { n: 'Asian Paints', v: -0.52 },
];
const MAXC = 2.4;

const LABEL: Record<string, string> = { '1M': '1 month', '3M': '3 months', '6M': '6 months', '1Y': '1 year', '3Y': '3 years', ALL: 'Since inception' };

export function ValuationVsReturn() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Valuation vs return explainer */}
      <article className="rounded-[16px] border border-line bg-paper p-6 sm:p-8 lg:col-span-7">
        <p className="eyebrow">Valuation is not return</p>
        <h3 className="mt-4 text-2xl font-bold">Two different questions, answered separately.</h3>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-muted">Valuation</p>
            <p className="mt-2 font-display text-lg font-bold text-navy-900">What is it worth?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">Quantity × price for every position, in the book’s currency, as of a close. It rises when markets rise — and when the client adds money.</p>
          </div>
          <div className="rounded-xl border border-navy-900 bg-navy-900 p-5 text-white">
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-white/60">Return</p>
            <p className="mt-2 font-display text-lg font-bold">How well did the capital do?</p>
            <p className="mt-2 text-sm leading-relaxed text-white/75">A money-weighted rate over dated cash flows. Deposits and withdrawals are not performance, so they are taken out of the answer.</p>
          </div>
        </div>
        <div className="mt-6 rounded-xl border border-dashed border-line-strong bg-white/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-navy-900">Worked example · FY 2025–26</p>
            <SampleTag label="Illustrative" />
          </div>
          <ol className="num mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <li className="rounded-lg bg-paper p-3">
              <span className="block text-2xs uppercase tracking-[0.1em] text-muted">31 Mar 2025</span>
              <span className="font-semibold text-navy-900">Invest ₹50.00 L</span>
            </li>
            <li className="rounded-lg bg-paper p-3">
              <span className="block text-2xs uppercase tracking-[0.1em] text-muted">30 Sep 2025</span>
              <span className="font-semibold text-navy-900">Add ₹50.00 L</span>
            </li>
            <li className="rounded-lg bg-paper p-3">
              <span className="block text-2xs uppercase tracking-[0.1em] text-muted">31 Mar 2026</span>
              <span className="font-semibold text-navy-900">Valued at ₹1.12 Cr</span>
            </li>
          </ol>
          <div className="mt-4 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <p className="text-muted">
              Value grew from ₹50 L to ₹1.12 Cr — <span className="num font-semibold text-copy">+124%</span>, mostly new money.
            </p>
            <p className="text-muted">
              Money-weighted return (XIRR): <span className="num font-semibold text-emerald-deep">16.22% p.a.</span> on the capital actually invested.
            </p>
          </div>
        </div>
      </article>

      {/* Period performance table */}
      <article className="rounded-[16px] border border-line bg-white p-6 sm:p-8 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Period performance</h3>
          <SampleTag />
        </div>
        <table className="mt-5 w-full text-left text-[0.8125rem] sm:text-sm">
          <caption className="sr-only">Sample portfolio and benchmark returns by horizon</caption>
          <thead>
            <tr className="border-b border-line text-2xs uppercase tracking-[0.1em] text-muted">
              <th scope="col" className="pb-2.5 font-medium">Horizon</th>
              <th scope="col" className="pb-2.5 pl-2 text-right font-medium">Portfolio</th>
              <th scope="col" className="pb-2.5 pl-2 text-right font-medium"><span className="sm:hidden" aria-hidden="true">Bench.</span><span className="sr-only sm:not-sr-only">Benchmark</span></th>
              <th scope="col" className="pb-2.5 pl-2 text-right font-medium">Diff.</th>
            </tr>
          </thead>
          <tbody>
            {HORIZONS.map((h) => (
              <tr key={h.r} className="border-b border-line/70 last:border-0">
                <th scope="row" className="whitespace-nowrap py-3 font-medium text-copy">
                  {LABEL[h.r]}
                  <span className="block text-2xs font-normal text-muted sm:ml-1.5 sm:inline">{h.annualise ? 'p.a.' : 'period'}</span>
                </th>
                <td className="num whitespace-nowrap py-3 pl-2 text-right font-semibold text-navy-900">{pct(h.port)}</td>
                <td className="num whitespace-nowrap py-3 pl-2 text-right text-copy/75">{pct(h.bench)}</td>
                <td className={cn('num whitespace-nowrap py-3 pl-2 text-right font-semibold', h.excess >= 0 ? 'text-emerald-deep' : 'text-loss')}>{pct(h.excess)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-xs leading-relaxed text-muted">Under a year: the period’s money-weighted return. A year or more: annualised XIRR. Short windows are never extrapolated into an annual rate.</p>
      </article>

      {/* Contribution */}
      <article className="rounded-[16px] border border-line bg-white p-6 sm:p-8 lg:col-span-12">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <h3 className="text-lg font-bold">Contribution to return</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Each holding’s share of the portfolio’s return, in percentage points, measured on the capital it actually had at work — its opening weight and any flows during the window — not on today’s weight.
            </p>
            <SampleTag className="mt-4" />
          </div>
          <ul className="space-y-3" aria-label="Sample contribution to return by holding, in percentage points">
            {CONTRIB.map((c) => {
              const w = (Math.abs(c.v) / MAXC) * 50;
              return (
                <li key={c.n} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_5.5rem]">
                  <span className="truncate text-copy/85">{c.n}</span>
                  <span className="relative h-2.5 rounded-full bg-[#F1F0EB]">
                    <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" aria-hidden="true" />
                    <span
                      className={cn('absolute inset-y-0 rounded-[3px]', c.v >= 0 ? 'left-1/2 bg-emerald' : 'right-1/2 bg-loss')}
                      style={{ width: `${w}%` }}
                    />
                  </span>
                  <span className={cn('num whitespace-nowrap text-right font-semibold', c.v >= 0 ? 'text-emerald-deep' : 'text-loss')}>
                    {c.v >= 0 ? '+' : '−'}
                    {Math.abs(c.v).toFixed(2)}
                    <span className="ml-1 text-xs font-medium text-muted">pts</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </article>
    </div>
  );
}

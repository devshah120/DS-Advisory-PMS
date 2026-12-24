'use client';

import { useMemo, useState } from 'react';
import { SERIES, SERIES_END } from '@/lib/site/sample-data';
import { pct } from '@/lib/site/format';
import { xirr } from '@/lib/site/xirr';
import { Slider } from './Slider';

const OPEN = 50;
const YEAR_START = SERIES.findIndex((d) => d.t >= Date.UTC(2025, 11, 18));
const PATH = SERIES.slice(YEAR_START);
const W = 760;
const H = 340;
const day = (t: number) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(t);
const r1 = (n: number) => Math.round(n * 10) / 10;
const lakh = (v: number) => (v >= 100 ? `₹${(v / 100).toFixed(2)} Cr` : `₹${v.toFixed(1)} L`);
/** Opening month of each slider stop, as an index into the year's closes. */
const stop = (week: number) => Math.min(PATH.length - 8, Math.max(1, Math.round((week / 48) * (PATH.length - 8))));

/**
 * One real calculation, not a mock-up: ₹50 lakh follows the sample market for a
 * year and the visitor decides how much more goes in, and when. The balance
 * and the XIRR are recomputed from those two flows.
 */
export function XirrExplorer() {
  const [added, setAdded] = useState(40);
  const [week, setWeek] = useState(20);
  const at = stop(week);

  const m = useMemo(() => {
    const p0 = PATH[0].p;
    const pd = PATH[at].p;
    const step = 2;
    const pts = PATH.map((d, i) => ({ i, put: OPEN + (i >= at ? added : 0), bal: (OPEN * d.p) / p0 + (i >= at ? (added * d.p) / pd : 0) })).filter((d) => d.i % step === 0 || d.i === at || d.i === at - 1 || d.i === PATH.length - 1);
    const end = pts[pts.length - 1].bal;
    const rate = xirr([{ t: PATH[0].t, amount: OPEN }, { t: PATH[at].t, amount: added }], end, SERIES_END) ?? 0;
    return { pts, end, rate, growth: (end / OPEN - 1) * 100, gain: end - OPEN - added };
  }, [added, at]);

  const top = Math.max(...m.pts.map((d) => d.bal)) * 1.12;
  const x = (i: number) => r1((i / (PATH.length - 1)) * W);
  const y = (v: number) => r1(H - (v / top) * H);
  const bal = m.pts.map((d, k) => `${k ? 'L' : 'M'}${x(d.i)} ${y(d.bal)}`).join('');
  const put = `M0 ${y(OPEN)}H${x(at)}V${y(OPEN + added)}H${W}`;

  return (
    <figure className="overflow-hidden rounded-3xl border border-line bg-white shadow-float">
      <div className="grid lg:grid-cols-[22rem_1fr]">
        <div className="flex flex-col border-b border-line p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <p className="text-xl font-bold leading-snug tracking-[-0.03em] text-deep-900">You start the year with ₹50 lakh. Then you add more.</p>
          <Slider id="xirr-added" className="mt-8" label="How much" text={`₹${added} L`} value={added} max={100} step={5} onChange={setAdded} />
          <Slider id="xirr-when" className="mt-5" label="When" text={day(PATH[at].t)} value={week} max={48} onChange={setWeek} />
          <dl className="mt-auto space-y-2 pt-8 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Money put in</dt><dd className="num font-semibold text-deep-900">{lakh(OPEN + added)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Earned by the market</dt><dd className="num font-semibold text-deep-900">{lakh(m.gain)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2"><dt className="text-muted">Balance at year end</dt><dd className="num font-semibold text-deep-900">{lakh(m.end)}</dd></div>
          </dl>
        </div>
        <div className="flex flex-col">
          <div className="grid grid-cols-2">
            <div className="border-r border-line p-6 sm:p-8">
              <p className="text-sm text-muted">Your balance grew</p>
              <p className="num mt-1 text-[clamp(1.875rem,4.6vw,3.75rem)] font-bold leading-none tracking-[-0.05em] text-muted-soft">{pct(m.growth, 1)}</p>
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-sm text-muted">Your money earned</p>
              <p className="num mt-1 text-[clamp(1.875rem,4.6vw,3.75rem)] font-bold leading-none tracking-[-0.05em] text-azure">{pct(m.rate, 1)}</p>
              <p className="mt-2 text-xs text-muted">XIRR, a year</p>
            </div>
          </div>
          <div className="relative mt-auto h-56 sm:h-72 lg:h-[21rem]" role="img" aria-label={`Balance rises to ${lakh(m.end)}, of which ${lakh(OPEN + added)} was money put in.`}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
              <path d={`${bal}V${H}H0Z`} fill="#356AE6" fillOpacity="0.16" />
              <path d={`${put}V${H}H0Z`} fill="#E8EDF4" />
              <path d={put} fill="none" stroke="#8D9BB0" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <path d={bal} fill="none" stroke="#356AE6" strokeWidth="2.25" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="absolute left-5 rounded-md bg-sand py-1 text-xs font-semibold text-copy sm:left-8" style={{ top: `${(y(OPEN / 2) / H) * 100}%` }}>Money you put in</span>
            {added > 0 && (
              <span className={`num absolute bottom-4 text-xs font-semibold text-copy ${week > 30 ? '-translate-x-full -ml-2' : 'ml-2'}`} style={{ left: `${(x(at) / W) * 100}%` }}>
                +₹{added} L on {day(PATH[at].t).slice(0, 6)}
              </span>
            )}
          </div>
        </div>
      </div>
      <figcaption className="border-t border-line px-6 py-4 text-xs text-muted sm:px-8">Sample market path, calculated live as you move the sliders. The return is XIRR over the two dated deposits.</figcaption>
    </figure>
  );
}

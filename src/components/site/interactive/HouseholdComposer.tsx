'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { AS_OF, PORTFOLIOS, TOTAL, cr } from '@/lib/site/demo-book';
import { xirr } from '@/lib/site/xirr';

const INK = ['#356AE6', '#1BA896', '#C98A1B', '#0E5C8C'];
const R = 200;
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Tick the members to look at. The total and the return are recalculated from
 * their dated cash flows, and the average is shown beside it to make the point.
 */
export function HouseholdComposer() {
  const [inView, setInView] = useState(PORTFOLIOS.map(() => true));
  const chosen = PORTFOLIOS.filter((_, i) => inView[i]);
  const total = chosen.reduce((s, p) => s + p.value, 0);
  const rate = xirr(chosen.flatMap((p) => p.flows), total, AS_OF);
  const mean = chosen.length ? chosen.reduce((s, p) => s + p.xirr, 0) / chosen.length : null;
  const one = chosen.length === 1;
  const toggle = (i: number) => setInView((v) => v.map((x, k) => (k === i ? !x : x)));
  const outer = R * Math.sqrt(total / TOTAL);

  return (
    <figure className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16" aria-label="Household return calculator">
      <div>
        <ul className="space-y-2">
          {PORTFOLIOS.map((p, i) => (
            <li key={p.name}>
              <button
                type="button"
                role="checkbox"
                aria-checked={inView[i]}
                onClick={() => toggle(i)}
                className={cn('grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl border px-4 py-4 text-left transition-colors duration-200 sm:px-5', inView[i] ? 'border-transparent bg-white shadow-card' : 'border-line-strong bg-transparent hover:border-deep-900/40')}
              >
                <span className={cn('grid h-7 w-7 place-items-center rounded-lg border-2 text-white transition-colors', inView[i] ? '' : 'border-line-strong bg-white')} style={inView[i] ? { background: INK[i], borderColor: INK[i] } : undefined} aria-hidden="true">
                  {inView[i] && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>
                <span>
                  <span className={cn('block font-bold tracking-[-0.02em]', inView[i] ? 'text-deep-900' : 'text-muted')}>{p.name}</span>
                  <span className="num text-sm text-muted">{p.xirr.toFixed(1)}% a year on their own</span>
                </span>
                <span className={cn('num text-lg font-bold tracking-[-0.03em]', inView[i] ? 'text-deep-900' : 'text-muted-soft')}>{cr(p.value)}</span>
              </button>
            </li>
          ))}
        </ul>
        <dl className="mt-8 grid grid-cols-2 gap-6" aria-live="polite">
          <div>
            <dt className="text-sm text-muted">{one ? 'Their return' : 'Average of their returns'}</dt>
            <dd className={cn('num mt-1 text-[clamp(2rem,4vw,3.25rem)] font-bold leading-none tracking-[-0.05em] text-muted-soft', !one && mean !== null && 'line-through decoration-2')}>{mean === null ? '–' : `${mean.toFixed(1)}%`}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">What the money earned</dt>
            <dd className="num mt-1 text-[clamp(2rem,4vw,3.25rem)] font-bold leading-none tracking-[-0.05em] text-azure">{rate === null ? '–' : `${rate.toFixed(1)}%`}</dd>
          </div>
        </dl>
      </div>
      <div className="relative">
        <svg viewBox="-206 -206 412 412" className="mx-auto w-full max-w-[34rem] overflow-visible" aria-hidden="true">
          <circle r={R} fill="none" stroke="#101B2D" strokeOpacity="0.2" strokeDasharray="3 5" />
          <circle cy={r1(R - outer)} r={r1(Math.max(outer, 0.1))} fill="#fff" stroke="#101B2D" strokeWidth="1.5" className="transition-all duration-700 ease-smooth" />
          {PORTFOLIOS.map((p, i) => {
            const r = R * Math.sqrt(p.value / TOTAL);
            return <circle key={p.name} cy={r1(R - r)} r={r1(r)} fill={INK[i]} fillOpacity={inView[i] ? 0.18 : 0} stroke={INK[i]} strokeWidth="2" strokeOpacity={inView[i] ? 1 : 0.25} strokeDasharray={inView[i] ? undefined : '3 5'} className="transition-all duration-500" />;
          })}
          <circle cy={R} r="8" fill="#23B6A5" stroke="#fff" strokeWidth="3" />
        </svg>
        <p className="pointer-events-none absolute inset-x-0 top-[11%] text-center">
          <span className="block text-sm text-muted">{chosen.length === PORTFOLIOS.length ? 'The household' : chosen.length ? `${chosen.length} of ${PORTFOLIOS.length} portfolios` : 'Nobody selected'}</span>
          <span className="num mt-0.5 block text-[clamp(1.5rem,3vw,2.25rem)] font-bold tracking-[-0.045em] text-deep-900">{cr(total)}</span>
        </p>
      </div>
      <figcaption className="text-xs text-muted lg:col-span-2">Illustrative household, calculated live from eight sample cash flows. Circle areas match portfolio values.</figcaption>
    </figure>
  );
}

'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';
import { rupees } from '@/lib/site/format';
import { Slider } from './Slider';

const PRICE = 1602.75;
const LOTS = [
  { date: '12 Feb 2024', qty: 100, cost: 1402, long: true },
  { date: '20 Mar 2026', qty: 50, cost: 1488.5, long: false },
  { date: '14 Jul 2026', qty: 120, cost: 1571.2, long: false },
];
const HELD = LOTS.reduce((s, l) => s + l.qty, 0);

/** Slide to sell. The oldest lot is used first, and each lot keeps its own cost and term. */
export function LotExplorer() {
  const [sold, setSold] = useState(150);
  let left = sold;
  const rows = LOTS.map((l) => {
    const used = Math.min(l.qty, left);
    left -= used;
    return { ...l, used, gain: used * (PRICE - l.cost) };
  });
  const long = rows.filter((r) => r.long).reduce((s, r) => s + r.gain, 0);
  const short = rows.filter((r) => !r.long).reduce((s, r) => s + r.gain, 0);
  return (
    <figure className="ui rounded-3xl border border-line bg-white p-5 shadow-float sm:p-8" aria-label="First in, first out calculator">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-lg font-bold tracking-[-0.02em] text-deep-900">Infosys, {HELD} shares held</p>
        <p className="num text-sm text-muted">Selling at ₹1,602.75 on 07 Nov 2026</p>
      </div>
      <Slider id="lots-sold" className="mt-6 text-sm" label="Shares sold" text={`${sold} of ${HELD}`} value={sold} max={HELD} step={5} onChange={setSold} />
      <div className="mt-6 flex gap-1.5" aria-hidden="true">
        {rows.map((r) => (
          <div key={r.date} className="relative h-24 overflow-hidden rounded-xl bg-sand sm:h-28" style={{ flex: `${r.qty} 1 0` }}>
            <span className={cn('absolute inset-y-0 left-0 w-full origin-left transition-transform duration-200 ease-out', r.long ? 'bg-azure' : 'bg-chart-3')} style={{ transform: `scaleX(${r.used / r.qty})` }} />
          </div>
        ))}
      </div>
      <table className="mt-5 w-full text-left text-[0.8125rem]">
        <caption className="sr-only">Lots used by this sale</caption>
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="pb-2 font-medium">Lot bought</th>
            <th scope="col" className="pb-2 text-right font-medium max-sm:hidden">Cost a share</th>
            <th scope="col" className="pb-2 text-right font-medium">Used</th>
            <th scope="col" className="pb-2 text-right font-medium">Gain</th>
          </tr>
        </thead>
        <tbody className="num">
          {rows.map((r) => (
            <tr key={r.date} className={cn('border-t border-line transition-colors', !r.used && 'text-muted-soft')}>
              <th scope="row" className="py-3 text-left font-normal">
                <span className="flex items-center gap-2.5">
                  <span className={cn('h-2.5 w-2.5 rounded-[3px]', !r.used ? 'bg-line-strong' : r.long ? 'bg-azure' : 'bg-chart-3')} aria-hidden="true" />
                  <span className={cn('font-semibold', r.used ? 'text-deep-900' : 'text-muted')}>{r.date}</span>
                </span>
              </th>
              <td className="py-3 text-right max-sm:hidden">₹{r.cost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              <td className="py-3 text-right">{r.used} of {r.qty}</td>
              <td className={cn('py-3 text-right font-semibold', r.used ? 'text-deep-900' : '')}>{rupees(r.gain)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-2 grid grid-cols-2 gap-3" aria-live="polite">
        {[['Long-term gain', long, 'border-azure'], ['Short-term gain', short, 'border-chart-3']].map(([k, v, c]) => (
          <div key={k as string} className={cn('border-t-[3px] pt-3', c as string)}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="num mt-0.5 text-2xl font-bold tracking-[-0.04em] text-deep-900 sm:text-[1.75rem]">{rupees(v as number)}</dd>
          </div>
        ))}
      </dl>
      <figcaption className="mt-5 text-xs text-muted">Sample trades. The term depends on how long each lot was held.</figcaption>
    </figure>
  );
}

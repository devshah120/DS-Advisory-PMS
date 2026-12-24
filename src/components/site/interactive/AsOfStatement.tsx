'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';

type Row = { name: string; qty: number; price: number };
type Day = { label: string; full: string; note: string; cash: number; rows: Row[] };
const r = (hdfc: number, bond: number, goldQty: number, gold: number): Row[] => [
  { name: 'HDFC Bank', qty: 25000, price: hdfc },
  { name: 'HDFC Corporate Bond Fund', qty: 600000, price: bond },
  { name: 'Gold BeES', qty: goldQty, price: gold },
];
/** The December total matches the family trust's value elsewhere on the site. */
const DAYS: Day[] = [
  { label: '31 Mar', full: '31 March 2026', note: 'Closing prices for Tuesday 31 March.', cash: 1.2571, rows: r(906.2, 33.05, 80000, 108.4) },
  { label: '30 Jun', full: '30 June 2026', note: 'Closing prices for Tuesday 30 June.', cash: 1.2571, rows: r(938.75, 33.62, 80000, 111.9) },
  { label: '27 Sep', full: '27 September 2026', note: 'That was a Sunday, so prices are from Friday 25 September.', cash: 0.8071, rows: r(962.1, 34.11, 120000, 115.35) },
  { label: '18 Dec', full: '18 December 2026', note: 'Closing prices for Friday 18 December.', cash: 0.8071, rows: r(991.4, 34.6, 120000, 118.2) },
];
const worth = (x: Row) => (x.qty * x.price) / 1e7;
const total = (d: Day) => d.rows.reduce((s, x) => s + worth(x), 0) + d.cash;
const MAX = Math.max(...DAYS.map(total));

/** Pick a past day and read the statement as it stood at that day's close. */
export function AsOfStatement() {
  const [i, setI] = useState(2);
  const d = DAYS[i];
  return (
    <figure className="grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-12" aria-label="Holdings as at a past date">
      <div role="group" aria-label="Date" className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-0 lg:border-b lg:border-white/20">
        {DAYS.map((x, k) => (
          <button key={x.label} type="button" aria-pressed={i === k} onClick={() => setI(k)} className={cn('num min-h-14 cursor-pointer rounded-xl border px-2 font-bold tracking-[-0.03em] transition-colors lg:flex lg:items-center lg:justify-between lg:gap-6 lg:rounded-none lg:border-0 lg:border-t lg:border-white/20 lg:px-0 lg:py-7 lg:text-3xl', i === k ? 'border-white bg-white text-deep-900 lg:bg-transparent lg:text-white' : 'border-white/30 text-muted-dark hover:text-white')}>
            <span className="whitespace-nowrap">{x.label}<span className="max-lg:hidden"> 2026</span></span>
            <span className="hidden h-2 flex-1 lg:block" aria-hidden="true"><span className={cn('block h-2 rounded-full transition-colors', i === k ? 'bg-aqua' : 'bg-white/20')} style={{ width: `${(total(x) / MAX) * 100}%` }} /></span>
          </button>
        ))}
      </div>
      <div className="ui rounded-3xl bg-white p-6 text-copy shadow-float sm:p-10" aria-live="polite">
        <p className="text-xl font-bold tracking-[-0.03em] text-deep-900 sm:text-2xl">Mehta Family Trust</p>
        <p className="mt-1 text-sm text-muted">Holdings at the close of {d.full}</p>
        <table className="num mt-7 w-full text-left text-[0.875rem]">
          <thead><tr className="text-xs text-muted"><th scope="col" className="pb-2 font-medium">Holding</th><th scope="col" className="pb-2 text-right font-medium">Quantity</th><th scope="col" className="pb-2 text-right font-medium max-sm:hidden">Price, ₹</th><th scope="col" className="whitespace-nowrap pb-2 text-right font-medium">Value, ₹ Cr</th></tr></thead>
          <tbody>
            {d.rows.map((x) => (
              <tr key={x.name} className="border-t border-line"><th scope="row" className="py-3.5 pr-3 font-semibold text-deep-900">{x.name}</th><td className="py-3.5 text-right">{x.qty.toLocaleString('en-IN')}</td><td className="py-3.5 text-right max-sm:hidden">{x.price.toFixed(2)}</td><td className="py-3.5 text-right font-semibold text-deep-900">{worth(x).toFixed(2)}</td></tr>
            ))}
            <tr className="border-t border-line"><th scope="row" className="py-3.5 font-semibold text-deep-900">Cash</th><td /><td className="max-sm:hidden" /><td className="py-3.5 text-right font-semibold text-deep-900">{d.cash.toFixed(2)}</td></tr>
          </tbody>
          <tfoot><tr className="border-t-2 border-deep-900"><th scope="row" className="pt-4 text-base font-bold text-deep-900">Total</th><td /><td className="max-sm:hidden" /><td className="pt-4 text-right text-2xl font-bold tracking-[-0.04em] text-deep-900">{total(d).toFixed(2)}</td></tr></tfoot>
        </table>
        <p className="mt-7 rounded-xl bg-mist px-4 py-3 text-sm">{d.note}</p>
      </div>
      <figcaption className="text-xs text-muted-dark lg:col-span-2">Sample trust with sample prices. Forty thousand gold units were bought in August.</figcaption>
    </figure>
  );
}

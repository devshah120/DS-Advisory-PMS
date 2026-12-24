'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';
import { rupees } from '@/lib/site/format';

/**
 * One position, entry by entry. The bonus and the split are real (Bajaj
 * Finance, record date 16 June 2025); the trades and prices are samples.
 */
const ENTRIES = [
  { date: '14 Aug 2024', what: 'Bought 50 shares', note: 'At ₹6,742.00 each. The first lot, with its own date and cost.', change: 50, qty: 50, cost: 337100 },
  { date: '21 Jan 2025', what: 'Bought 30 more', note: 'At ₹7,318.00. A second lot, kept apart from the first.', change: 30, qty: 80, cost: 556640 },
  { date: '16 Jun 2025', what: 'Bonus, 4 for every 1', note: '320 shares arrive for nothing. The total paid stays put, so the average cost falls.', change: 320, qty: 400, cost: 556640 },
  { date: '16 Jun 2025', what: 'Split, 1 into 2', note: 'The same day, and a separate entry. Every share becomes two.', change: 400, qty: 800, cost: 556640 },
  { date: '08 Sep 2025', what: 'Sold 200 shares', note: 'At ₹968.00. Taken from the oldest lot, which still knows what it cost.', change: -200, qty: 600, cost: 421800 },
];
const MAX = 800;

/** Entries scroll on the left; the holding they produce stays in view on the right. */
export function LedgerStory() {
  const [on, setOn] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.6;
      let last = 0;
      items.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top < line) last = i;
      });
      setOn(last);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  const e = ENTRIES[on];
  return (
    <div className="mt-14 grid gap-x-20 lg:mt-20 lg:grid-cols-[1fr_1.1fr]">
      <div className="sticky top-24 z-10 max-lg:-mx-1 lg:top-32 lg:order-2 lg:self-start">
        <figure className="ui rounded-3xl bg-deep-900 p-5 text-white shadow-float sm:p-8" aria-label="The holding after each entry">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-bold tracking-[-0.02em] sm:text-lg">Bajaj Finance</p>
            <p className="num text-xs text-muted-dark sm:text-sm">After {e.date}</p>
          </div>
          <div className="mt-3 flex items-end justify-between gap-6 sm:mt-8">
            <p className="num text-[2.75rem] font-bold leading-none tracking-[-0.055em] sm:text-[5rem]">
              {e.qty}
              <span className="ml-2 text-base font-medium tracking-normal text-muted-dark sm:text-xl">shares</span>
            </p>
            <p className={cn('num rounded-lg px-2.5 py-1 text-sm font-bold sm:text-base', e.change > 0 ? 'bg-aqua/20 text-emerald-bright' : 'bg-white/10 text-white')}>{e.change > 0 ? `+${e.change}` : `−${-e.change}`}</p>
          </div>
          <div className="mt-8 flex h-40 items-end gap-3 max-lg:hidden" aria-hidden="true">
            {ENTRIES.map((x, i) => (
              <span key={i} className={cn('flex-1 origin-bottom rounded-lg transition-[transform,background-color] duration-700 ease-smooth', i === on ? 'bg-azure' : i < on ? 'bg-deep-600' : 'bg-deep-800')} style={{ height: `${(x.qty / MAX) * 100}%`, transform: i <= on ? 'none' : 'scaleY(0.06)' }} />
            ))}
          </div>
          <dl className="num mt-4 grid grid-cols-2 gap-4 border-t border-white/15 pt-4 text-xs sm:mt-8 sm:text-sm">
            <div><dt className="text-muted-dark">Cost of shares held</dt><dd className="mt-1 text-lg font-bold tracking-[-0.03em] sm:text-2xl">{rupees(e.cost)}</dd></div>
            <div><dt className="text-muted-dark">Average cost</dt><dd className="mt-1 text-lg font-bold tracking-[-0.03em] sm:text-2xl">₹{(e.cost / e.qty).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd></div>
          </dl>
        </figure>
      </div>
      <ol className="relative max-lg:mt-6 lg:order-1 lg:pb-24">
        <span className="absolute bottom-0 left-[0.6875rem] top-2 w-px bg-line-strong" aria-hidden="true" />
        {ENTRIES.map((x, i) => (
          <li
            key={i}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="relative grid min-h-[9.5rem] grid-cols-[1.5rem_1fr] gap-5 py-6 lg:min-h-[13.5rem] lg:gap-8 lg:py-10"
          >
            <span className={cn('relative mt-1.5 h-6 w-6 rounded-full border-[6px] transition-colors duration-300', i <= on ? 'border-azure bg-white' : 'border-line-strong bg-white')} aria-hidden="true" />
            <div className={cn('transition-colors duration-300', i === on ? 'text-copy' : 'text-muted')}>
              <p className="num text-sm">{x.date}</p>
              <h3 className={cn('mt-1 text-2xl font-bold tracking-[-0.035em] transition-colors duration-300 sm:text-[2rem]', i === on ? 'text-deep-900' : 'text-muted')}>{x.what}</h3>
              <p className="mt-2 max-w-[26rem] leading-relaxed">{x.note}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted lg:order-3 lg:col-span-2">The bonus and split are real and share a record date of 16 June 2025. The trades and prices are samples.</p>
    </div>
  );
}

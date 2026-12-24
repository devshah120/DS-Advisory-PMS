'use client';

import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/site/cn';

/** Thirty-six invented portfolios, enough to feel like a practice. */
export const BOOKS = [
  'Agarwal', 'Bose', 'Chawla', 'Dalal', 'Desai LLP', 'Fernandes', 'Ghosh', 'Gokhale', 'Gupta HUF',
  'Iyer', 'Iyer HUF', 'Jain', 'Joshi', 'Kapoor', 'Khanna', 'Kulkarni', 'Lal', 'Malhotra',
  'Mehta R.', 'Mehta A.', 'Mehta HUF', 'Mehta Trust', 'Menon', 'Nair', 'Oberoi', 'Pai', 'Patel',
  'Pillai', 'Rao', 'Reddy', 'Sethi', 'Sharma', 'Shetty', 'Sinha', 'Thomas', 'Verma',
];

const n = (v: number) => v.toLocaleString('en-IN');
type Act = { key: string; title: string; terms: string; rule: string; button: string; held: Record<number, number>; after: (q: number) => string };
const ACTS: Act[] = [
  {
    key: 'split', title: 'KEI Industries splits', terms: '2 new shares for every 1', rule: 'A confirmed split books itself.', button: 'Play the morning run',
    held: { 1: 120, 4: 900, 7: 240, 9: 60, 13: 400, 17: 150, 18: 350, 23: 80, 26: 500, 31: 210, 34: 90 }, after: (q) => n(q * 2),
  },
  {
    key: 'dividend', title: 'Infosys pays a dividend', terms: '₹21 a share', rule: 'Ordinary dividends book themselves.', button: 'Play the morning run',
    held: { 0: 300, 2: 150, 3: 80, 5: 400, 6: 220, 9: 500, 10: 200, 12: 60, 14: 340, 16: 100, 18: 1200, 19: 640, 22: 90, 25: 180, 28: 260, 30: 700, 32: 110, 33: 50, 35: 420 }, after: (q) => `+₹${n(q * 21)}`,
  },
  {
    key: 'bonus', title: 'Persistent issues a bonus', terms: '1 free share for every 2', rule: 'A bonus waits for one person to approve it.', button: 'Approve it once',
    held: { 3: 200, 8: 140, 11: 60, 18: 250, 20: 100, 24: 320, 27: 80, 29: 440 }, after: (q) => n(q * 1.5),
  },
];

/** Choose an event, then watch it reach every portfolio that holds the share. */
export function BookWall() {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const act = ACTS[i];
  const count = Object.keys(act.held).length;
  const pick = (k: number) => {
    setI(k);
    setDone(false);
  };
  let order = -1;
  return (
    <figure className="grid gap-10 lg:grid-cols-[17rem_1fr] xl:grid-cols-[20rem_1fr] xl:gap-14" aria-label="One corporate action booked across many portfolios">
      <div className="flex flex-col">
        <div role="group" aria-label="Corporate action" className="border-b border-deep-900/20">
          {ACTS.map((a, k) => (
            <button key={a.key} type="button" aria-pressed={i === k} onClick={() => pick(k)} className="group flex w-full cursor-pointer items-center gap-4 border-t border-deep-900/20 py-4 text-left">
              <span className={cn('h-9 w-1.5 shrink-0 rounded-full transition-colors', i === k ? 'bg-azure' : 'bg-deep-900/10 group-hover:bg-deep-900/30')} aria-hidden="true" />
              <span>
                <span className={cn('block font-bold tracking-[-0.02em]', i === k ? 'text-deep-900' : 'text-copy')}>{a.title}</span>
                <span className="text-sm text-muted">{a.terms}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="mt-8 lg:mt-auto lg:pt-10">
          <p className="num text-[clamp(3.5rem,6vw,5rem)] font-bold leading-[0.9] tracking-[-0.06em] text-deep-900">{count}</p>
          <p className="mt-3 max-w-[18rem] text-copy" aria-live="polite">{done ? 'portfolios updated, from one entry.' : `of ${BOOKS.length} portfolios hold it. ${act.rule}`}</p>
          <button type="button" onClick={() => setDone(!done)} className="mt-6 inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl bg-deep-900 px-5 font-bold text-white transition-colors hover:bg-deep-700">
            {done ? 'Start again' : act.button}
            {done ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
      <ul className="ui num grid grid-cols-3 gap-1.5 min-[440px]:grid-cols-4 sm:grid-cols-6 sm:gap-2" aria-label="Portfolios">
        {BOOKS.map((name, k) => {
          const q = act.held[k];
          if (q) order += 1;
          const on = q && done;
          return (
            <li
              key={name}
              style={{ transitionDelay: on ? `${order * 45}ms` : '0ms' }}
              className={cn('flex h-[4.5rem] flex-col justify-between rounded-xl px-2.5 py-2 transition-colors duration-300 sm:h-[5.25rem] sm:py-2.5 xl:px-3', on ? 'bg-azure text-white' : q ? 'bg-white text-deep-900 shadow-card' : 'bg-white/45 text-muted')}
            >
              <span className={cn('truncate text-xs xl:text-[0.8125rem]', q ? 'font-semibold' : '')}>{name}</span>
              {q ? <span className="text-sm font-bold tracking-[-0.03em] sm:text-base">{on ? act.after(q) : n(q)}</span> : <span className="sr-only">does not hold it</span>}
            </li>
          );
        })}
      </ul>
      <figcaption className="text-xs text-muted lg:col-start-2">Sample portfolios and events. Figures are shares held, or rupees received for the dividend.</figcaption>
    </figure>
  );
}

'use client';

import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Fragment } from 'react';
import { cn } from '@/lib/site/cn';

const LAYERS = [
  { k: 'Sources', title: 'Activity in', items: ['Zerodha Kite trades', 'Contract notes', 'Mutual fund statements', 'Manual entries'] },
  { k: 'Ledger', title: 'System of record', items: ['Buys, sells, cash', 'Dividends', 'Splits, bonuses', 'Demergers'], strong: true },
  { k: 'Holdings', title: 'Replayed', items: ['Quantity per lot', 'FIFO cost basis', 'Cash balance', 'Household merge'] },
  { k: 'Valuation', title: 'Priced daily', items: ['Exchange closes', 'AMFI NAVs', 'Book currency', 'Daily snapshots'] },
  { k: 'Analytics', title: 'Measured', items: ['XIRR · period MWRR', 'Benchmarks', 'Contribution', 'Allocation'] },
  { k: 'Reporting', title: 'Delivered', items: ['Review packs', 'Fee reports', 'Tax reports', 'PDF · Excel'] },
];

/** Ledger-first architecture: every downstream figure is derived, never typed in. */
export function Architecture() {
  return (
    <figure aria-label="Orbit360 architecture: sources feed the ledger; holdings, valuation, analytics and reporting are derived from it">
      <ol className="grid items-stretch gap-2 lg:grid-cols-[repeat(6,minmax(0,1fr))]">
        {LAYERS.map((l, i) => (
          <Fragment key={l.k}>
            <motion.li
              className={cn(
                'relative flex flex-col rounded-[14px] border p-5',
                l.strong ? 'border-navy-900 bg-navy-900 text-white shadow-float' : 'border-line bg-white',
              )}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px -10% 0px' }}
              transition={{ duration: 0.5, delay: i * 0.09, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className={cn('num text-2xs font-bold', l.strong ? 'text-emerald-bright' : 'text-muted-soft')}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={cn('mt-3 font-display text-lg font-bold', l.strong && 'text-white')}>{l.k}</h3>
              <p className={cn('text-xs font-medium', l.strong ? 'text-white/60' : 'text-muted')}>{l.title}</p>
              <ul className="mt-4 space-y-1.5">
                {l.items.map((it) => (
                  <li key={it} className={cn('text-[0.8125rem]', l.strong ? 'text-white/85' : 'text-copy/80')}>
                    {it}
                  </li>
                ))}
              </ul>
              {i < LAYERS.length - 1 && (
                <span className="absolute -bottom-[0.95rem] left-1/2 z-10 grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full border border-line bg-paper text-muted lg:-right-[0.95rem] lg:bottom-auto lg:left-auto lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0" aria-hidden="true">
                  <ArrowDown className="h-3 w-3 lg:hidden" />
                  <ArrowRight className="hidden h-3 w-3 lg:block" />
                </span>
              )}
            </motion.li>
          </Fragment>
        ))}
      </ol>
      <figcaption className="mt-6 text-sm text-muted">
        Corrections are made to the ledger, and everything to its right is recomputed — a holding is never edited directly.
      </figcaption>
    </figure>
  );
}

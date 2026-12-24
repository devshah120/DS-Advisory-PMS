'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { buttonBase, buttonSizes, buttonVariants } from '@/components/site/ui/Button';

const ROWS = [
  { n: 'Infosys', ledger: 270, demat: 270 },
  { n: 'Larsen & Toubro', ledger: 740, demat: 780, fix: 'Missing buy, 40 shares, added on 03 Nov 2026' },
  { n: 'Bajaj Finance', ledger: 600, demat: 600 },
  { n: 'Titan Company', ledger: 90, demat: 90 },
  { n: 'KEI Industries', ledger: 230, demat: 230 },
];

/** The ledger against the demat file, line by line, with the difference put right by an entry. */
export function Reconciler() {
  const [fixed, setFixed] = useState(false);
  return (
    <figure className="ui overflow-hidden rounded-3xl border border-line bg-white shadow-float" aria-label="Sample demat reconciliation">
      <div className={cn('flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors duration-500 sm:px-7', fixed ? 'bg-aqua-soft' : 'bg-sand')} aria-live="polite">
        <p className="font-bold tracking-[-0.02em] text-deep-900">{fixed ? 'All five holdings agree' : 'Four agree, one doesn’t'}</p>
        <p className="text-xs text-copy">Sample file, 18 Dec 2026</p>
      </div>
      <table className="num w-full text-right text-sm">
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="px-5 py-3 text-left font-medium sm:px-7">Holding</th>
            <th scope="col" className="px-2 py-3 font-medium">Ledger</th>
            <th scope="col" className="px-2 py-3 font-medium">Demat</th>
            <th scope="col" className="py-3 pl-2 pr-5 font-medium sm:pr-7">Difference</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => {
            const l = r.fix && fixed ? r.demat : r.ledger;
            const d = r.demat - l;
            return (
              <tr key={r.n} className={cn('border-t border-line transition-colors duration-500', d && 'bg-[#FBF3E6]')}>
                <th scope="row" className="px-5 py-3.5 text-left font-semibold text-deep-900 sm:px-7">{r.n}</th>
                <td className="px-2 py-3.5">{l}</td>
                <td className="px-2 py-3.5">{r.demat}</td>
                <td className="py-3.5 pl-2 pr-5 sm:pr-7">{d ? <span className="font-bold text-[#8A5A16]">{d} short</span> : <><Check className="ml-auto h-4 w-4 text-emerald-deep" strokeWidth={2.5} aria-hidden="true" /><span className="sr-only">None</span></>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex min-h-[5.5rem] flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-4 sm:px-7">
        <p className="max-w-[17rem] text-[0.8125rem] leading-snug text-copy">{fixed ? 'Missing buy of 40 Larsen & Toubro shares, now in the ledger with its date.' : 'The demat record holds 40 more shares of Larsen & Toubro than the ledger.'}</p>
        <button type="button" onClick={() => setFixed(!fixed)} className={cn(buttonBase, buttonSizes.md, fixed ? buttonVariants.secondary : buttonVariants.accent)}>{fixed ? 'Start again' : 'Add the missing buy'}</button>
      </div>
    </figure>
  );
}

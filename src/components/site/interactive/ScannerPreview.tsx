'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';
import { sparkline } from '@/lib/site/sample-data';
import { Sparkline } from '@/components/site/charts/Sparkline';
import { Gain } from '@/components/site/previews/AppWindow';

const ROWS = [
  { n: 'Persistent Systems', s: 'Technology', p: '₹5,884.10', d: 3.4, y: 96, held: true, w: false },
  { n: 'Pidilite Industries', s: 'Materials', p: '₹3,012.75', d: 2.8, y: 88, held: false, w: true },
  { n: 'Larsen & Toubro', s: 'Industrials', p: '₹3,702.40', d: 2.1, y: 84, held: true, w: false },
  { n: 'Trent', s: 'Consumer', p: '₹5,240.00', d: 1.9, y: 47, held: false, w: false },
  { n: 'Sun Pharma', s: 'Healthcare', p: '₹1,811.35', d: 1.6, y: 79, held: true, w: false },
  { n: 'Siemens', s: 'Industrials', p: '₹3,120.60', d: 1.2, y: 62, held: false, w: true },
  { n: 'Asian Paints', s: 'Materials', p: '₹2,486.40', d: -0.6, y: 31, held: false, w: true },
  { n: 'KEI Industries', s: 'Industrials', p: '₹3,978.40', d: -1.9, y: 55, held: true, w: false },
];
const SCOPES = [
  { k: 'all', label: 'All market' },
  { k: 'held', label: 'Held by clients' },
  { k: 'watch', label: 'On a watchlist' },
] as const;

export function ScannerPreview() {
  const [scope, setScope] = useState<(typeof SCOPES)[number]['k']>('all');
  const show = (r: (typeof ROWS)[number]) => scope === 'all' || (scope === 'held' ? r.held : r.w);
  return (
    <figure className="ui rounded-3xl border border-line bg-white shadow-float" aria-label="Sample market scanner">
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2 border-b border-line p-4 sm:px-7">
        {SCOPES.map((s) => (
          <button key={s.k} type="button" aria-pressed={scope === s.k} onClick={() => setScope(s.k)} className={cn('h-11 cursor-pointer rounded-xl px-4 text-sm font-bold transition-colors sm:px-5', scope === s.k ? 'bg-deep-900 text-white' : 'text-copy hover:bg-mist')}>{s.label}</button>
        ))}
      </div>
      <table className="num w-full text-left text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="px-4 pb-2 pt-4 font-medium sm:px-7">Company</th>
            <th scope="col" className="pb-2 pt-4 font-medium max-md:hidden">Sector</th>
            <th scope="col" className="pb-2 pt-4 font-medium max-lg:hidden">Three months</th>
            <th scope="col" className="pb-2 pt-4 font-medium max-sm:hidden">Place in 52-week range</th>
            <th scope="col" className="pb-2 pt-4 text-right font-medium">Close</th>
            <th scope="col" className="px-4 pb-2 pt-4 text-right font-medium sm:px-7">Day</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, i) => (
            <tr key={r.n} className={cn('border-t border-line transition-opacity duration-300', !show(r) && 'opacity-20')} aria-hidden={!show(r)}>
              <th scope="row" className="px-4 py-3.5 font-semibold text-deep-900 sm:px-7">{r.n}</th>
              <td className="py-3.5 text-copy max-md:hidden">{r.s}</td>
              <td className="py-2 max-lg:hidden"><Sparkline values={sparkline(60 + i, 30, r.d > 0 ? 0.0035 : -0.002, 0.012)} positive={r.d > 0} width={120} height={26} className="h-7 w-32" /></td>
              <td className="py-3.5 pr-8 max-sm:hidden"><span className="relative block h-1 w-full max-w-[11rem] rounded-full bg-line"><span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-azure" style={{ left: `${r.y}%` }} /></span><span className="sr-only">{r.y}% of the way from low to high</span></td>
              <td className="py-3.5 text-right font-semibold text-deep-900">{r.p}</td>
              <td className="px-4 py-3.5 text-right sm:px-7"><Gain v={r.d} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="border-t border-line px-4 py-4 text-xs text-muted sm:px-7">Sample data. Prices and movements are illustrative.</figcaption>
    </figure>
  );
}

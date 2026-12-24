'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';
import { ASSET_CLASSES, share } from '@/lib/site/demo-book';
import { seriesFor, windowStats, type Range } from '@/lib/site/sample-data';
import { DrawChart } from '@/components/site/charts/DrawChart';

const NOTES = [
  { key: 'who', title: 'Whose quarter it is', body: 'A pack covers one portfolio or a whole household, for the quarter you choose.' },
  { key: 'returns', title: 'Returns, on a stated basis', body: 'Under a year, the return for the period. A year or more, an annual rate. The page says which.' },
  { key: 'chart', title: 'Against the benchmark', body: 'The same line you see on screen, so nobody is asked to reconcile two charts.' },
  { key: 'mix', title: 'Where the money sits', body: 'Allocation by asset class, always adding up to 100%.' },
  { key: 'words', title: 'Commentary you sign off', body: 'AI writes a first draft from this portfolio’s own figures. You edit it, then mark it approved. Every version is kept.' },
];
const serif = 'font-[Georgia,"Times_New_Roman",serif]';
const YEAR = seriesFor('1Y', 90);
const ROWS = ([['Six months, period', '6M'], ['One year', '1Y'], ['Since start, a year', 'ALL']] as [string, Range][]).map(([label, r]) => ({ label, ...windowStats(seriesFor(r)) }));
const MIX = ['#101B2D', '#3A5578', '#7C8DA5', '#AEBBCB', '#D5DDE7'];

/** The review pack at reading size, with each part of the page explained in the margin. */
export function AnnotatedPack() {
  const [on, setOn] = useState<string>('returns');
  const part = (k: string) => ({
    onPointerEnter: () => setOn(k),
    className: cn('-mx-4 rounded-lg px-4 py-3 transition-[background-color,box-shadow] duration-300', on === k ? 'bg-azure-soft shadow-[inset_3px_0_0_#356AE6]' : ''),
  });
  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
      <figure aria-label="Sample review pack page">
        <div className={cn('mx-auto max-w-[42rem] bg-white px-7 py-9 text-deep-900 shadow-float sm:px-12 sm:py-14', serif)}>
          <div {...part('who')}>
            <div className="h-1 w-12 bg-deep-900" aria-hidden="true" />
            <p className="mt-6 text-[1.75rem] leading-tight sm:text-4xl">Quarterly review</p>
            <p className="mt-2 text-sm text-deep-900/70 sm:text-base">Mehta household, October to December 2026</p>
          </div>
          <div {...part('returns')}>
            <table className="num w-full text-sm sm:text-[0.9375rem]">
              <thead>
                <tr className="border-b border-deep-900 text-left text-xs">
                  <th scope="col" className="py-2 font-normal">Return</th>
                  <th scope="col" className="py-2 text-right font-normal">Household</th>
                  <th scope="col" className="py-2 text-right font-normal">Benchmark</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.label} className="border-b border-deep-900/15">
                    <th scope="row" className="py-2.5 text-left font-normal">{r.label}</th>
                    <td className="py-2.5 text-right">{r.port.toFixed(2)}%</td>
                    <td className="py-2.5 text-right">{r.bench.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div {...part('chart')}>
            <DrawChart series={YEAR.map((d) => d.p)} benchmark={YEAR.map((d) => d.b)} color="#101B2D" height={170} end={false} className="h-32 sm:h-40" label="Sample one-year line against benchmark" />
          </div>
          <div {...part('mix')}>
            <div className="flex h-3" aria-hidden="true">{ASSET_CLASSES.map((a, i) => <span key={a.label} style={{ width: `${share(a.value)}%`, background: MIX[i] }} />)}</div>
            <p className="num mt-3 text-[0.8125rem] leading-relaxed text-deep-900/80">{ASSET_CLASSES.map((a) => `${a.label} ${share(a.value).toFixed(1)}%`).join(', ')}</p>
          </div>
          <div {...part('words')}>
            <p className="text-[0.9375rem] leading-[1.7] sm:text-base">Bank holdings did most of the work this quarter. We trimmed two smaller positions and moved the proceeds into corporate bonds, which takes fixed income to just under eight per cent.</p>
          </div>
        </div>
        <figcaption className="mt-4 text-center text-xs text-muted">Sample page. Figures and commentary are illustrative.</figcaption>
      </figure>
      <ol className="self-center border-b border-line-strong">
        {NOTES.map((n) => {
          const lit = on === n.key;
          return (
            <li key={n.key} className="border-t border-line-strong">
              <button type="button" aria-pressed={lit} onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(n.key)} onFocus={() => setOn(n.key)} onClick={() => setOn(n.key)} className="block w-full cursor-pointer py-5 text-left">
                <span className={cn('block text-xl font-bold tracking-[-0.03em] transition-colors', lit ? 'text-azure-deep' : 'text-deep-900')}>{n.title}</span>
                <span className="mt-1.5 block leading-relaxed text-copy">{n.body}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

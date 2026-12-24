'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';
import { ACCOUNTS, TOTAL, cr, share } from '@/lib/site/demo-book';

const R = 200;
const MEET = -Math.PI / 4;
const U = { x: Math.cos(MEET), y: Math.sin(MEET) };
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Area is proportional to value: every circle is drawn inside the total, touching it at one point. */
const radius = (v: number) => R * Math.sqrt(v / TOTAL);
const TINT = ['#356AE6', '#1BA896', '#C98A1B', '#8493A9'];

/**
 * The household's accounts as circles inside the whole, sized by value. The
 * list beside it is the control and the text version of the chart.
 */
export function NestedOrbits({ className }: { className?: string }) {
  const [on, setOn] = useState<number | null>(null);
  const active = on ?? 0;
  return (
    <div className={cn('grid items-center gap-10 md:grid-cols-[1.15fr_1fr] lg:gap-14', className)}>
      <svg viewBox="-206 -206 412 412" className="w-full overflow-visible" role="img" aria-label={`Sample household of ${cr(TOTAL)}: ${ACCOUNTS.map((a) => `${a.label} ${share(a.value).toFixed(1)}%`).join(', ')}.`}>
        <circle r={R} fill="#FFFFFF" stroke="#101B2D" strokeWidth="1.5" />
        {ACCOUNTS.map((a, i) => {
          const r = radius(a.value);
          const lit = i === active;
          return (
            <circle
              key={a.label}
              cx={r1((R - r) * U.x)}
              cy={r1((R - r) * U.y)}
              r={r1(r)}
              fill={TINT[i]}
              fillOpacity={lit ? 0.92 : 0.1}
              stroke={TINT[i]}
              strokeWidth={lit ? 0 : 1.5}
              className="cursor-pointer transition-[fill-opacity] duration-300"
              onPointerEnter={() => setOn(i)}
              onClick={() => setOn(i)}
            />
          );
        })}
        <circle cx={r1(R * U.x)} cy={r1(R * U.y)} r="7" fill="#23B6A5" stroke="#fff" strokeWidth="3" />
        <text x="-92" y="114" className="fill-muted text-[13px] font-medium">Everything together</text>
        <text x="-93" y="148" className="num fill-deep-900 text-[31px] font-bold tracking-[-0.04em]">{cr(TOTAL)}</text>
      </svg>
      <ul className="border-b border-line-strong">
        {ACCOUNTS.map((a, i) => {
          const lit = i === active;
          return (
            <li key={a.label} className="border-t border-line-strong">
              <button
                type="button"
                aria-pressed={lit}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(i)}
                onFocus={() => setOn(i)}
                onClick={() => setOn(i)}
                className="grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-baseline gap-x-3 py-4 text-left"
              >
                <span className={cn('h-2.5 w-2.5 rounded-full transition-transform duration-300', lit && 'scale-150')} style={{ background: TINT[i] }} aria-hidden="true" />
                <span className={cn('font-bold tracking-[-0.02em] transition-colors', lit ? 'text-deep-900' : 'text-copy')}>{a.label}</span>
                <span className="num font-bold text-deep-900">{cr(a.value)}</span>
                <span className="col-start-2 text-sm text-muted">{a.holdings.length} {a.label === 'Cash' ? 'currencies' : 'holdings'}</span>
                <span className="num text-right text-sm text-muted">{share(a.value).toFixed(1)}%</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

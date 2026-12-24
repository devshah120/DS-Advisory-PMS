'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';
import { Reveal } from '@/components/site/ui/Motion';

/** Each reason is a bearing on the dial. */
const REASONS = [
  { title: 'Complete visibility', body: 'Shares, funds, ETFs, gold and cash, in India and the US. One total, and a way into every part of it.' },
  { title: 'Organized investments', body: 'Portfolios sit inside families, and every position belongs to someone. Nothing floats in a shared spreadsheet.' },
  { title: 'Performance intelligence', body: 'Returns account for when money came in and went out, so a good year and a big deposit never look alike.' },
  { title: 'Professional reporting', body: 'Review packs, statements and tax schedules, laid out to be read by clients and checked by accountants.' },
  { title: 'Connected workflows', body: 'A stock split is matched to every portfolio that held the share. You approve one thing, not forty.' },
  { title: 'Modern technology', body: 'Two-factor sign-in, permissions by role, and an audit trail of changes. It all runs in the browser.' },
];
const STEP = 360 / REASONS.length;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A 360° dial: the pointer swings to the reason being read. */
export function WhyDial() {
  const [on, setOn] = useState(0);
  // Keeps turning the short way round instead of unwinding.
  const [turn, setTurn] = useState(0);
  const go = (i: number) => {
    if (i === on) return;
    let d = ((i - on) * STEP) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    setTurn(turn + d);
    setOn(i);
  };
  return (
    <section aria-labelledby="why-title" className="overflow-hidden bg-paper py-20 sm:py-28 lg:py-36">
      <div className="shell grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10">
        <div className="relative order-2 lg:order-1 lg:-ml-56 xl:-ml-64">
          <svg viewBox="-300 -300 600 600" className="w-full overflow-visible max-lg:mx-auto max-lg:max-w-md" aria-hidden="true">
            {Array.from({ length: 180 }, (_, k) => {
              const a = (k * 2 * Math.PI) / 180;
              const major = k % 30 === 0;
              const r0 = major ? 262 : k % 5 === 0 ? 274 : 281;
              return <path key={k} d={`M${r1(Math.cos(a) * r0)} ${r1(Math.sin(a) * r0)}L${r1(Math.cos(a) * 290)} ${r1(Math.sin(a) * 290)}`} stroke="#101B2D" strokeOpacity={major ? 0.8 : 0.28} strokeWidth={major ? 2 : 1} />;
            })}
            <circle r="236" fill="#FFFFFF" stroke="#C6D0DD" />
            <g className="transition-transform duration-1000 ease-smooth" style={{ transform: `rotate(${turn}deg)` }}>
              <path d={`M0 0L${r1(236 * Math.cos(-Math.PI / 6))} ${r1(236 * Math.sin(-Math.PI / 6))}A236 236 0 0 1 ${r1(236 * Math.cos(Math.PI / 6))} ${r1(236 * Math.sin(Math.PI / 6))}Z`} fill="#E4ECFD" />
              {[236, 190, 148, 110, 76, 46].map((r, i) => (
                <circle key={r} cx={236 - r} r={r} fill="none" stroke="#356AE6" strokeOpacity={0.25 + i * 0.14} strokeWidth="1.4" />
              ))}
              <circle cx="236" r="11" fill="#23B6A5" stroke="#fff" strokeWidth="4" />
            </g>
          </svg>
        </div>
        <div className="order-1 lg:order-2">
          <Reveal>
            <h2 id="why-title" className="max-w-[12ch] text-display-lg font-bold text-balance">
              Built around the way wealth works.
            </h2>
          </Reveal>
          <ul className="mt-10 border-b border-line-strong lg:mt-12">
            {REASONS.map((r, i) => {
              const open = on === i;
              return (
                <li key={r.title} className="border-t border-line-strong">
                  <button type="button" aria-expanded={open} onClick={() => go(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && go(i)} onFocus={() => go(i)} className="block w-full cursor-pointer py-4 text-left">
                    <span className={cn('block text-xl font-bold tracking-[-0.03em] transition-colors duration-300 sm:text-2xl', open ? 'text-deep-900' : 'text-muted-soft')}>{r.title}</span>
                    <span className={cn('grid transition-[grid-template-rows] duration-500 ease-smooth', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                      <span className="overflow-hidden">
                        <span className="block max-w-[30rem] pt-2 leading-[1.65] text-copy">{r.body}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';

type Block = { name: string; shares: number; price: number; tone?: 'blue' | 'teal' };
type Kind = { key: string; label: string; term: string; after: Block[]; cash?: number; says: string };

const BEFORE: Block = { name: 'Held', shares: 400, price: 1400 };
const PAID = BEFORE.shares * BEFORE.price;
const KINDS: Kind[] = [
  { key: 'split', label: 'Stock split', term: '2 new shares for every 1', after: [{ name: 'After', shares: 800, price: 700 }], says: 'Twice the shares at half the cost each. What was paid hasn’t moved.' },
  { key: 'bonus', label: 'Bonus issue', term: '1 free share for every 2', after: [{ name: 'After', shares: 600, price: PAID / 600 }], says: 'Two hundred shares arrive for nothing, so the average cost of each falls.' },
  { key: 'dividend', label: 'Dividend', term: '₹18 a share', after: [{ name: 'After', shares: 400, price: 1400 }], cash: 7200, says: 'The holding stays as it was. The cash goes to the client’s balance on the day it is due.' },
  { key: 'demerger', label: 'Demerger', term: '1 new company share for every 1', after: [{ name: 'Parent', shares: 400, price: 1234.8 }, { name: 'New company', shares: 400, price: 165.2, tone: 'teal' }], says: 'One holding becomes two, and the original cost is shared between them.' },
];
const inr = (v: number, dp = 0) => v.toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const SCALE = { x: 800, y: 1400 };

function Shape({ blocks, label }: { blocks: Block[]; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative flex h-52 flex-col justify-end gap-1 border-b-2 border-l-2 border-deep-900 pl-1 pt-2 sm:h-72">
        {[...blocks].reverse().map((b) => (
          <div
            key={b.name}
            className={cn('relative min-h-[1.75rem] rounded-r-md transition-[width,height] duration-700 ease-smooth', b.tone === 'teal' ? 'bg-aqua' : 'bg-azure')}
            style={{ width: `${(b.shares / SCALE.x) * 100}%`, height: `${(b.price / SCALE.y) * 100}%` }}
          />
        ))}
      </div>
      <p className="mt-3 text-sm font-bold text-deep-900">{label}</p>
      <ul className="num mt-1 space-y-0.5 text-[0.8125rem] text-copy">
        {blocks.map((b) => (
          <li key={b.name} className="flex items-center gap-2">
            {blocks.length > 1 && <span className={cn('h-2.5 w-2.5 shrink-0 rounded-[3px]', b.tone === 'teal' ? 'bg-aqua' : 'bg-azure')} aria-hidden="true" />}
            <span>{blocks.length > 1 && `${b.name}: `}{inr(b.shares)} shares at ₹{inr(b.price, 2)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A holding drawn as a rectangle: shares across, cost per share up. Its area is
 * what was paid, so a split visibly changes the shape and not the size.
 */
export function ActionExplorer() {
  const [i, setI] = useState(0);
  const k = KINDS[i];
  return (
    <figure className="overflow-hidden rounded-3xl border border-line bg-white shadow-float" aria-label="What each corporate action does to a holding">
      <div role="group" aria-label="Corporate action" className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
        {KINDS.map((x, n) => (
          <button key={x.key} type="button" aria-pressed={i === n} onClick={() => setI(n)} className={cn('min-h-14 cursor-pointer border-line px-4 py-4 font-bold tracking-[-0.02em] transition-colors max-sm:[&:nth-child(-n+2)]:border-b max-sm:[&:nth-child(odd)]:border-r sm:border-r sm:last:border-r-0', i === n ? 'bg-deep-900 text-white' : 'text-copy hover:bg-mist')}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_19rem] lg:gap-14">
        <div className="ui flex gap-6 sm:gap-10">
          <Shape blocks={[BEFORE]} label="Before" />
          <Shape blocks={k.after} label="After" />
        </div>
        <div className="flex flex-col" aria-live="polite">
          <p className="text-sm text-muted">{k.term}</p>
          <p className="mt-2 text-xl font-bold leading-snug tracking-[-0.03em] text-deep-900">{k.says}</p>
          <dl className="num mt-8 space-y-3 border-t border-line pt-4 text-sm lg:mt-auto">
            <div className="flex justify-between"><dt className="text-muted">Paid before</dt><dd className="font-bold text-deep-900">₹{inr(PAID)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Paid after</dt><dd className="font-bold text-deep-900">₹{inr(PAID)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Cash received</dt><dd className={cn('font-bold', k.cash ? 'text-emerald-deep' : 'text-deep-900')}>₹{inr(k.cash ?? 0)}</dd></div>
          </dl>
        </div>
      </div>
      <figcaption className="border-t border-line px-6 py-4 text-xs text-muted sm:px-10">Width is the number of shares and height is the average cost of one, so the area is what was paid. Sample figures. Tax rules can treat cost differently, for bonus shares in particular.</figcaption>
    </figure>
  );
}

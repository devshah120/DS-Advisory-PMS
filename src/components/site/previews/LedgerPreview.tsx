'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/site/cn';
import { rupees } from '@/lib/site/format';
import { Frame, Pill } from './Frame';

/**
 * Sample ledger for one position. The corporate actions are real (Bajaj
 * Finance's 4:1 bonus and 1:2 split, record date 16 June 2025); the trades,
 * prices and client are illustrative. SPLIT and BONUS rows carry the share
 * delta, and FIFO cost is carried through both, as in the product.
 */
export const LEDGER = [
  { d: '14 Aug 2024', type: 'BUY', tone: 'blue' as const, desc: '50 sh @ ₹6,742.00', delta: 50, qty: 50, cost: 337_100 },
  { d: '21 Jan 2025', type: 'BUY', tone: 'blue' as const, desc: '30 sh @ ₹7,318.00', delta: 30, qty: 80, cost: 556_640 },
  { d: '16 Jun 2025', type: 'BONUS', tone: 'amber' as const, desc: '4 for every 1 held', delta: 320, qty: 400, cost: 556_640 },
  { d: '16 Jun 2025', type: 'SPLIT', tone: 'amber' as const, desc: 'Face value ₹2 → ₹1', delta: 400, qty: 800, cost: 556_640 },
  { d: '08 Sep 2025', type: 'SELL', tone: 'neutral' as const, desc: '200 sh @ ₹968.00 · FIFO', delta: -200, qty: 600, cost: 421_800 },
];

const CLOSE = 1_012.4;
const MAXQ = 800;

export function LedgerPreview({ className }: { className?: string }) {
  const last = LEDGER[LEDGER.length - 1];
  const value = last.qty * CLOSE;
  return (
    <Frame title="Bajaj Finance · ledger" path="R. Kapoor / Transactions" active="transactions" market="IN" label="Sample transaction ledger showing how entries build a holding" className={className}>
      <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
        <ol className="relative">
          <span className="absolute bottom-3 left-[7px] top-3 w-px bg-line-strong" aria-hidden="true" />
          {LEDGER.map((r, i) => (
            <motion.li
              key={r.d + r.type}
              className="relative grid grid-cols-[16px_1fr_auto] items-start gap-3 py-2"
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '0px 0px -10% 0px' }}
              transition={{ duration: 0.45, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className={cn('relative z-10 mt-1 h-[15px] w-[15px] rounded-full border-[3px] border-white ring-1', r.delta > 0 ? 'bg-chart-1 ring-chart-1/40' : 'bg-navy-800 ring-navy-800/40', (r.type === 'BONUS' || r.type === 'SPLIT') && 'bg-chart-3 ring-chart-3/40')} aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill tone={r.tone}>{r.type}</Pill>
                  <span className="num text-[0.625rem] text-muted">{r.d}</span>
                </div>
                <p className="mt-1 text-[0.6875rem] text-copy/85">{r.desc}</p>
              </div>
              <div className="text-right">
                <p className={cn('num text-[0.6875rem] font-semibold', r.delta > 0 ? 'text-emerald-deep' : 'text-copy')}>
                  {r.delta > 0 ? '+' : '−'}
                  {Math.abs(r.delta).toLocaleString('en-IN')}
                </p>
                <p className="num text-[0.625rem] text-muted">→ {r.qty.toLocaleString('en-IN')} sh</p>
              </div>
            </motion.li>
          ))}
        </ol>
        <div className="flex flex-col gap-2">
          <div className="rounded-xl border border-line bg-[#FBFAF8] p-3">
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-muted">Running quantity</p>
            <div className="mt-3 flex h-24 items-end gap-1.5" role="img" aria-label="Quantity after each ledger entry: 50, 80, 400, 800, 600 shares">
              {LEDGER.map((r, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <motion.div
                    className={cn('w-full origin-bottom rounded-t-[4px]', i === LEDGER.length - 1 ? 'bg-navy-900' : 'bg-chart-1/70')}
                    style={{ height: `${Math.max(4, (r.qty / MAXQ) * 80)}px` }}
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.3 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <span className="num text-[0.5625rem] text-muted">{r.qty}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-navy-900 p-3 text-white">
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-white/60">Resulting holding</p>
            <dl className="mt-2 space-y-1.5 text-[0.6875rem]">
              <div className="flex justify-between"><dt className="text-white/70">Quantity</dt><dd className="num font-semibold">{last.qty} sh</dd></div>
              <div className="flex justify-between"><dt className="text-white/70">Remaining FIFO cost</dt><dd className="num font-semibold">{rupees(last.cost)}</dd></div>
              <div className="flex justify-between"><dt className="text-white/70">Value at ₹{CLOSE.toFixed(2)}</dt><dd className="num font-semibold">{rupees(value)}</dd></div>
              <div className="flex justify-between border-t border-white/10 pt-1.5"><dt className="text-white/70">Unrealised gain</dt><dd className="num font-semibold text-emerald-bright">+{rupees(value - last.cost)}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </Frame>
  );
}

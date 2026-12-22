'use client';

import { motion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, GitBranch, RefreshCw, Coins } from 'lucide-react';
import { crore, pct, usdM } from '@/lib/site/format';
import { SAMPLE_BOOK, consolidated, seriesFor } from '@/lib/site/sample-data';
import { CountUp } from '@/components/site/ui/Motion';
import { Donut, Legend } from '@/components/site/charts/Donut';
import { StaticLine } from '@/components/site/charts/StaticLine';
import { Delta, Frame, Panel, Pill } from './Frame';

const ALLOC = [
  { label: 'Indian equity', value: 48.6, color: '#2F64A8' },
  { label: 'US equity', value: 29.4, color: '#16866A' },
  { label: 'Mutual funds', value: 11.2, color: '#D08A2E' },
  { label: 'ETFs', value: 7.9, color: '#A0559A' },
  { label: 'Cash', value: 2.9, color: '#C9CCD1' },
];

const SECTORS = [
  { label: 'Financial services', v: 27.4 },
  { label: 'Information technology', v: 21.8 },
  { label: 'Consumer', v: 14.6 },
  { label: 'Industrials', v: 11.9 },
  { label: 'Healthcare', v: 8.3 },
];

const ACTIVITY = [
  { icon: ArrowDownLeft, kind: 'Buy', text: 'Larsen & Toubro · 220 sh', meta: 'Mehta Family Trust', tone: 'blue' as const },
  { icon: Coins, kind: 'Dividend', text: 'HDFC Bank · ₹41,580 credited', meta: 'R. Kapoor', tone: 'green' as const },
  { icon: GitBranch, kind: 'Corp. action', text: 'Split booked · 2 lots adjusted', meta: '3 portfolios', tone: 'amber' as const },
  { icon: ArrowUpRight, kind: 'Sell', text: 'Costco Wholesale · 40 sh', meta: 'S. Iyer (US)', tone: 'neutral' as const },
  { icon: RefreshCw, kind: 'Valuation', text: 'Daily snapshot completed', meta: '42 portfolios', tone: 'navy' as const },
];

const MOVERS = [
  { n: 'Infosys', t: 'INFY', v: 1.84 },
  { n: 'Microsoft', t: 'MSFT', v: 0.92 },
  { n: 'Titan Company', t: 'TITAN', v: -0.71 },
  { n: 'Visa', t: 'V', v: 0.38 },
];

const perf = seriesFor('ALL', 90);

export function PortfolioDashboard() {
  const c = consolidated();
  const item = (i: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay: 0.35 + i * 0.08, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <Frame title="Portfolio overview" path="Firm book" label="Sample Orbit360 portfolio dashboard with illustrative data">
      <motion.div {...item(0)} className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[0.6875rem] text-muted">Consolidated value · as of 18 Dec 2026 close</p>
          <p className="num mt-0.5 font-display text-[1.75rem] font-extrabold leading-none tracking-tight text-navy-900 sm:text-[2rem]">
            <CountUp value={c.value} format={(v) => crore(v)} />
          </p>
        </div>
        <div className="flex gap-5 text-right">
          <div>
            <p className="text-[0.625rem] uppercase tracking-[0.1em] text-muted">Invested</p>
            <p className="num text-sm font-bold text-navy-900">{crore(c.invested)}</p>
          </div>
          <div>
            <p className="text-[0.625rem] uppercase tracking-[0.1em] text-muted">Unrealised gain</p>
            <p className="num text-sm font-bold text-emerald-deep">
              {crore(c.gain)} <span className="font-semibold">({pct(c.gainPct, 1)})</span>
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { k: 'India book', cur: 'INR', v: crore(SAMPLE_BOOK.india.value), d: (SAMPLE_BOOK.india.value / SAMPLE_BOOK.india.invested - 1) * 100 },
          { k: 'US book', cur: 'USD', v: usdM(SAMPLE_BOOK.us.value), d: (SAMPLE_BOOK.us.value / SAMPLE_BOOK.us.invested - 1) * 100 },
          { k: 'XIRR · India', cur: 'p.a.', v: `${SAMPLE_BOOK.india.xirr.toFixed(1)}%`, sub: 'Since inception' },
          { k: 'XIRR · US', cur: 'p.a.', v: `${SAMPLE_BOOK.us.xirr.toFixed(1)}%`, sub: 'In USD' },
        ].map((t, i) => (
          <motion.div key={t.k} {...item(i + 1)} className="rounded-xl border border-line bg-[#FBFAF8] p-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[0.6875rem] font-medium text-muted">{t.k}</p>
              <span className="rounded bg-white px-1 text-[0.5625rem] font-bold tracking-wide text-muted ring-1 ring-line">{t.cur}</span>
            </div>
            <p className="num mt-1 font-display text-base font-bold text-navy-900">{t.v}</p>
            <p className="mt-0.5 text-[0.625rem] text-muted">{t.d !== undefined ? <Delta v={t.d} /> : t.sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-2 grid gap-2 lg:grid-cols-[1.35fr_1fr]">
        <motion.div {...item(5)}>
          <Panel
            title="Performance · since inception"
            aside={
              <span className="flex items-center gap-3 text-[0.625rem] text-muted">
                <span className="flex items-center gap-1">
                  <span className="h-[2px] w-3 bg-navy-800" aria-hidden="true" />
                  Portfolio
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 border-t border-dashed border-chart-ctx" aria-hidden="true" />
                  Benchmark
                </span>
              </span>
            }
          >
            <StaticLine
              series={perf.map((d) => d.p)}
              benchmark={perf.map((d) => d.b)}
              height={120}
              className="h-[104px] w-full sm:h-[120px]"
              ariaLabel="Sample since-inception performance, portfolio against benchmark"
            />
          </Panel>
        </motion.div>
        <motion.div {...item(6)}>
          <Panel title="Asset allocation" className="h-full">
            <div className="flex items-center gap-3">
              <Donut
                data={ALLOC}
                size={96}
                thickness={12}
                ariaLabel="Sample asset allocation"
                center={<span className="text-[0.5625rem] font-semibold uppercase tracking-wider text-muted">5 classes</span>}
              />
              <Legend data={ALLOC} />
            </div>
          </Panel>
        </motion.div>
      </div>

      <div className="mt-2 grid gap-2 md:grid-cols-[1fr_1.15fr_0.85fr]">
        <motion.div {...item(7)}>
          <Panel title="Sector · equity sleeve" className="h-full">
            <ul className="space-y-2">
              {SECTORS.map((s, i) => (
                <li key={s.label}>
                  <div className="flex justify-between text-[0.6875rem]">
                    <span className="text-copy/80">{s.label}</span>
                    <span className="num font-semibold text-navy-900">{s.v.toFixed(1)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-[#F1F0EB]">
                    <motion.div
                      className="h-full origin-left rounded-full bg-chart-1"
                      style={{ width: `${(s.v / 30) * 100}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.8, delay: 0.9 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </motion.div>
        <motion.div {...item(8)}>
          <Panel title="Recent activity" className="h-full">
            <ul className="divide-y divide-line/80">
              {ACTIVITY.map((a) => (
                <li key={a.text} className="flex items-center gap-2.5 py-1.5 first:pt-0 last:pb-0">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-paper text-navy-800" aria-hidden="true">
                    <a.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.6875rem] font-medium text-copy">{a.text}</p>
                    <p className="truncate text-[0.625rem] text-muted">{a.meta}</p>
                  </div>
                  <Pill tone={a.tone}>{a.kind}</Pill>
                </li>
              ))}
            </ul>
          </Panel>
        </motion.div>
        <motion.div {...item(9)} className="hidden md:block">
          <Panel title="Movers in book" className="h-full">
            <ul className="space-y-2.5">
              {MOVERS.map((m) => (
                <li key={m.t} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[0.6875rem] font-medium text-copy">{m.n}</p>
                    <p className="text-[0.5625rem] font-semibold tracking-wide text-muted">{m.t}</p>
                  </div>
                  <Delta v={m.v} className="text-[0.6875rem]" />
                </li>
              ))}
            </ul>
          </Panel>
        </motion.div>
      </div>
    </Frame>
  );
}

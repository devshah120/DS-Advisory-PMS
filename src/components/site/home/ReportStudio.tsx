'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { HOLDINGS, HOUSEHOLD, TOTAL, cr, share } from '@/lib/site/demo-book';
import { rupees } from '@/lib/site/format';
import { Reveal } from '@/components/site/ui/Motion';
import { TextLink, buttonBase, buttonSizes, buttonVariants } from '@/components/site/ui/Button';
import { SALE_LOTS, SALE_PRICE } from './JourneyVisual';

const REPORTS = [
  { key: 'gains', name: 'Capital gains', about: 'Each sale matched to its lots, first in first out', format: 'Excel' },
  { key: 'pack', name: 'Client review pack', about: 'The quarter in performance, allocation and commentary', format: 'PDF' },
  { key: 'holdings', name: 'Holdings statement', about: 'Every position valued, with working formulas', format: 'Excel' },
  { key: 'fees', name: 'Fee schedule', about: 'Fees by portfolio, or one invoice for a household', format: 'PDF' },
] as const;
type Key = (typeof REPORTS)[number]['key'];
const STEPS = ['Reading the ledger', 'Working out the figures', 'Laying out the report'];

/** Choose a report, run it, watch it fill in. */
export function ReportStudio() {
  const [key, setKey] = useState<Key>('gains');
  const [run, setRun] = useState(0);
  const [step, setStep] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reduce = useReducedMotion();
  const report = REPORTS.find((r) => r.key === key)!;
  const busy = step !== null;

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStep(null);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const generate = () => {
    stop();
    if (reduce) return setRun((r) => r + 1);
    setStep(0);
    timers.current = [
      setTimeout(() => setStep(1), 520),
      setTimeout(() => setStep(2), 1040),
      setTimeout(() => {
        setStep(null);
        setRun((r) => r + 1);
      }, 1560),
    ];
  };

  return (
    <section aria-labelledby="reports-title" className="overflow-hidden bg-sand py-20 sm:py-28 lg:py-36">
      <div className="shell grid gap-14 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <div>
          <Reveal>
            <h2 id="reports-title" className="max-w-[11ch] text-display-lg font-bold text-balance">
              Complex financial data. Clearer reports.
            </h2>
            <p className="lede mt-6 max-w-measure">Pick a report and run it. This is sample data, but the layout and the working are what the product gives you.</p>
          </Reveal>
          <div role="radiogroup" aria-label="Report" className="mt-10 border-b border-deep-900/15">
            {REPORTS.map((r) => {
              const on = r.key === key;
              const Icon = r.format === 'PDF' ? FileText : FileSpreadsheet;
              return (
                <label key={r.key} className="group flex cursor-pointer items-center gap-4 border-t border-deep-900/15 py-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-azure">
                  <input
                    type="radio"
                    name="report"
                    className="sr-only"
                    checked={on}
                    onChange={() => {
                      stop();
                      setKey(r.key);
                    }}
                  />
                  <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors duration-300', on ? 'bg-azure text-white' : 'bg-white text-deep-700 group-hover:text-azure')} aria-hidden="true">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold tracking-[-0.025em] text-deep-900">{r.name}</span>
                    <span className="block text-sm leading-snug text-copy">{r.about}</span>
                  </span>
                  <span className="text-sm font-semibold text-muted">{r.format}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" onClick={generate} disabled={busy} aria-busy={busy} className={cn(buttonBase, buttonVariants.accent, buttonSizes.lg, 'min-w-[13.5rem]')}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {busy ? 'Generating' : 'Generate report'}
            </button>
            <TextLink href="/platform/tax-reporting">Tax reporting in detail</TextLink>
          </div>
          <p className="mt-8 max-w-measure text-sm leading-relaxed text-muted">Tax reports help you and your adviser prepare. They are not tax advice, and the filing remains yours.</p>
        </div>

        <div className="relative min-h-[26rem] lg:min-h-[42rem]">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${key}-${run}`}
              initial={{ y: 40, opacity: 0, rotate: 0.6 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: -20, opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={cn('transition-[filter,opacity] duration-300', busy && 'opacity-25 blur-[2px]')}
            >
              {report.format === 'PDF' ? <Paper>{key === 'pack' ? <Pack /> : <Fees />}</Paper> : <Sheet name={key === 'gains' ? 'capital-gains.xlsx' : 'holdings.xlsx'}>{key === 'gains' ? <Gains /> : <Holdings />}</Sheet>}
            </motion.div>
          </AnimatePresence>
          <div className={cn('pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200', busy ? 'opacity-100' : 'opacity-0')}>
            <div role="status" className="w-64 rounded-2xl bg-white p-5 shadow-float">
              <p className="text-sm font-bold text-deep-900">{busy ? STEPS[step] : ''}</p>
              <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
                <span className="block h-full origin-left rounded-full bg-azure transition-transform duration-500 ease-out" style={{ transform: `scaleX(${busy ? (step + 1) / 3 : 0})` }} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* PDF: the house style of the product's printed reports, serif and one ink. */
function Paper({ children }: { children: React.ReactNode }) {
  return <div className='mx-auto max-w-[34rem] rounded-lg bg-white p-6 font-[Georgia,"Times_New_Roman",serif] text-[#1B365D] shadow-float sm:p-12'>{children}</div>;
}
const row = (i: number) => ({ initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.2 + i * 0.045, duration: 0.3 } });

function Pack() {
  const lines: [string, string, string][] = [
    ['Quarter to date', '4.82%', '3.10%'],
    ['Financial year to date', '9.37%', '6.05%'],
    ['One year', '12.97%', '7.18%'],
    ['Since start, a year', '15.60%', '11.24%'],
  ];
  return (
    <>
      <div className="h-1 w-10 bg-[#1B365D]" />
      <p className="mt-6 text-[1.75rem] leading-tight">Quarterly review</p>
      <p className="mt-1 text-sm text-[#1B365D]/70">{HOUSEHOLD.name}, October to December 2026. Sample.</p>
      <table className="num mt-8 w-full text-sm">
        <thead><tr className="border-b border-[#1B365D] text-left"><th scope="col" className="py-2 font-normal">Performance</th><th scope="col" className="py-2 text-right font-normal">Portfolio</th><th scope="col" className="py-2 text-right font-normal">Benchmark</th></tr></thead>
        <tbody>{lines.map(([a, b, c], i) => <motion.tr key={a} {...row(i)} className="border-b border-[#1B365D]/15"><td className="py-2.5">{a}</td><td className="py-2.5 text-right">{b}</td><td className="py-2.5 text-right">{c}</td></motion.tr>)}</tbody>
      </table>
      <p className="mt-8 text-sm">Allocation</p>
      <div className="mt-2 flex h-4 gap-px">{[64.3, 14.9, 8.2, 7.9, 4.7].map((w, i) => <span key={w} className="grow-x h-full bg-[#1B365D]" style={{ width: `${w}%`, opacity: 1 - i * 0.18 }} />)}</div>
      <motion.p {...row(6)} className="mt-8 text-[0.9375rem] leading-[1.7]">The household gained in a quarter when new money was still being put to work. Shares led; the bond fund did its job of moving very little.</motion.p>
      <motion.p {...row(8)} className="mt-8 border-t border-[#1B365D]/20 pt-3 text-xs text-[#1B365D]/70">Sample page. Commentary marked approved.</motion.p>
    </>
  );
}

function Fees() {
  const f: [string, number, number][] = [['Rajiv Mehta', 21.36, 1.0], ['Anita Mehta', 11.74, 1.0], ['Mehta HUF', 8.92, 0.75], ['Mehta Family Trust', 6.78, 0.75]];
  const fee = (v: number, r: number) => (v * 1e7 * r) / 100 / 4;
  return (
    <>
      <div className="h-1 w-10 bg-[#1B365D]" />
      <p className="mt-6 text-[1.75rem] leading-tight">Fee schedule</p>
      <p className="mt-1 text-sm text-[#1B365D]/70">{HOUSEHOLD.name}, one quarter. Sample.</p>
      <table className="num mt-8 w-full text-sm">
        <thead><tr className="border-b border-[#1B365D] text-left"><th scope="col" className="py-2 font-normal">Portfolio</th><th scope="col" className="py-2 text-right font-normal">Value</th><th scope="col" className="py-2 text-right font-normal">Rate</th><th scope="col" className="py-2 text-right font-normal">Fee</th></tr></thead>
        <tbody>{f.map(([n, v, r], i) => <motion.tr key={n} {...row(i)} className="border-b border-[#1B365D]/15"><td className="py-3">{n}</td><td className="py-3 text-right">{cr(v)}</td><td className="py-3 text-right">{r.toFixed(2)}%</td><td className="py-3 text-right">{rupees(fee(v, r))}</td></motion.tr>)}</tbody>
        <tfoot><motion.tr {...row(5)} className="border-t border-[#1B365D]"><th scope="row" className="py-3 text-left font-bold">Household total</th><td /><td /><td className="py-3 text-right font-bold">{rupees(f.reduce((s, [, v, r]) => s + fee(v, r), 0))}</td></motion.tr></tfoot>
      </table>
      <motion.p {...row(7)} className="mt-10 text-[0.9375rem] leading-[1.7]">The household total is the sum of each portfolio’s own fee. It is never a blended rate applied to the family.</motion.p>
    </>
  );
}

/* Excel: a plain grid with a formula bar, because the workbook really calculates. */
function Sheet({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="ui overflow-hidden rounded-xl border border-line-strong bg-white shadow-float">
      <div className="flex h-11 items-center gap-2 border-b border-line bg-paper px-4 text-[0.8125rem] font-semibold text-deep-900">
        <FileSpreadsheet className="h-4 w-4 text-aqua-deep" strokeWidth={1.75} aria-hidden="true" />
        {name}
        <span className="ml-auto text-xs font-medium text-muted">Sample data</span>
      </div>
      {children}
    </div>
  );
}
const cell = 'num border-b border-r border-line px-3 py-2.5 last:border-r-0 whitespace-nowrap';
function Formula({ at, children }: { at: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center border-b border-line text-xs">
      <span className="num w-14 border-r border-line px-3 py-2 text-center text-muted">{at}</span>
      <span className="truncate px-3 py-2 font-mono text-copy">{children}</span>
    </div>
  );
}

const SALES = [
  ...SALE_LOTS.map((l) => ({ name: 'Infosys', bought: l.date, sold: '07 Nov 2026', qty: l.qty, cost: l.cost, price: SALE_PRICE, long: l.term === 'Long term' })),
  { name: 'KEI Industries', bought: '09 May 2025', sold: '14 Aug 2026', qty: 60, cost: 3412, price: 3978.4, long: true },
  { name: 'Asian Paints', bought: '22 Jan 2024', sold: '03 Sep 2026', qty: 120, cost: 3104.5, price: 2688, long: true },
  { name: 'HDFC Bank', bought: '11 Mar 2024', sold: '21 Sep 2026', qty: 180, cost: 1448.6, price: 1761.2, long: true },
  { name: 'Titan Company', bought: '02 Apr 2026', sold: '05 Oct 2026', qty: 40, cost: 3366, price: 3541.5, long: false },
];
const gainOf = (s: (typeof SALES)[number]) => s.qty * (s.price - s.cost);

function Gains() {
  const signed = (v: number) => (v < 0 ? `(${rupees(-v)})` : rupees(v));
  const sum = (long: boolean) => SALES.filter((s) => s.long === long).reduce((t, s) => t + gainOf(s), 0);
  return (
    <>
      <Formula at="F2">=D2*(E2-C2)</Formula>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Sample spreadsheet">
        <table className="w-full min-w-[34rem] text-left text-xs text-copy">
          <thead className="bg-paper text-muted">
            <tr>{['Security', 'Bought', 'Cost', 'Qty', 'Sold at', 'Gain', 'Term'].map((h, i) => <th key={h} scope="col" className={cn(cell, 'font-medium', i > 1 && i < 6 && 'text-right')}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {SALES.map((s, i) => (
              <motion.tr key={i} {...row(i)}>
                <th scope="row" className={cn(cell, 'font-semibold text-deep-900')}>{s.name}</th>
                <td className={cell}>{s.bought}</td>
                <td className={cn(cell, 'text-right')}>{s.cost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td className={cn(cell, 'text-right')}>{s.qty}</td>
                <td className={cn(cell, 'text-right')}>{s.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td className={cn(cell, 'text-right font-semibold', gainOf(s) < 0 ? 'text-loss' : 'text-deep-900', i === 0 && 'bg-azure-soft')}>{signed(gainOf(s))}</td>
                <td className={cell}>{s.long ? 'Long' : 'Short'}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="grid grid-cols-2 gap-px bg-line">
        {[['Long-term gain', sum(true)], ['Short-term gain', sum(false)]].map(([k, v], i) => (
          <motion.div key={k} {...row(7 + i)} className="bg-white p-4 sm:p-5">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="num mt-1 text-xl font-bold tracking-[-0.04em] text-deep-900 sm:text-2xl">{signed(v as number)}</dd>
          </motion.div>
        ))}
      </dl>
    </>
  );
}

function Holdings() {
  return (
    <>
      <Formula at="D2">=C2/SUM(C:C)</Formula>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Sample spreadsheet">
        <table className="w-full min-w-[30rem] text-left text-xs text-copy">
          <thead className="bg-paper text-muted">
            <tr>{['Holding', 'Asset class', 'Value', 'Weight', 'Gain'].map((h, i) => <th key={h} scope="col" className={cn(cell, 'font-medium', i > 1 && 'text-right')}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {HOLDINGS.slice(0, 11).map((h, i) => (
              <motion.tr key={h.id} {...row(i)}>
                <th scope="row" className={cn(cell, 'font-semibold text-deep-900')}>{h.name}</th>
                <td className={cell}>{h.assetClass}</td>
                <td className={cn(cell, 'text-right')}>{cr(h.value)}</td>
                <td className={cn(cell, 'text-right font-semibold text-deep-900', i === 0 && 'bg-azure-soft')}>{share(h.value).toFixed(2)}%</td>
                <td className={cn(cell, 'text-right')}>{h.gain === undefined ? '' : `${h.gain.toFixed(1)}%`}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="num flex justify-between px-4 py-4 text-sm font-bold text-deep-900"><span>Household total, {HOLDINGS.length} lines</span><span>{cr(TOTAL)}</span></p>
    </>
  );
}

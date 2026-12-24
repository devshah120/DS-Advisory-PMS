'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { Check, FileSpreadsheet, Pause, Play } from 'lucide-react';
import { cn } from '@/lib/site/cn';

/** Messy rows as brokers print them, and the dated entry each one becomes. */
const ROWS = [
  { raw: ['03-11-26', 'LARSEN & TOUBRO LTD EQ', 'B', '220', '3,641.20'], date: '03 Nov 2026', name: 'Larsen & Toubro', kind: 'Buy', detail: '220 shares at ₹3,641.20', match: 'ISIN INE018A01030' },
  { raw: ['07-11-26', 'INFOSYS LTD-EQ', 'S', '150', '1,602.75'], date: '07 Nov 2026', name: 'Infosys', kind: 'Sell', detail: '150 shares at ₹1,602.75', match: 'Symbol INFY' },
  { raw: ['12-11-26', 'PPFAS FLEXI CAP DIR GR', 'P', '1,127.268', '88.7100'], date: '12 Nov 2026', name: 'Parag Parikh Flexi Cap', kind: 'Buy', detail: '1,127.268 units at ₹88.71', match: 'Scheme name' },
  { raw: ['18-11-26', 'TITAN COMPANY LIMITED', 'B', '90', '3,488.00'], date: '18 Nov 2026', name: 'Titan Company', kind: 'Buy', detail: '90 shares at ₹3,488.00', match: 'Security name' },
];
const HEAD = ['TRD_DT', 'SCRIP NAME', 'B/S', 'QTY', 'RATE'];

export function FileToLedger() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '0px 0px -20% 0px' });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = inView && !paused && !reduce;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setStep((s) => (s + 1) % ROWS.length), 2400);
    return () => clearInterval(t);
  }, [running]);

  return (
    <div ref={ref} className="ui overflow-hidden rounded-3xl border border-line bg-white shadow-card">
      <div className="grid lg:grid-cols-[1.05fr_1fr]">
        <div className="border-b border-line bg-[#FBFCFE] lg:border-b-0 lg:border-r">
          <div className="flex h-14 items-center gap-2.5 border-b border-line px-5 text-sm font-semibold text-deep-900 sm:px-7">
            <FileSpreadsheet className="h-4 w-4 text-muted" strokeWidth={1.75} aria-hidden="true" />
            trades_nov.xlsx
            <span className="ml-auto text-xs font-medium text-muted">Sample file</span>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Sample broker file">
            <table className="w-full min-w-[29rem] font-mono text-xs">
              <thead>
                <tr className="text-left text-muted">
                  {HEAD.map((h, i) => (
                    <th key={h} scope="col" className={cn('px-3 py-3 font-medium first:pl-5 last:pr-5 sm:first:pl-7', i > 2 && 'text-right')}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={r.name} className={cn('border-t border-line transition-colors duration-500', i === step ? 'bg-azure-soft text-deep-900' : 'text-copy')}>
                    {r.raw.map((c, k) => (
                      <td key={k} className={cn('whitespace-nowrap px-3 py-4 first:pl-5 last:pr-5 sm:first:pl-7', k > 2 && 'text-right')}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <div className="flex h-14 items-center border-b border-line px-5 text-sm font-semibold text-deep-900 sm:px-7">
            Preview of the ledger
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play the import example' : 'Pause the import example'}
              className="-mr-2 ml-auto grid h-11 w-11 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-deep-900 motion-reduce:hidden"
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
          <ol>
            {ROWS.map((r, i) => (
              <li key={r.name} className="border-b border-line last:border-0">
                <button type="button" aria-pressed={i === step} onClick={() => { setStep(i); setPaused(true); }} className="grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-3.5 text-left sm:px-7">
                  <span className={cn('grid h-6 w-6 place-items-center rounded-full transition-colors duration-500', i === step ? 'bg-aqua text-deep-950' : 'bg-sand text-muted')} aria-hidden="true">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-deep-900">{r.name}</span>
                    <span className="num mt-0.5 block text-xs text-muted">{r.kind} {r.detail}</span>
                  </span>
                  <span className="text-right text-xs">
                    <span className="num block text-copy">{r.date}</span>
                    <span className={cn('mt-0.5 block transition-colors duration-500 max-sm:hidden', i === step ? 'font-medium text-emerald-deep' : 'text-muted')}>Matched by {r.match}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

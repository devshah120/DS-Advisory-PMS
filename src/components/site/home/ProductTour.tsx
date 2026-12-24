'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { ASSET_CLASSES, CLASS_COLOR, HOLDINGS, HOUSEHOLD, PORTFOLIOS, TOTAL, cr, share } from '@/lib/site/demo-book';
import { pct } from '@/lib/site/format';
import { RANGES, seriesFor, windowStats } from '@/lib/site/sample-data';
import { Reveal } from '@/components/site/ui/Motion';
import { AppWindow, Gain, type Screen } from '@/components/site/previews/AppWindow';
import { DrawChart } from '@/components/site/charts/DrawChart';

const TABS: { screen: Screen; line: string }[] = [
  { screen: 'Overview', line: 'Where everything stands this morning.' },
  { screen: 'Portfolios', line: 'Each portfolio on its own, and the household they make.' },
  { screen: 'Investments', line: 'Open a holding to see the entries behind it.' },
  { screen: 'Performance', line: 'Any period against its benchmark, and what drove it.' },
  { screen: 'Reports', line: 'Pick a report, pick a portfolio, download.' },
];

/** The product, screen by screen. Arrow keys move between tabs. */
export function ProductTour() {
  const [tab, setTab] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent) => {
    const next = { ArrowRight: (tab + 1) % TABS.length, ArrowLeft: (tab - 1 + TABS.length) % TABS.length, Home: 0, End: TABS.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setTab(next);
    refs.current[next]?.focus();
  };
  return (
    <section aria-labelledby="tour-title" className="relative bg-white py-20 sm:py-28 lg:py-36">
      <div className="absolute inset-x-0 bottom-0 h-[42%] bg-azure-soft" aria-hidden="true" />
      <div className="shell relative">
        <Reveal>
          <h2 id="tour-title" className="max-w-[17ch] text-display-xl font-bold text-balance">
            Powerful under the hood. Simple on the surface.
          </h2>
        </Reveal>
        <div className="mt-12 flex flex-col gap-4 lg:mt-16 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Product screens" onKeyDown={onKey} className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {TABS.map((t, i) => (
              <button
                key={t.screen}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tour-tab-${i}`}
                aria-selected={tab === i}
                aria-controls="tour-panel"
                tabIndex={tab === i ? 0 : -1}
                onClick={() => setTab(i)}
                className={cn('relative h-12 shrink-0 cursor-pointer rounded-xl px-5 font-bold tracking-[-0.015em] transition-colors duration-200', tab === i ? 'text-white' : 'text-copy hover:text-deep-900')}
              >
                {tab === i && <motion.span layoutId="tour-pill" className="absolute inset-0 rounded-xl bg-deep-900" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
                <span className="relative">{t.screen}</span>
              </button>
            ))}
          </div>
          <p className="text-copy lg:text-right">{TABS[tab].line}</p>
        </div>
        <Reveal className="mt-8">
          <div role="tabpanel" id="tour-panel" aria-labelledby={`tour-tab-${tab}`} tabIndex={0} className="rounded-2xl">
            <AppWindow screen={TABS[tab].screen} label={`Sample ${TABS[tab].screen.toLowerCase()} screen`}>
              <div className="relative min-h-[34rem] lg:h-[35rem]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={tab} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20, transition: { duration: 0.14 } }} transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }} className="h-full p-4 sm:p-6">
                    {[<OverviewScreen key="o" />, <PortfoliosScreen key="p" />, <InvestmentsScreen key="i" />, <PerformanceScreen key="f" />, <ReportsScreen key="r" />][tab]}
                  </motion.div>
                </AnimatePresence>
              </div>
            </AppWindow>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const h = 'text-[0.8125rem] font-semibold text-deep-900';
const box = 'rounded-xl border border-line p-4 sm:p-5';
const YEAR = seriesFor('1Y', 110);

function OverviewScreen() {
  return (
    <div className="grid h-full gap-4 lg:grid-cols-[1.6fr_1fr] lg:grid-rows-[auto_1fr]">
      <div className="flex flex-wrap items-end justify-between gap-4 lg:col-span-2">
        <div>
          <p className="text-xs text-muted">Total value, {HOUSEHOLD.asOf} close</p>
          <p className="num mt-1 text-[2.25rem] font-bold leading-none tracking-[-0.045em] text-deep-900">{cr(TOTAL)}</p>
        </div>
        <dl className="flex gap-8 text-xs">
          {[['Invested', cr(HOUSEHOLD.invested)], ['Unrealised gain', `+${cr(HOUSEHOLD.gain)}`], ['XIRR, a year', `${HOUSEHOLD.xirr}%`]].map(([k, v], i) => (
            <div key={k}><dt className="text-muted">{k}</dt><dd className={cn('num mt-1 text-[0.9375rem] font-semibold', i === 1 ? 'text-emerald-deep' : 'text-deep-900')}>{v}</dd></div>
          ))}
        </dl>
      </div>
      <div className="flex flex-col gap-4">
        <div className={box}>
          <p className={h}>One-year performance</p>
          <DrawChart series={YEAR.map((d) => d.p)} benchmark={YEAR.map((d) => d.b)} height={180} className="mt-3 h-40 lg:h-44" label="Sample one-year performance against benchmark" />
        </div>
        <div className={cn(box, 'flex-1')}>
          <p className={h}>Asset allocation</p>
          <div className="mt-4 flex h-3 gap-[2px]" aria-hidden="true">{ASSET_CLASSES.map((a) => <span key={a.label} className="grow-x h-full first:rounded-l last:rounded-r" style={{ width: `${share(a.value)}%`, background: CLASS_COLOR[a.label] }} />)}</div>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-3">
            {ASSET_CLASSES.map((a) => <li key={a.label} className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: CLASS_COLOR[a.label] }} aria-hidden="true" /><span className="flex-1 text-copy">{a.label}</span><span className="num font-semibold text-deep-900">{share(a.value).toFixed(1)}%</span></li>)}
          </ul>
        </div>
      </div>
      <div className={cn(box, 'flex flex-col')}>
        <p className={h}>Coming up</p>
        <ul className="mt-2 text-[0.8125rem]">
          {[['22 Dec', 'Infosys', 'Interim dividend, ex-date'], ['24 Dec', 'Costco Wholesale', 'Quarterly results'], ['29 Dec', 'Microsoft', 'Dividend credited'], ['31 Dec', 'All portfolios', 'Quarter closes'], ['05 Jan', 'Mehta household', 'Review pack due']].map(([d, n, t]) => (
            <li key={n + d} className="flex gap-4 border-b border-line py-3 last:border-0"><span className="num w-11 shrink-0 text-xs leading-5 text-muted">{d}</span><span><span className="block font-semibold text-deep-900">{n}</span><span className="text-xs text-muted">{t}</span></span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PortfoliosScreen() {
  const [open, setOpen] = useState(0);
  const p = PORTFOLIOS[open];
  return (
    <div className="grid h-full gap-4 lg:grid-cols-[1.35fr_1fr]">
      <ul className="space-y-2.5">
        {PORTFOLIOS.map((x, i) => (
          <li key={x.name}>
            <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={cn('grid w-full cursor-pointer grid-cols-[1fr_auto_auto] items-center gap-4 rounded-xl border p-4 text-left transition-colors sm:gap-8 sm:p-5', i === open ? 'border-azure bg-azure-soft' : 'border-line hover:border-line-strong')}>
              <span><span className="block text-sm font-semibold text-deep-900">{x.name}</span><span className="text-xs text-muted">{x.kind}</span></span>
              <span className="num text-right text-xs text-muted max-sm:hidden">XIRR<span className="block text-sm font-semibold text-deep-900">{x.xirr.toFixed(1)}%</span></span>
              <span className="num text-right text-lg font-bold tracking-[-0.03em] text-deep-900">{cr(x.value)}</span>
            </button>
          </li>
        ))}
        <li className="flex items-center justify-between rounded-xl bg-deep-900 p-4 text-white sm:p-5">
          <span><span className="block text-sm font-semibold">{HOUSEHOLD.name}</span><span className="text-xs text-muted-dark">One XIRR across all four, {HOUSEHOLD.xirr.toFixed(1)}%</span></span>
          <span className="num text-lg font-bold tracking-[-0.03em]">{cr(TOTAL)}</span>
        </li>
      </ul>
      <div className={cn(box, 'flex flex-col')}>
        <p className={h}>{p.name}</p>
        <p className="num mt-1 text-xs text-muted">{share(p.value).toFixed(1)}% of the household</p>
        <DrawChart key={p.name} series={seriesFor('3Y', 70).map((d, i) => d.p * (1 + ((p.xirr - 15) / 100) * (i / 35)))} height={200} className="mt-5 h-44" label={`Sample three-year line for ${p.name}`} />
        <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-line pt-4 text-xs">
          <div><dt className="text-muted">Value</dt><dd className="num mt-1 text-base font-semibold text-deep-900">{cr(p.value)}</dd></div>
          <div><dt className="text-muted">XIRR, a year</dt><dd className="num mt-1 text-base font-semibold text-deep-900">{p.xirr.toFixed(1)}%</dd></div>
        </dl>
      </div>
    </div>
  );
}

const ENTRIES: Record<string, [string, string, string][]> = {
  hdfcbank: [['10 Oct 2024', 'Bought', '23,300 shares'], ['27 Jun 2025', 'Dividend', 'credited to cash'], ['26 Aug 2025', 'Bonus, 1 for 1', '23,300 shares added'], ['19 Jun 2026', 'Dividend', 'credited to cash']],
  default: [['08 Jan 2025', 'Bought', 'first lot'], ['17 Jul 2025', 'Bought', 'second lot'], ['11 Mar 2026', 'Dividend', 'credited to cash']],
};

function InvestmentsScreen() {
  const [open, setOpen] = useState<string | null>('hdfcbank');
  return (
    <div className="h-full lg:overflow-y-auto lg:pr-1">
      <table className="w-full text-left text-[0.8125rem]">
        <caption className="sr-only">Sample holdings. Open a row to see its entries.</caption>
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th scope="col" className="pb-3 font-medium">Holding</th>
            <th scope="col" className="pb-3 font-medium max-md:hidden">Asset class</th>
            <th scope="col" className="pb-3 text-right font-medium">Value</th>
            <th scope="col" className="pb-3 text-right font-medium max-sm:hidden">Weight</th>
            <th scope="col" className="pb-3 text-right font-medium">Gain</th>
          </tr>
        </thead>
        {HOLDINGS.filter((x) => x.gain !== undefined).slice(0, 8).map((x) => {
          const on = open === x.id;
          return (
            <tbody key={x.id} className="border-b border-line">
              <tr className={cn('transition-colors', on && 'bg-paper')}>
                <th scope="row" className="py-1 font-normal">
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : x.id)} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-left">
                    <ChevronRight className={cn('h-4 w-4 shrink-0 text-muted transition-transform', on && 'rotate-90')} aria-hidden="true" />
                    <span><span className="block font-semibold text-deep-900">{x.name}</span><span className="text-[0.6875rem] text-muted">{x.ticker}</span></span>
                  </button>
                </th>
                <td className="py-1 text-copy max-md:hidden">{x.assetClass}</td>
                <td className="num py-1 text-right font-semibold text-deep-900">{cr(x.value)}</td>
                <td className="num py-1 text-right text-copy max-sm:hidden">{share(x.value).toFixed(1)}%</td>
                <td className="py-1 text-right"><Gain v={x.gain!} /></td>
              </tr>
              {on && (
                <tr className="bg-paper">
                  <td colSpan={5} className="pb-4 pl-[1.6rem] pr-3">
                    <ol className="rise grid gap-x-8 border-l-2 border-azure pl-4 sm:grid-cols-2">
                      {(ENTRIES[x.id] ?? ENTRIES.default).map(([d, k, t]) => (
                        <li key={d} className="flex gap-4 py-1.5 text-xs"><span className="num w-[5.25rem] shrink-0 text-muted">{d}</span><span className="text-copy"><b className="font-semibold text-deep-900">{k}</b>, {t}</span></li>
                      ))}
                    </ol>
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

const DRIVERS = [
  { n: 'Microsoft', v: 2.41 }, { n: 'HDFC Bank', v: 2.14 }, { n: 'Infosys', v: 1.62 }, { n: 'Larsen & Toubro', v: 1.38 }, { n: 'Gold BeES', v: 1.12 }, { n: 'KEI Industries', v: -0.18 }, { n: 'Cera Sanitaryware', v: -0.31 },
];

function PerformanceScreen() {
  const rows = RANGES.map((r) => ({ r, ...windowStats(seriesFor(r)) }));
  return (
    <div className="grid h-full gap-4 lg:grid-cols-[1.5fr_1fr]">
      <div className="flex flex-col gap-4">
        <div className={cn(box, 'flex-1')}>
          <div className="flex justify-between"><p className={h}>Since start</p><p className="text-xs text-muted">Portfolio and benchmark, from 100</p></div>
          <DrawChart series={seriesFor('ALL', 120).map((d) => d.p)} benchmark={seriesFor('ALL', 120).map((d) => d.b)} height={220} className="mt-3 h-44 lg:h-56" label="Sample performance since start against benchmark" />
        </div>
        <div className="overflow-x-auto rounded-xl border border-line" tabIndex={0} role="group" aria-label="Sample holdings">
          <table className="num w-full min-w-[30rem] text-right text-xs">
            <caption className="sr-only">Sample returns by period</caption>
            <thead><tr className="bg-paper text-muted"><th scope="col" className="px-4 py-2.5 text-left font-medium">Period</th>{rows.map((r) => <th key={r.r} scope="col" className="px-3 py-2.5 font-medium">{r.r === 'ALL' ? 'Start' : r.r}</th>)}</tr></thead>
            <tbody>
              {([['Portfolio', 'port'], ['Benchmark', 'bench'], ['Difference', 'excess']] as const).map(([n, k]) => (
                <tr key={k} className="border-t border-line"><th scope="row" className="px-4 py-2.5 text-left font-medium text-copy">{n}</th>{rows.map((r) => <td key={r.r} className={cn('px-3 py-2.5', k === 'excess' ? (r[k] >= 0 ? 'text-emerald-deep' : 'text-loss') : 'text-copy', k !== 'bench' && 'font-semibold')}>{pct(r[k], 1)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className={box}>
        <p className={h}>What drove the year</p>
        <p className="mt-0.5 text-xs text-muted">Percentage points added to the return</p>
        <ul className="mt-5 space-y-4">
          {DRIVERS.map((d) => (
            <li key={d.n} className="text-xs">
              <div className="flex justify-between"><span className="font-medium text-copy">{d.n}</span><span className={cn('num font-semibold', d.v < 0 ? 'text-loss' : 'text-deep-900')}>{d.v < 0 ? '−' : '+'}{Math.abs(d.v).toFixed(2)}</span></div>
              <span className="mt-1.5 block h-1.5 rounded-full bg-sand"><span className={cn('grow-x block h-full rounded-full', d.v < 0 ? 'bg-loss' : 'bg-azure')} style={{ width: `${(Math.abs(d.v) / 2.5) * 100}%` }} /></span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const LIBRARY = [
  ['Client review pack', 'The quarter, with commentary and approval', 'PDF'],
  ['Holdings statement', 'Every position with cost, value and weight', 'Excel'],
  ['Risk and exposure', 'Concentration and sector exposure', 'PDF'],
  ['Capital gains and Schedule 112A', 'Gains by lot for the financial year', 'Excel'],
  ['Schedule FA', 'US holdings in rupees, for Indian filing', 'Excel'],
  ['Fee schedule', 'By portfolio, or one household invoice', 'PDF'],
];

function ReportsScreen() {
  const [scope, setScope] = useState('Household');
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="mr-2 text-muted">Prepare for</span>
        {['Household', ...PORTFOLIOS.map((p) => p.name)].map((n) => (
          <button key={n} type="button" aria-pressed={scope === n} onClick={() => setScope(n)} className={cn('h-9 cursor-pointer rounded-lg border px-3 font-semibold transition-colors', scope === n ? 'border-deep-900 bg-deep-900 text-white' : 'border-line text-copy hover:border-line-strong')}>{n}</button>
        ))}
      </div>
      <ul className="mt-5 border-b border-line">
        {LIBRARY.map(([n, d, f]) => (
          <li key={n} className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-line py-3.5 sm:grid-cols-[1.1fr_1.2fr_auto] lg:py-[1.05rem]">
            <span className="text-sm font-semibold text-deep-900">{n}<span className="mt-0.5 block text-xs font-normal text-muted sm:hidden">{d}</span></span>
            <span className="text-[0.8125rem] text-copy max-sm:hidden">{d}</span>
            <span className="w-16 rounded-md bg-sand py-1.5 text-center text-xs font-semibold text-deep-700">{f}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">Prepared for {scope === 'Household' ? HOUSEHOLD.name : scope}, as of {HOUSEHOLD.asOf}.</p>
    </div>
  );
}

'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Table2, LineChart as LineIcon } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { pct } from '@/lib/site/format';
import { RANGES, type Range, seriesFor, windowStats } from '@/lib/site/sample-data';
import { SampleTag } from '@/components/site/ui/SampleTag';
import { areaPath, extent, linePath, ticks, toPoints } from './geometry';

const fmtDay = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const fmtShort = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });

const PAD = { top: 16, right: 84, bottom: 30, left: 44 };

/**
 * Interactive sample performance chart: range switcher, crosshair tooltip
 * (pointer and keyboard), direct end labels plus legend, and a table view.
 * One y-axis only — both lines are indexed to 100 at the window's open.
 */
export function PerformanceChart({ className, compact = false }: { className?: string; compact?: boolean }) {
  const [range, setRange] = useState<Range>('1Y');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(720);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const height = compact ? 240 : 300;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = useMemo(() => seriesFor(range, 140), [range]);
  const stats = useMemo(() => windowStats(data), [data]);
  const narrow = width < 480;
  const pad = narrow ? { ...PAD, right: 16, left: 36 } : PAD;
  const domain = useMemo(() => extent(data.flatMap((d) => [d.p, d.b]), 0.08), [data]);
  const box = { w: width, h: height, ...pad };
  const p = toPoints(data.map((d) => d.p), box, domain);
  const b = toPoints(data.map((d) => d.b), box, domain);
  const yTicks = ticks(domain, 4);
  const yOf = (v: number) => Math.round((pad.top + (height - pad.top - pad.bottom) * (1 - (v - domain[0]) / (domain[1] - domain[0]))) * 10) / 10;
  const xCount = narrow ? 3 : 5;
  const xIdx = Array.from({ length: xCount }, (_, i) => Math.round((i / (xCount - 1)) * (data.length - 1)));
  const dateFmt = range === '1M' || range === '3M' ? fmtShort : fmtMonth;

  const onMove = useCallback(
    (clientX: number) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const iw = width - pad.left - pad.right;
      const i = Math.round(((x - pad.left) / iw) * (data.length - 1));
      setHover(Math.min(data.length - 1, Math.max(0, i)));
    },
    [width, pad.left, pad.right, data.length],
  );

  const onKey = (e: React.KeyboardEvent) => {
    const last = data.length - 1;
    const cur = hover ?? last;
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') setHover(Math.max(0, cur - step));
    else if (e.key === 'ArrowRight') setHover(Math.min(last, cur + step));
    else if (e.key === 'Home') setHover(0);
    else if (e.key === 'End') setHover(last);
    else if (e.key === 'Escape') setHover(null);
    else return;
    e.preventDefault();
  };

  const hi = hover ?? null;
  const hp = hi !== null ? p[hi] : null;
  const hd = hi !== null ? data[hi] : null;
  const basis = stats.annualise ? 'p.a.' : 'period';
  const tooltipLeft = hp ? Math.min(Math.max(hp[0] - 84, 4), width - 172) : 0;

  const tableRows = useMemo(() => {
    const n = 8;
    return Array.from({ length: n }, (_, i) => data[Math.round((i / (n - 1)) * (data.length - 1))]);
  }, [data]);

  return (
    <div className={cn('site-card overflow-hidden shadow-card', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <p className="font-display text-sm font-semibold text-deep-900">Portfolio vs benchmark</p>
          <SampleTag />
        </div>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Time range" className="flex rounded-lg bg-paper p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => {
                  setRange(r);
                  setHover(null);
                }}
                className={cn(
                  'num relative h-8 min-w-[2.5rem] cursor-pointer rounded-md px-2 text-xs font-semibold transition-colors duration-200',
                  range === r ? 'text-white' : 'text-muted hover:text-deep-900',
                )}
              >
                {range === r && (
                  <motion.span
                    layoutId={compact ? 'range-pill-c' : 'range-pill'}
                    className="absolute inset-0 rounded-md bg-deep-900"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{r}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setView(view === 'chart' ? 'table' : 'chart')}
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-line text-muted transition-colors hover:border-line-strong hover:text-deep-900"
            aria-label={view === 'chart' ? 'Show data as a table' : 'Show chart'}
          >
            {view === 'chart' ? <Table2 className="h-4 w-4" aria-hidden="true" /> : <LineIcon className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x divide-line border-b border-line">
        {[
          { k: 'Portfolio', v: stats.port, strong: true },
          { k: 'Benchmark', v: stats.bench },
          { k: 'Difference', v: stats.excess },
        ].map((s) => (
          <div key={s.k} className="px-4 py-3 sm:px-5">
            <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-muted">
              {s.k} <span className="normal-case tracking-normal">({basis})</span>
            </dt>
            <dd className={cn('num mt-1 whitespace-nowrap font-display text-base font-semibold sm:text-xl', s.strong ? 'text-deep-900' : 'text-copy/80')}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={`${range}-${s.k}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="inline-block"
                >
                  {pct(s.v, 2)}
                  {s.k === 'Difference' && <span className="ml-1 text-xs font-semibold text-muted">pts</span>}
                </motion.span>
              </AnimatePresence>
            </dd>
          </div>
        ))}
      </dl>

      {view === 'chart' ? (
        <div className="px-2 pb-3 pt-4 sm:px-3">
          <div className="mb-2 flex flex-wrap items-center gap-4 px-2 text-[0.6875rem] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-[2px] w-4 rounded bg-deep-800" aria-hidden="true" /> Sample portfolio
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-[1.5px] border-dashed border-chart-ctx" aria-hidden="true" /> Benchmark index
            </span>
            <span className="ml-auto hidden sm:inline">Indexed to 100 at the window’s opening close</span>
          </div>
          <div
            ref={wrapRef}
            role="img"
            tabIndex={0}
            aria-label={`Sample portfolio and benchmark over ${range}, indexed to 100. Portfolio ${pct(stats.port)} ${basis}, benchmark ${pct(stats.bench)} ${basis}. Use the left and right arrow keys to inspect values.`}
            className="relative cursor-crosshair touch-pan-y select-none rounded-md"
            onPointerMove={(e) => onMove(e.clientX)}
            onPointerDown={(e) => onMove(e.clientX)}
            onPointerLeave={() => setHover(null)}
            onKeyDown={onKey}
            onBlur={() => setHover(null)}
          >
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block max-w-full" aria-hidden="true">
              {yTicks.map((t) => (
                <g key={t}>
                  <line x1={pad.left} x2={width - pad.right} y1={yOf(t)} y2={yOf(t)} stroke="#E9EEF5" />
                  <text x={pad.left - 8} y={yOf(t)} dy="0.32em" textAnchor="end" className="num fill-muted text-[10px]">
                    {t.toFixed(0)}
                  </text>
                </g>
              ))}
              {xIdx.map((i, k) => (
                <text
                  key={i}
                  x={p[i][0]}
                  y={height - 8}
                  textAnchor={k === 0 ? 'start' : k === xIdx.length - 1 ? 'end' : 'middle'}
                  className="num fill-muted text-[10px]"
                >
                  {dateFmt.format(data[i].t)}
                </text>
              ))}
              <AnimatePresence mode="wait" initial={false}>
                <motion.g key={range} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <path d={areaPath(p, height - pad.bottom)} fill="url(#perf-fill)" />
                  <motion.path
                    d={linePath(b)}
                    fill="none"
                    stroke="#A8ADB5"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <motion.path
                    d={linePath(p)}
                    fill="none"
                    stroke="#12284C"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  />
                  {!narrow && (
                    <>
                      <text x={p[p.length - 1][0] + 8} y={p[p.length - 1][1]} dy="0.32em" className="fill-deep-900 text-[10.5px] font-semibold">
                        Portfolio
                      </text>
                      <text x={b[b.length - 1][0] + 8} y={b[b.length - 1][1]} dy={Math.abs(b[b.length - 1][1] - p[p.length - 1][1]) < 14 ? (b[b.length - 1][1] > p[p.length - 1][1] ? '1.2em' : '-0.6em') : '0.32em'} className="fill-muted text-[10.5px]">
                        Benchmark
                      </text>
                    </>
                  )}
                </motion.g>
              </AnimatePresence>
              <defs>
                <linearGradient id="perf-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#1F5FBF" stopOpacity="0.12" />
                  <stop offset="1" stopColor="#1F5FBF" stopOpacity="0" />
                </linearGradient>
              </defs>
              {hp && hi !== null && (
                <g>
                  <line x1={hp[0]} x2={hp[0]} y1={pad.top} y2={height - pad.bottom} stroke="#12284C" strokeOpacity="0.25" />
                  <circle cx={b[hi][0]} cy={b[hi][1]} r="4" fill="#fff" stroke="#A8ADB5" strokeWidth="2" />
                  <circle cx={hp[0]} cy={hp[1]} r="4.5" fill="#12284C" stroke="#fff" strokeWidth="2" />
                </g>
              )}
            </svg>
            {hp && hd && (
              <div
                className="pointer-events-none absolute top-2 w-[168px] rounded-lg border border-line bg-white/95 p-2.5 text-[0.6875rem] shadow-float backdrop-blur"
                style={{ left: tooltipLeft }}
                aria-hidden="true"
              >
                <p className="num font-semibold text-deep-900">{fmtDay.format(hd.t)}</p>
                <div className="mt-1.5 flex justify-between gap-2 text-copy/80">
                  <span>Portfolio</span>
                  <span className="num font-semibold text-deep-900">{hd.p.toFixed(1)}</span>
                </div>
                <div className="flex justify-between gap-2 text-copy/80">
                  <span>Benchmark</span>
                  <span className="num font-semibold">{hd.b.toFixed(1)}</span>
                </div>
              </div>
            )}
            <p className="sr-only" aria-live="polite">
              {hd ? `${fmtDay.format(hd.t)}: portfolio ${hd.p.toFixed(1)}, benchmark ${hd.b.toFixed(1)}` : ''}
            </p>
          </div>
        </div>
      ) : (
        <div className="max-h-[332px] overflow-auto px-4 py-3 sm:px-5">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Sample portfolio and benchmark, indexed to 100, over {range}</caption>
            <thead>
              <tr className="border-b border-line text-[0.6875rem] uppercase tracking-[0.08em] text-muted">
                <th scope="col" className="py-2 font-medium">Date</th>
                <th scope="col" className="py-2 text-right font-medium">Portfolio</th>
                <th scope="col" className="py-2 text-right font-medium">Benchmark</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((r) => (
                <tr key={r.t} className="border-b border-line/70 last:border-0">
                  <th scope="row" className="num py-2.5 font-medium text-copy">{fmtDay.format(r.t)}</th>
                  <td className="num py-2.5 text-right font-semibold text-deep-900">{r.p.toFixed(1)}</td>
                  <td className="num py-2.5 text-right text-copy/80">{r.b.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-line bg-paper/60 px-4 py-2.5 text-[0.6875rem] leading-relaxed text-muted sm:px-5">
        Illustrative sample without external cash flows, so the money-weighted and period returns coincide. Windows under a year show the period return; a year or longer is annualised.
      </p>
    </div>
  );
}

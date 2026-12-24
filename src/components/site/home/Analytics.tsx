'use client';

import { animate, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';
import { pct } from '@/lib/site/format';
import { RANGES, seriesFor, windowStats, type Range } from '@/lib/site/sample-data';
import { areaPath, extent, linePath, ticks, toPoints } from '@/components/site/charts/geometry';
import { Reveal } from '@/components/site/ui/Motion';
import { TextLink } from '@/components/site/ui/Button';

const LABEL: Record<Range, string> = { '1M': '1 month', '3M': '3 months', '6M': '6 months', '1Y': '1 year', '3Y': '3 years', ALL: 'Since start' };
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const N = 121;

type Shape = { p: number[]; b: number[]; lo: number; hi: number };

/** Every window resampled to the same number of points, so one line can bend into the next. */
function shapeOf(range: Range): Shape {
  const d = seriesFor(range, 400);
  const at = (key: 'p' | 'b') =>
    Array.from({ length: N }, (_, i) => {
      const x = (i / (N - 1)) * (d.length - 1);
      const k = Math.min(d.length - 2, Math.floor(x));
      return d[k][key] + (d[k + 1][key] - d[k][key]) * (x - k);
    });
  const p = at('p');
  const b = at('b');
  const [lo, hi] = extent([...p, ...b], 0.12);
  return { p, b, lo, hi };
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Performance, edge to edge. The row of period returns is also the range
 * control. One axis: both lines start each window at 100.
 */
export function Analytics() {
  const [range, setRange] = useState<Range>('3Y');
  const [shape, setShape] = useState<Shape>(() => shapeOf('3Y'));
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(1440);
  const wrap = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const data = useMemo(() => seriesFor(range, 400), [range]);
  const table = useMemo(() => RANGES.map((r) => ({ r, ...windowStats(seriesFor(r, 400)) })), []);

  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  const pick = (r: Range) => {
    if (r === range) return;
    setRange(r);
    setHover(null);
    const from = shape;
    const to = shapeOf(r);
    if (reduce) return setShape(to);
    animate(0, 1, {
      duration: 0.75,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (t) => setShape({ p: from.p.map((v, i) => mix(v, to.p[i], t)), b: from.b.map((v, i) => mix(v, to.b[i], t)), lo: mix(from.lo, to.lo, t), hi: mix(from.hi, to.hi, t) }),
    });
  };

  const narrow = width < 640;
  const H = narrow ? 320 : 460;
  const gutter = Math.max(narrow ? 20 : 32, (width - 1280) / 2 + 32);
  const box = { w: width, h: H, top: 24, bottom: 44, left: 0, right: gutter };
  const domain: [number, number] = [shape.lo, shape.hi];
  const p = toPoints(shape.p, box, domain);
  const b = toPoints(shape.b, box, domain);
  const yOf = (v: number) => Math.round((box.top + (H - box.top - box.bottom) * (1 - (v - shape.lo) / (shape.hi - shape.lo))) * 10) / 10;
  const plot = width - gutter;

  const move = useCallback(
    (x: number) => {
      const r = wrap.current?.getBoundingClientRect();
      if (r) setHover(Math.min(N - 1, Math.max(0, Math.round(((x - r.left) / plot) * (N - 1)))));
    },
    [plot],
  );
  const onKey = (e: React.KeyboardEvent) => {
    const cur = hover ?? N - 1;
    const next = { ArrowLeft: cur - (e.shiftKey ? 10 : 2), ArrowRight: cur + (e.shiftKey ? 10 : 2), Home: 0, End: N - 1 }[e.key];
    if (e.key === 'Escape') setHover(null);
    if (next === undefined) return;
    e.preventDefault();
    setHover(Math.min(N - 1, Math.max(0, next)));
  };

  const i = hover ?? N - 1;
  const date = day.format(data[Math.round((i / (N - 1)) * (data.length - 1))].t);
  const last = N - 1;

  return (
    <section aria-labelledby="analytics-title" className="overflow-hidden bg-mist pt-20 sm:pt-28 lg:pt-36">
      <div className="shell">
        <Reveal className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-20">
          <h2 id="analytics-title" className="max-w-[14ch] text-display-xl font-bold text-balance">
            Understand what your money is really doing.
          </h2>
          <div>
            <p className="lede max-w-measure">Compare any period with its benchmark. A year or more is shown as an annual rate. Anything shorter is shown as it happened, never stretched into a yearly figure.</p>
            <TextLink href="/platform/performance-analytics" className="mt-4">
              How returns are measured
            </TextLink>
          </div>
        </Reveal>

        <div role="group" aria-label="Period" className="mt-14 grid grid-cols-3 border-b border-deep-900/15 sm:grid-cols-6 lg:mt-20">
          {table.map((t) => {
            const on = t.r === range;
            return (
              <button
                key={t.r}
                type="button"
                aria-pressed={on}
                onClick={() => pick(t.r)}
                className={cn('group relative cursor-pointer px-3 py-5 text-left transition-colors duration-300 first:pl-3 sm:px-4 max-sm:border-t max-sm:border-deep-900/10', on ? 'bg-white' : 'hover:bg-white/60')}
              >
                <span className={cn('absolute inset-x-0 -bottom-px h-[3px] origin-left bg-azure transition-transform duration-500 ease-smooth', on ? 'scale-x-100' : 'scale-x-0')} aria-hidden="true" />
                <span className={cn('block text-sm font-semibold', on ? 'text-azure-deep' : 'text-muted')}>{LABEL[t.r]}</span>
                <span className="num mt-2 block whitespace-nowrap text-xl font-bold tracking-[-0.04em] text-deep-900 sm:text-[1.625rem]">{pct(t.port, 1)}</span>
                <span className="num mt-1 block text-xs text-muted">
                  {t.annualise ? 'a year' : 'in the period'}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 pt-6 text-sm text-copy" aria-live="polite">
          <span className="num font-bold text-deep-900 sm:min-w-[7rem]">{date}</span>
          <span className="flex items-center gap-2"><span className="h-[3px] w-5 rounded bg-azure" aria-hidden="true" />Portfolio <b className="num font-bold text-deep-900">{shape.p[i].toFixed(1)}</b></span>
          <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-deep-900/40" aria-hidden="true" />Benchmark <b className="num font-bold text-deep-900">{shape.b[i].toFixed(1)}</b></span>
          <span className="text-muted">Both start the period at 100. Sample data.</span>
        </div>
      </div>

      <div
        ref={wrap}
        role="img"
        tabIndex={0}
        aria-label={`Sample portfolio and benchmark over ${LABEL[range].toLowerCase()}. Use the left and right arrow keys to read values.`}
        className="relative mt-2 cursor-crosshair touch-pan-y select-none focus-visible:-outline-offset-4"
        style={{ height: H }}
        onPointerMove={(e) => move(e.clientX)}
        onPointerDown={(e) => move(e.clientX)}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
      >
        <svg width="100%" height={H} viewBox={`0 0 ${width} ${H}`} preserveAspectRatio="none" aria-hidden="true" className="block">
          <defs>
            <linearGradient id="stage-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#356AE6" stopOpacity="0.26" />
              <stop offset="1" stopColor="#356AE6" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks(domain, narrow ? 3 : 4).map((t) => (
            <g key={t}>
              <line x1="0" x2={width} y1={yOf(t)} y2={yOf(t)} stroke="#101B2D" strokeOpacity="0.09" />
              <text x={gutter} y={yOf(t) - 7} className="num fill-muted text-[12px] font-medium">{t.toFixed(0)}</text>
            </g>
          ))}
          <path d={areaPath(p, H)} fill="url(#stage-fill)" />
          <path d={linePath(b)} fill="none" stroke="#101B2D" strokeOpacity="0.42" strokeWidth="1.75" strokeDasharray="5 5" />
          <path d={linePath(p)} fill="none" stroke="#356AE6" strokeWidth="2.75" strokeLinejoin="round" />
          {hover !== null && <line x1={p[i][0]} x2={p[i][0]} y1={0} y2={H} stroke="#101B2D" strokeOpacity="0.35" />}
          <circle cx={b[i][0]} cy={b[i][1]} r="5" fill="#EEF2F8" stroke="#6B788C" strokeWidth="2" />
          <circle cx={p[i][0]} cy={p[i][1]} r="7" fill={hover === null ? '#23B6A5' : '#356AE6'} stroke="#fff" strokeWidth="3" />
          {hover === null && gutter >= 96 && (
            <text x={p[last][0] + 16} y={p[last][1] + 4.5} className="fill-deep-900 text-[13px] font-bold">Portfolio</text>
          )}
        </svg>
      </div>
    </section>
  );
}

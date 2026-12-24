'use client';

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';
import { ASSET_CLASSES, CLASS_COLOR, HOLDINGS, HOUSEHOLD, PORTFOLIOS, TOTAL, cr, share } from '@/lib/site/demo-book';
import { seriesFor, sparkline, windowStats } from '@/lib/site/sample-data';
import { pct } from '@/lib/site/format';
import { CountUp } from '@/components/site/ui/Motion';
import { AppWindow, Gain } from '@/components/site/previews/AppWindow';
import { DrawChart } from '@/components/site/charts/DrawChart';
import { Sparkline } from '@/components/site/charts/Sparkline';

const YEAR = seriesFor('1Y', 110);
const STATS = windowStats(YEAR);
const TOP = HOLDINGS.filter((h) => h.gain !== undefined).slice(0, 4);
const MONTHS = ['Dec', 'Feb', 'Apr', 'Jun', 'Aug', 'Oct', 'Dec'];

/**
 * The hero's product view: the overview screen set back in space with the
 * household and allocation panels lifted off it. It opens close on the total
 * and pulls back, then settles flat as the visitor scrolls. Layers shift by a
 * few pixels with the pointer; none of this runs with reduced motion.
 */
export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.35', 'end start'] });
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const px = useSpring(mx, { stiffness: 60, damping: 18 });
  const py = useSpring(my, { stiffness: 60, damping: 18 });
  const settle = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const rotateY = useTransform([settle, px], ([s, x]: number[]) => -13 * s + x * 2.5);
  const rotateX = useTransform([settle, py], ([s, y]: number[]) => 7 * s - y * 2);
  const nearX = useTransform(px, (x) => x * 14);
  const nearY = useTransform(py, (y) => y * 10);
  const farX = useTransform(px, (x) => x * -9);
  const farY = useTransform(py, (y) => y * -7);

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const rest = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div ref={ref} className="relative lg:[perspective:2200px]" onPointerMove={onMove} onPointerLeave={rest}>
      <div className="pull-back lg:[transform-style:preserve-3d]">
        <motion.div className="relative origin-left lg:[transform-style:preserve-3d] max-lg:!transform-none" style={{ rotateY, rotateX }}>
          <AppWindow screen="Overview" label="Sample Orbit 360 overview for a household: total value, one-year performance and largest holdings">
            <Overview />
          </AppWindow>

          <motion.div className="relative z-10 mx-3 -mt-10 max-lg:!transform-none sm:ml-auto sm:mr-6 sm:w-[21rem] lg:absolute lg:-bottom-12 lg:-left-16 lg:m-0 lg:w-[19rem]" style={{ x: nearX, y: nearY, z: 90 }}>
            <div className="float-in" style={{ '--delay': '1s' } as CSSProperties}>
              <HouseholdPanel />
            </div>
          </motion.div>

          <motion.div className="absolute left-[27.5rem] top-[4.25rem] z-10 hidden w-[15.5rem] lg:block" style={{ x: farX, y: farY, z: 60 }}>
            <div className="float-in" style={{ '--delay': '1.2s' } as CSSProperties}>
              <AllocationPanel />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function Overview() {
  return (
    <div className="p-4 pb-12 sm:p-5 lg:pb-5">
      <p className="text-[0.75rem] text-muted">Total value, {HOUSEHOLD.asOf} close</p>
      <p className="num mt-1 text-[2.125rem] font-bold leading-none tracking-[-0.045em] text-deep-900 sm:text-[2.625rem]">
        <CountUp value={TOTAL} format={cr} duration={1.6} />
      </p>
      <dl className="mt-5 grid grid-cols-3 gap-4 border-y border-line py-3.5 text-[0.75rem] lg:max-w-[15rem] lg:grid-cols-2">
        <div>
          <dt className="text-muted">Unrealised gain</dt>
          <dd className="num mt-0.5 text-[0.9375rem] font-semibold text-emerald-deep">+{cr(HOUSEHOLD.gain)}</dd>
        </div>
        <div>
          <dt className="text-muted">XIRR, a year</dt>
          <dd className="num mt-0.5 text-[0.9375rem] font-semibold text-deep-900">{HOUSEHOLD.xirr.toFixed(1)}%</dd>
        </div>
        <div className="lg:hidden">
          <dt className="text-muted">Portfolios</dt>
          <dd className="num mt-0.5 text-[0.9375rem] font-semibold text-deep-900">{PORTFOLIOS.length}</dd>
        </div>
      </dl>

      <div className="mt-5 lg:mt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className="text-[0.8125rem] font-semibold text-deep-900">
            One-year performance <span className="num ml-1.5 text-emerald-deep">{pct(STATS.port, 1)}</span>
          </p>
          <p className="flex gap-4 text-[0.6875rem] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-[2px] w-4 rounded bg-azure" aria-hidden="true" />Household</span>
            <span className="flex items-center gap-1.5"><span className="w-4 border-t-[1.5px] border-dashed border-chart-ctx" aria-hidden="true" />Benchmark {pct(STATS.bench, 1)}</span>
          </p>
        </div>
        <DrawChart
          series={YEAR.map((d) => d.p)}
          benchmark={YEAR.map((d) => d.b)}
          height={190}
          delay={0.7}
          className="mt-3 h-[8.5rem] lg:h-[9.5rem]"
          label={`Sample one-year performance: household ${pct(STATS.port, 1)}, benchmark ${pct(STATS.bench, 1)}`}
        />
        <div className="mt-1.5 flex justify-between text-[0.625rem] text-muted" aria-hidden="true">
          {MONTHS.map((m, i) => <span key={i}>{m}</span>)}
        </div>
      </div>

      <div className="lg:ml-[6.5rem]">
      <table className="mt-5 w-full text-left text-[0.75rem]">
        <caption className="sr-only">Largest holdings in the sample household</caption>
        <thead>
          <tr className="border-b border-line text-[0.6875rem] text-muted">
            <th scope="col" className="py-2 font-medium">Largest holdings</th>
            <th scope="col" className="hidden py-2 font-medium sm:table-cell">12 months</th>
            <th scope="col" className="py-2 text-right font-medium">Value</th>
            <th scope="col" className="py-2 text-right font-medium">Gain</th>
          </tr>
        </thead>
        <tbody>
          {TOP.map((h, i) => (
            <tr key={h.id} className="border-b border-line last:border-0">
              <th scope="row" className="py-2 font-semibold text-deep-900">{h.short ?? h.name}</th>
              <td className="hidden py-2 sm:table-cell">
                <Sparkline values={sparkline(i * 7 + 11, 26, 0.004 + i * 0.0006, 0.02)} className="h-5 w-24" />
              </td>
              <td className="num py-2 text-right text-copy">{cr(h.value)}</td>
              <td className="py-2 text-right"><Gain v={h.gain!} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function HouseholdPanel() {
  const max = PORTFOLIOS[0].value;
  return (
    <div className="ui rounded-2xl border border-deep-900/[0.09] bg-white p-4 shadow-float sm:p-5">
      <p className="text-[0.8125rem] font-semibold text-deep-900">One household, four portfolios</p>
      <ul className="mt-3 space-y-3">
        {PORTFOLIOS.map((p, i) => (
          <li key={p.name} className="text-[0.75rem]">
            <div className="flex justify-between gap-3">
              <span className="font-medium text-copy">{p.name}</span>
              <span className="num font-semibold text-deep-900">{cr(p.value)}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-3">
              <span className="h-1.5 flex-1 rounded-full bg-sand">
                <span className="grow-x block h-full rounded-full bg-deep-900" style={{ width: `${(p.value / max) * 100}%`, '--delay': `${1.4 + i * 0.1}s` } as CSSProperties} />
              </span>
              <span className="num w-[4.5rem] text-right text-[0.6875rem] text-muted">XIRR {p.xirr.toFixed(1)}%</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AllocationPanel() {
  return (
    <div className="ui rounded-2xl border border-deep-900/[0.09] bg-white p-4 shadow-float">
      <p className="text-[0.8125rem] font-semibold text-deep-900">Asset allocation</p>
      <div className="mt-3 flex h-2.5 gap-[2px]" aria-hidden="true">
        {ASSET_CLASSES.map((a, i) => (
          <span key={a.label} className={cn('grow-x h-full', i === 0 && 'rounded-l', i === ASSET_CLASSES.length - 1 && 'rounded-r')} style={{ width: `${share(a.value)}%`, background: CLASS_COLOR[a.label], '--delay': `${1.5 + i * 0.08}s` } as CSSProperties} />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {ASSET_CLASSES.map((a) => (
          <li key={a.label} className="flex items-center gap-2 text-[0.6875rem]">
            <span className="h-2 w-2 rounded-[3px]" style={{ background: CLASS_COLOR[a.label] }} aria-hidden="true" />
            <span className="flex-1 text-copy">{a.label}</span>
            <span className="num font-semibold text-deep-900">{share(a.value).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

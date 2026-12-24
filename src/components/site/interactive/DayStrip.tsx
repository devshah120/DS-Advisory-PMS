'use client';

import { useInView, useReducedMotion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';

/** Minutes after 06:00 India time. The strip runs from one morning to the next. */
const at = (h: number, m = 0) => ((h - 6 + 24) % 24) * 60 + m;
const DAY = 24 * 60;

/** What the product does through a working day, in India time (US hours as in winter). */
const JOBS = [
  { t: at(7, 30), title: 'Corporate actions checked', body: 'New splits, bonuses, dividends and demergers are matched to every portfolio that holds the share.' },
  { t: at(9, 0), title: 'Morning news collected', body: 'Filings and headlines for the companies held, ready before the Indian market opens.' },
  { t: at(9, 15), title: 'Indian market opens', body: 'Open a portfolio and it is priced from the latest available quote.' },
  { t: at(15, 30), title: 'Indian market closes', body: 'NSE and BSE holdings settle on the day’s closing prices.' },
  { t: at(16, 10), title: 'Broker trades brought in', body: 'Connected Zerodha accounts send the day’s trades, with a second run at 20:30.' },
  { t: at(19, 0), title: 'Indian market scanned', body: 'End-of-day exchange files refresh the scanner. US morning headlines arrive too.' },
  { t: at(20, 0), title: 'US market opens', body: 'Dollar portfolios start moving while the rupee ones rest.' },
  { t: at(21, 0), title: 'Exchange rates updated', body: 'The rupee and dollar rate for combined views, and the SBI rate used in tax reports.' },
  { t: at(2, 30), title: 'US market closes', body: 'The last prices of the day come in for US holdings.' },
  { t: at(3, 0), title: 'The day is written down', body: 'Every portfolio’s value is saved, so tomorrow you can look back at today.' },
];
const SESSIONS = [
  { name: 'India', from: at(9, 15), to: at(15, 30), cls: 'bg-azure' },
  { name: 'United States', from: at(20, 0), to: at(2, 30), cls: 'bg-aqua !text-deep-900' },
];
const clock = (m: number) => `${String(Math.floor(m / 60 + 6) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const left = (m: number) => `${(m / DAY) * 100}%`;

export function DayStrip() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: '0px 0px -20% 0px' });
  const reduce = useReducedMotion();
  const [now, setNow] = useState(at(16, 10));
  const [playing, setPlaying] = useState(true);
  const run = playing && seen && !reduce;

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setNow((n) => (n + 5) % DAY), 130);
    return () => clearInterval(id);
  }, [run]);

  const past = JOBS.filter((j) => j.t <= now);
  const job = past[past.length - 1] ?? JOBS[JOBS.length - 1];
  const open = SESSIONS.find((s) => now >= s.from && now < s.to);

  return (
    <div ref={ref} role="group" aria-label="A day in Orbit 360, India time">
      <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-end md:gap-16">
        <p className="ui num text-[clamp(4.5rem,13vw,10.5rem)] font-bold leading-[0.8] tracking-[-0.07em] text-deep-900">{clock(now)}</p>
        <div className="min-h-[7.5rem] md:pb-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-copy">
            <span className={cn('h-2.5 w-2.5 rounded-full', open ? open.cls : 'bg-muted-soft')} aria-hidden="true" />
            {open ? `${open.name} is trading` : 'Both markets are closed'}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-[-0.035em] text-deep-900">{job.title}</p>
          <p className="mt-1.5 max-w-measure leading-relaxed text-copy">{job.body}</p>
        </div>
      </div>
      <div className="relative mt-12">
        <div className="relative h-20" aria-hidden="true">
          <div className="absolute inset-x-0 top-[4.25rem] h-px bg-deep-900/25" />
          {SESSIONS.map((s) => (
            <span key={s.name} className={cn('absolute top-0 flex h-12 items-center overflow-hidden rounded-xl px-3 text-xs font-bold text-white sm:text-sm', s.cls)} style={{ left: left(s.from), width: `${((s.to - s.from) / DAY) * 100}%` }}>
              <span className="max-sm:hidden">{s.name}</span>
              <span className="sm:hidden">{s.name === 'India' ? 'India' : 'US'}</span>
            </span>
          ))}
          {JOBS.map((j) => (
            <span key={j.t} className={cn('absolute top-[4.25rem] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-deep-900 transition-colors', j.t <= now ? 'bg-deep-900' : 'bg-white')} style={{ left: left(j.t) }} />
          ))}
          <span className="absolute -bottom-1 -top-2 w-0.5 -translate-x-1/2 rounded-full bg-deep-900" style={{ left: left(now) }} />
        </div>
        <input
          type="range"
          min={0}
          max={DAY - 5}
          step={5}
          value={now}
          onChange={(e) => {
            setPlaying(false);
            setNow(Number(e.target.value));
          }}
          aria-label="Time of day"
          aria-valuetext={`${clock(now)}, ${job.title}`}
          className="slider"
          style={{ '--fill': left(now) } as CSSProperties}
        />
        <div className="num flex items-center justify-between text-xs text-copy">
          <span>06:00</span>
          <span className="max-sm:hidden">12:00</span>
          <span>18:00</span>
          <span className="max-sm:hidden">00:00</span>
          <span>06:00</span>
        </div>
      </div>
      {!reduce && (
        <button type="button" onClick={() => setPlaying(!playing)} className="mt-6 inline-flex h-11 cursor-pointer items-center gap-2 text-sm font-bold text-azure-deep hover:text-deep-900">
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {playing ? 'Pause the day' : 'Play the day'}
        </button>
      )}
    </div>
  );
}

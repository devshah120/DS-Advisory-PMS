'use client';

import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, FileSearch, ShieldCheck, BookCheck, History, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';
import { SampleTag } from '@/components/site/ui/SampleTag';

type Stage = { key: string; label: string; icon: LucideIcon; date: string; title: string; lines: string[] };

/**
 * NVIDIA's 10-for-1 split (announced 22 May 2024, record date 6 June,
 * split-adjusted trading from 10 June 2024) progressing through Orbit360's
 * stages. The affected portfolios and quantities are illustrative.
 */
const STAGES: Stage[] = [
  {
    key: 'detect',
    label: 'Detected',
    icon: FileSearch,
    date: '22 May 2024',
    title: 'Split announced · NVDA 10-for-1',
    lines: ['Captured from the market data feed', 'Matched to 3 portfolios holding NVDA', 'Ex-date scheduled: 10 Jun 2024'],
  },
  {
    key: 'gate',
    label: 'Gate checks',
    icon: ShieldCheck,
    date: '10 Jun 2024',
    title: 'Automated review gates passed',
    lines: ['Ratio agrees with the provider record', 'Price confirmation: ex-date close ≈ 1/10 of prior', 'Entitlement taken from holdings on the ex-date eve'],
  },
  {
    key: 'book',
    label: 'Booked',
    icon: BookCheck,
    date: '10 Jun 2024',
    title: 'SPLIT rows written to each ledger',
    lines: ['S. Iyer: 120 → 1,200 sh (+1,080)', 'Cost basis carried; per-share cost ÷ 10', 'Holdings recomputed from the ledger'],
  },
  {
    key: 'audit',
    label: 'Audited',
    icon: History,
    date: '10 Jun 2024',
    title: 'Audit history recorded',
    lines: ['Action, ratio and source retained', 'Before / after quantity per portfolio', 'Each booked row tied back to its action'],
  },
];

export function CorporateActionPipeline({ className, dark = false }: { className?: string; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '0px 0px -15% 0px' });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Reduced motion: no auto-advance; show the completed lifecycle (after hydration).
  useEffect(() => {
    if (reduce) setActive(STAGES.length - 1);
  }, [reduce]);

  useEffect(() => {
    if (!inView || reduce || paused) return;
    const id = setInterval(() => setActive((a) => (a + 1) % STAGES.length), 2600);
    return () => clearInterval(id);
  }, [inView, reduce, paused]);

  const s = STAGES[active];
  return (
    <div
      ref={ref}
      className={cn('rounded-[16px] border p-4 sm:p-6', dark ? 'border-white/10 bg-navy-800/60' : 'border-line bg-white shadow-card', className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className={cn('font-display text-sm font-bold', dark ? 'text-white' : 'text-navy-900')}>Corporate action · lifecycle</p>
        <SampleTag dark={dark} label="Real event · sample portfolios" />
      </div>
      <ol className="relative grid grid-cols-4 gap-2" aria-label="Corporate action stages">
        <span className={cn('absolute left-[12.5%] right-[12.5%] top-[19px] h-px', dark ? 'bg-white/15' : 'bg-line-strong')} aria-hidden="true" />
        <motion.span
          className="absolute left-[12.5%] top-[19px] h-px origin-left bg-emerald"
          style={{ width: '75%' }}
          animate={{ scaleX: active / (STAGES.length - 1) }}
          transition={{ duration: reduce ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
        />
        {STAGES.map((st, i) => {
          const done = i < active;
          const cur = i === active;
          return (
            <li key={st.key} className="relative">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={cur ? 'step' : undefined}
                className="group flex w-full cursor-pointer flex-col items-center gap-2 text-center"
              >
                <span
                  className={cn(
                    'relative z-10 grid h-10 w-10 place-items-center rounded-full border transition-colors duration-300',
                    cur && 'border-emerald bg-emerald text-white shadow-[0_0_0_6px_rgba(22,134,106,0.15)]',
                    done && 'border-emerald bg-emerald-soft text-emerald-deep',
                    !cur && !done && (dark ? 'border-white/20 bg-navy-900 text-white/50' : 'border-line-strong bg-white text-muted'),
                  )}
                >
                  {done ? <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> : <st.icon className="h-4 w-4" aria-hidden="true" />}
                </span>
                <span className={cn('text-[0.6875rem] font-semibold sm:text-xs', cur ? (dark ? 'text-white' : 'text-navy-900') : dark ? 'text-white/55' : 'text-muted')}>{st.label}</span>
                <span className="sr-only">{done ? '(complete)' : cur ? '(current)' : '(pending)'}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className={cn('mt-6 min-h-[150px] rounded-xl border p-4', dark ? 'border-white/10 bg-navy-900/70' : 'border-line bg-paper/70')} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={s.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <p className={cn('num text-[0.6875rem] font-semibold uppercase tracking-[0.1em]', dark ? 'text-emerald-bright' : 'text-emerald-deep')}>
              {s.label} · {s.date}
            </p>
            <p className={cn('mt-1.5 font-display text-base font-bold', dark ? 'text-white' : 'text-navy-900')}>{s.title}</p>
            <ul className="mt-3 space-y-1.5">
              {s.lines.map((l) => (
                <li key={l} className={cn('flex gap-2 text-[0.8125rem]', dark ? 'text-white/75' : 'text-copy/80')}>
                  <span className={cn('mt-[0.55rem] h-1 w-1 shrink-0 rounded-full', dark ? 'bg-white/40' : 'bg-muted-soft')} aria-hidden="true" />
                  {l}
                </li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

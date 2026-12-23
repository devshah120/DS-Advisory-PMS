'use client';

import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Today in India or wherever the user sits, as a date input expects it. */
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const qty = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('en-IN', { maximumFractionDigits: 4 });

/** 2026-08-11 as "11 Aug 2026". Never through a Date in local time, which could move the day. */
export function day(iso: string | null): string {
  if (!iso) return '—';
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const NOTICE = {
  info: { box: 'border-border bg-surface-2', icon: <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary" /> },
  warning: { box: 'border-warning bg-warning-soft', icon: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" /> },
  success: { box: 'border-success bg-success-soft', icon: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> },
};

export function Notice({ tone = 'info', children, action, className }: { tone?: keyof typeof NOTICE; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] border px-3.5 py-2.5 text-[13px] text-ink', NOTICE[tone].box, className)}>
      <div className="flex min-w-0 flex-1 items-start gap-2">
        {NOTICE[tone].icon}
        <div className="min-w-0">{children}</div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/** A select without its own label, for tables. `aria-label` is required so it still has a name. */
export function InlineSelect({ className, invalid, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { 'aria-label': string; invalid?: boolean }) {
  return (
    <select
      className={cn(
        'h-9 w-full min-w-0 cursor-pointer rounded-[9px] border bg-white px-2.5 text-[13px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15',
        invalid ? 'border-warning' : 'border-border hover:border-border-strong',
        className,
      )}
      {...props}
    />
  );
}

export const th = 'whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary';

export const checkbox = 'h-4 w-4 shrink-0 cursor-pointer accent-[#1B365D] disabled:cursor-not-allowed disabled:opacity-40';

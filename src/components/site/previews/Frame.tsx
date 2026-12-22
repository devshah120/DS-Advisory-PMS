import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  CalendarClock,
  FileText,
  LayoutGrid,
  Search,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { Monogram } from '@/components/site/ui/Wordmark';
import { SampleTag } from '@/components/site/ui/SampleTag';

const RAIL: { icon: LucideIcon; key: string }[] = [
  { icon: LayoutGrid, key: 'dashboard' },
  { icon: Users, key: 'clients' },
  { icon: Briefcase, key: 'holdings' },
  { icon: ArrowLeftRight, key: 'transactions' },
  { icon: BarChart3, key: 'performance' },
  { icon: CalendarClock, key: 'events' },
  { icon: FileText, key: 'reports' },
  { icon: Search, key: 'research' },
];

/**
 * Application chrome around every product preview: a slim navigation rail,
 * a breadcrumb bar with the market scope, and the sample-data label.
 */
export function Frame({
  title,
  path,
  active = 'dashboard',
  market = 'IN · US',
  rail = true,
  className,
  children,
  label,
  bodyClassName,
}: {
  title: string;
  path?: string;
  active?: string;
  market?: string;
  rail?: boolean;
  className?: string;
  children: React.ReactNode;
  label: string;
  bodyClassName?: string;
}) {
  return (
    <figure
      className={cn('overflow-hidden rounded-card border border-deep-900/10 bg-white text-left shadow-float', className)}
      aria-label={label}
    >
      <div className="flex">
        {rail && (
          <div className="hidden w-12 shrink-0 flex-col items-center gap-1 border-r border-line bg-[#F8FAFD] py-3 sm:flex" aria-hidden="true">
            <Monogram className="mb-3 h-6 w-6" />
            {RAIL.map(({ icon: Icon, key }) => (
              <span
                key={key}
                className={cn('grid h-8 w-8 place-items-center rounded-md', key === active ? 'bg-deep-900 text-white' : 'text-muted-soft')}
              >
                <Icon className="h-[15px] w-[15px]" strokeWidth={1.75} />
              </span>
            ))}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2 text-[0.6875rem]">
              {!rail && <Monogram className="h-5 w-5" />}
              {path && <span className="hidden truncate text-muted sm:inline">{path} /</span>}
              <span className="truncate font-display text-[0.8125rem] font-semibold text-deep-900">{title}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden rounded-md border border-line px-1.5 py-0.5 text-[0.625rem] font-semibold tracking-wide text-muted md:inline">{market}</span>
              <SampleTag />
            </div>
          </div>
          <div className={cn('p-3 sm:p-4', bodyClassName)}>{children}</div>
        </div>
      </div>
    </figure>
  );
}

export function Panel({ title, aside, children, className }: { title?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-line bg-white p-3', className)}>
      {(title || aside) && (
        <div className="mb-2.5 flex items-center justify-between gap-2">
          {title && <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted">{title}</p>}
          {aside}
        </div>
      )}
      {children}
    </div>
  );
}

export function Delta({ v, suffix = '%', className }: { v: number; suffix?: string; className?: string }) {
  const up = v >= 0;
  return (
    <span className={cn('num relative inline-flex items-center gap-1 font-semibold', up ? 'text-emerald-deep' : 'text-loss', className)}>
      <svg viewBox="0 0 8 8" className="h-[0.55em] w-[0.55em]" aria-hidden="true">
        <path d={up ? 'M4 0.5 7.5 7H0.5Z' : 'M4 7.5 0.5 1h7Z'} fill="currentColor" />
      </svg>
      <span className="sr-only">{up ? 'up' : 'down'}</span>
      {Math.abs(v).toFixed(2)}
      {suffix}
    </span>
  );
}

export function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'green' | 'blue' | 'amber' | 'mist' | 'red' }) {
  const tones = {
    neutral: 'bg-sand text-copy/75',
    green: 'bg-emerald-soft text-emerald-deep',
    blue: 'bg-[#E6EEF8] text-[#1F5FBF]',
    amber: 'bg-[#F8EEDF] text-[#8A5A16]',
    mist: 'bg-deep-900 text-white',
    red: 'bg-loss-soft text-loss',
  } as const;
  return <span className={cn('inline-flex items-center rounded px-1.5 py-0.5 text-[0.625rem] font-semibold', tones[tone])}>{children}</span>;
}

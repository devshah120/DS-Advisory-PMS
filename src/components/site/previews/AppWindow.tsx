import { ArrowLeftRight, BarChart3, CalendarClock, FileText, LayoutGrid, Layers, Search, Users, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { Mark } from '@/components/site/ui/Wordmark';

export type Screen = 'Overview' | 'Portfolios' | 'Investments' | 'Performance' | 'Reports';

const RAIL: { icon: LucideIcon; label: string }[] = [
  { icon: LayoutGrid, label: 'Overview' },
  { icon: Users, label: 'Portfolios' },
  { icon: Layers, label: 'Investments' },
  { icon: BarChart3, label: 'Performance' },
  { icon: FileText, label: 'Reports' },
  { icon: ArrowLeftRight, label: 'Ledger' },
  { icon: CalendarClock, label: 'Corporate actions' },
];

/** The application's shell around a preview: navigation, breadcrumb, sample label. */
export function AppWindow({
  screen,
  scope = 'Mehta household',
  label,
  children,
  className,
  rail = 'lg',
}: {
  screen: Screen;
  scope?: string;
  label: string;
  children: React.ReactNode;
  className?: string;
  /** Breakpoint from which the navigation shows. */
  rail?: 'md' | 'lg';
}) {
  return (
    <figure aria-label={label} className={cn('ui overflow-hidden rounded-2xl border border-deep-900/[0.09] bg-white text-left shadow-float', className)}>
      <div className="flex">
        <div className={cn('hidden w-[10.75rem] shrink-0 flex-col border-r border-line bg-paper px-2.5 py-4', rail === 'md' ? 'md:flex' : 'lg:flex')} aria-hidden="true">
          <div className="mb-5 flex items-center gap-2 px-2">
            <Mark className="h-[1.375rem] w-[1.375rem]" />
            <span className="text-[0.8125rem] font-bold tracking-[-0.01em] text-deep-900">ORBIT 360</span>
          </div>
          {RAIL.map(({ icon: Icon, label: l }) => (
            <span key={l} className={cn('flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[0.75rem] font-medium', l === screen ? 'bg-azure-soft font-semibold text-azure-deep' : 'text-muted')}>
              <Icon className="h-[0.9375rem] w-[0.9375rem]" strokeWidth={1.75} />
              {l}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex h-12 items-center justify-between gap-3 border-b border-line px-4 sm:px-5">
            <p className="truncate text-[0.8125rem]">
              <span className="text-muted">{scope} / </span>
              <span className="font-semibold text-deep-900">{screen}</span>
            </p>
            <div className="flex shrink-0 items-center gap-3 text-[0.6875rem] text-muted">
              <Search className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
              <span className="rounded-md bg-sand px-2 py-1 font-medium text-deep-600">Sample data</span>
            </div>
          </div>
          {children}
        </div>
      </div>
    </figure>
  );
}

export function Gain({ v, className, dp = 1 }: { v: number; className?: string; dp?: number }) {
  const up = v >= 0;
  return (
    <span className={cn('num inline-flex items-center gap-1 whitespace-nowrap font-semibold', up ? 'text-emerald-deep' : 'text-loss', className)}>
      <svg viewBox="0 0 8 8" className="h-[0.5em] w-[0.5em]" aria-hidden="true">
        <path d={up ? 'M4 0.8 7.4 7H0.6Z' : 'M4 7.2 0.6 1h6.8Z'} fill="currentColor" />
      </svg>
      <span className="sr-only">{up ? 'up' : 'down'}</span>
      {Math.abs(v).toFixed(dp)}%
    </span>
  );
}

import { cn } from '@/lib/site/cn';

/** Every product preview carries this: the figures are illustrative, not client results. */
export function SampleTag({ className, dark = false, label = 'Sample data · Illustrative' }: { className?: string; dark?: boolean; label?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.12em]',
        dark ? 'bg-white/10 text-white/75' : 'bg-sand text-muted',
        className,
      )}
    >
      <span className={cn('h-1 w-1 rounded-full', dark ? 'bg-white/60' : 'bg-muted-soft')} aria-hidden="true" />
      {label}
    </span>
  );
}

export function SampleNote({ children, className, dark = false }: { children?: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <p className={cn('text-xs leading-relaxed', dark ? 'text-muted-dark' : 'text-muted', className)}>
      {children ?? 'Product preview with illustrative sample data. Figures are not client results and do not indicate future performance.'}
    </p>
  );
}

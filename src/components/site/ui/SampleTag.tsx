import { cn } from '@/lib/site/cn';

/** Every product preview carries this: the figures are illustrative, not client results. */
export function SampleTag({ className, dark = false, label = 'Sample data' }: { className?: string; dark?: boolean; label?: string }) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 whitespace-nowrap text-xs font-medium',
        dark ? 'text-white/70' : 'text-muted',
        className,
      )}
    >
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

import { cn } from '@/lib/site/cn';

/**
 * The D-PROFIT mark: a square monogram whose counter is cut by a rising
 * emerald stroke (the "clear perspective" line), set beside a tracked
 * Manrope wordmark. The hyphen is drawn as a short emerald rule.
 */
export function Monogram({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('shrink-0', className)}>
      <rect width="32" height="32" rx="7" fill={inverted ? '#FFFFFF' : '#101B2D'} />
      <path
        d="M9 8h6.6c5.2 0 8.4 3.2 8.4 8s-3.2 8-8.4 8H9V8Z"
        fill="none"
        stroke={inverted ? '#101B2D' : '#FFFFFF'}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M11.5 19.5 15 16l2.2 2.1 4.3-4.6" fill="none" stroke="#3CC39D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Monogram className="h-8 w-8" inverted={inverted} />
      <span
        className={cn(
          'flex items-center font-display text-[1.05rem] font-extrabold tracking-[0.16em]',
          inverted ? 'text-white' : 'text-navy-900',
        )}
      >
        D
        <span aria-hidden="true" className={cn('mx-[0.28em] inline-block h-[2.5px] w-[0.62em] rounded-full', inverted ? 'bg-emerald-bright' : 'bg-emerald')} />
        <span className="sr-only">-</span>
        PROFIT
      </span>
    </span>
  );
}

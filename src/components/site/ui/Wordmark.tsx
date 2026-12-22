import { cn } from '@/lib/site/cn';

/** The ORBIT360 mark: an orbit ring cut by a rising line, beside the wordmark. */
export function Monogram({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('shrink-0', className)}>
      <rect width="32" height="32" rx="4" fill={inverted ? '#FFFFFF' : '#12284C'} />
      <circle
        cx="16"
        cy="16"
        r="8.5"
        fill="none"
        stroke={inverted ? '#12284C' : '#FFFFFF'}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M11.5 19.5 15 16l2.2 2.1 4.3-4.6" fill="none" stroke="#A9CCF7" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Monogram className="h-8 w-8" inverted={inverted} />
      <span
        className={cn(
          'flex items-center font-display text-[1.2rem] font-semibold tracking-[0.02em]',
          inverted ? 'text-white' : 'text-deep-900',
        )}
      >
        ORBIT
        <span className={cn(inverted ? 'text-ice' : 'text-azure')}>360</span>
      </span>
    </span>
  );
}

import { cn } from '@/lib/site/cn';
import { Reveal } from './Motion';

type Tone = 'paper' | 'white' | 'sand' | 'mist';

const tones: Record<Tone, string> = {
  paper: 'bg-paper',
  white: 'bg-white',
  sand: 'bg-sand',
  mist: 'bg-mist',
};

export function Section({
  id,
  tone = 'paper',
  className,
  children,
  bordered = false,
  'aria-labelledby': labelledBy,
  'aria-label': label,
}: {
  id?: string;
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
  bordered?: boolean;
  'aria-labelledby'?: string;
  'aria-label'?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={cn('relative py-20 sm:py-28 lg:py-36', tones[tone], bordered && 'border-t border-line', className)}
    >
      {children}
    </section>
  );
}

/** Headline on the left, supporting sentence on the right, sharing a baseline. */
export function SectionHeader({
  id,
  title,
  lede,
  dark = false,
  stacked = false,
  className,
  as: H = 'h2',
}: {
  id?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  dark?: boolean;
  stacked?: boolean;
  className?: string;
  as?: 'h1' | 'h2';
}) {
  return (
    <Reveal className={cn(!stacked && lede && 'grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-20', className)}>
      <H id={id} className={cn('max-w-3xl text-display-lg font-semibold text-balance', dark && 'text-white')}>
        {title}
      </H>
      {lede && <p className={cn('lede max-w-measure', stacked && 'mt-6', !stacked && 'lg:pb-1.5', dark && 'text-muted-dark')}>{lede}</p>}
    </Reveal>
  );
}

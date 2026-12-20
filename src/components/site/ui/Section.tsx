import { cn } from '@/lib/site/cn';
import { Reveal } from './Motion';

type Tone = 'paper' | 'white' | 'navy' | 'sand';

const tones: Record<Tone, string> = {
  paper: 'bg-paper',
  white: 'bg-white',
  sand: 'bg-sand/60',
  navy: 'bg-navy-900 text-white',
};

export function Section({
  id,
  tone = 'paper',
  className,
  children,
  bordered = false,
  'aria-labelledby': labelledBy,
}: {
  id?: string;
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
  bordered?: boolean;
  'aria-labelledby'?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('relative py-20 sm:py-24 lg:py-28', tones[tone], bordered && 'border-t border-line', className)}
    >
      {children}
    </section>
  );
}

/** Editorial section header: index number, eyebrow, headline and lede. */
export function SectionHeader({
  id,
  index,
  eyebrow,
  title,
  lede,
  dark = false,
  align = 'left',
  className,
  as: H = 'h2',
}: {
  id?: string;
  index?: string;
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  dark?: boolean;
  align?: 'left' | 'center';
  className?: string;
  as?: 'h1' | 'h2';
}) {
  return (
    <Reveal className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
      {(index || eyebrow) && (
        <div className={cn('mb-5 flex items-center gap-4', align === 'center' && 'justify-center')}>
          {index && <span className={cn('num font-display text-xs font-bold', dark ? 'text-white/40' : 'text-muted-soft')}>{index}</span>}
          {eyebrow && <span className={cn('eyebrow', dark && 'eyebrow-dark')}>{eyebrow}</span>}
        </div>
      )}
      <H id={id} className={cn('text-display-md font-bold text-balance', dark && 'text-white')}>
        {title}
      </H>
      {lede && <p className={cn('lede mt-5 max-w-measure', align === 'center' && 'mx-auto', dark && 'text-muted-dark')}>{lede}</p>}
    </Reveal>
  );
}

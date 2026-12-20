import { Check } from 'lucide-react';
import { cn } from '@/lib/site/cn';

export function Checklist({ items, dark = false, className, columns = 1 }: { items: React.ReactNode[]; dark?: boolean; className?: string; columns?: 1 | 2 }) {
  return (
    <ul className={cn('grid gap-x-8 gap-y-3', columns === 2 && 'sm:grid-cols-2', className)}>
      {items.map((item, i) => (
        <li key={i} className={cn('flex gap-3 text-[0.9375rem] leading-relaxed', dark ? 'text-white/85' : 'text-copy/85')}>
          <span
            className={cn(
              'mt-[0.2rem] grid h-[1.125rem] w-[1.125rem] shrink-0 place-items-center rounded-full',
              dark ? 'bg-emerald-bright/15 text-emerald-bright' : 'bg-emerald-soft text-emerald-deep',
            )}
            aria-hidden="true"
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

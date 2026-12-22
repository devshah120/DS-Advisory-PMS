import { cn } from '@/lib/site/cn';

/** Ruled list. Lines rather than tick icons, like entries on a statement. */
export function Checklist({ items, dark = false, className, columns = 1 }: { items: React.ReactNode[]; dark?: boolean; className?: string; columns?: 1 | 2 }) {
  return (
    <ul className={cn('grid gap-x-10', columns === 2 && 'sm:grid-cols-2', className)}>
      {items.map((item, i) => (
        <li key={i} className={cn('border-t py-3 text-[0.9375rem] leading-relaxed', dark ? 'border-white/15 text-white/90' : 'border-line-strong text-copy')}>
          {item}
        </li>
      ))}
    </ul>
  );
}

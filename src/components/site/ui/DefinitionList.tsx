import { cn } from '@/lib/site/cn';

/** Term on the left, plain explanation on the right, one rule between entries. */
export function DefinitionList({ items, className, dense = false }: { items: { term: string; body: React.ReactNode }[]; className?: string; dense?: boolean }) {
  return (
    <dl className={cn('border-b border-line-strong', className)}>
      {items.map((it) => (
        <div key={it.term} className={cn('grid gap-2 border-t border-line-strong md:grid-cols-[1fr_1.5fr] md:gap-12', dense ? 'py-5' : 'py-7 lg:py-9')}>
          <dt className={cn('font-bold tracking-[-0.03em] text-deep-900', dense ? 'text-lg' : 'text-xl sm:text-2xl')}>{it.term}</dt>
          <dd className="max-w-[38rem] leading-[1.7] text-copy">{it.body}</dd>
        </div>
      ))}
    </dl>
  );
}

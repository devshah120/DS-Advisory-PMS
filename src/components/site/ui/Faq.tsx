import { cn } from '@/lib/site/cn';

/** Questions and answers on native disclosure elements, so they work without JavaScript and can be found with the browser's search. */
export function Faq({ items, className }: { items: { q: string; a: string }[]; className?: string }) {
  return (
    <div className={cn('border-b border-line-strong', className)}>
      {items.map((it) => (
        <details key={it.q} className="group border-t border-line-strong">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-bold leading-snug tracking-[-0.025em] text-deep-900 transition-colors hover:text-azure-deep sm:text-xl [&::-webkit-details-marker]:hidden">
            {it.q}
            <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 10h14" />
              <path d="M10 3v14" className="origin-center transition-transform duration-300 ease-smooth group-open:scale-y-0" />
            </svg>
          </summary>
          <p className="max-w-[44rem] pb-8 pr-10 leading-[1.7] text-copy">{it.a}</p>
        </details>
      ))}
    </div>
  );
}

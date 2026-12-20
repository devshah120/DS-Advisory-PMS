'use client';

import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/site/cn';

/** Accessible accordion: buttons with aria-expanded, regions labelled by their trigger. */
export function Accordion({ items, defaultOpen = 0 }: { items: { q: string; a: React.ReactNode }[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const uid = useId();
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => {
        const isOpen = open === i;
        const btn = `${uid}-b${i}`;
        const panel = `${uid}-p${i}`;
        return (
          <div key={item.q}>
            <h3 className="text-base">
              <button
                id={btn}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full cursor-pointer items-start justify-between gap-6 py-5 text-left font-display text-[1.0625rem] font-semibold text-navy-900 transition-colors hover:text-emerald-deep sm:py-6"
              >
                <span className="flex gap-5">
                  <span className="num mt-0.5 hidden w-6 shrink-0 text-xs font-bold text-muted-soft sm:block">{String(i + 1).padStart(2, '0')}</span>
                  {item.q}
                </span>
                <span
                  className={cn(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line-strong transition-[transform,background-color,border-color] duration-300 ease-out',
                    isOpen ? 'rotate-45 border-navy-900 bg-navy-900 text-white' : 'text-navy-900 group-hover:border-navy-900/50',
                  )}
                  aria-hidden="true"
                >
                  <Plus className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div
              id={panel}
              role="region"
              aria-labelledby={btn}
              className={cn('grid transition-[grid-template-rows,opacity] duration-300 ease-out', isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}
            >
              <div className="overflow-hidden" inert={!isOpen}>
                <p className="max-w-3xl pb-6 text-[0.9375rem] leading-[1.75] text-muted sm:pl-11">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

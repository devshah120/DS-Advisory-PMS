'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { JOURNEYS } from '@/lib/site/journeys';
import { Reveal } from '@/components/site/ui/Motion';
import { Glyph } from '@/components/site/ui/Glyph';
import { JourneyVisual } from './JourneyVisual';

/** Colour of each open panel. */
const TONE = ['bg-white', 'bg-aqua-soft', 'bg-azure-soft', 'bg-white', 'bg-sand'];

/**
 * Five audiences as five doors: one stands open, the rest wait as spines. On
 * small screens the same panels stack and open downwards.
 */
export function Journeys() {
  const [open, setOpen] = useState(1);
  return (
    <section id="solutions" aria-labelledby="journeys-title" className="bg-mist py-20 sm:py-28 lg:py-36">
      <div className="shell">
        <Reveal className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-20">
          <h2 id="journeys-title" className="max-w-[14ch] text-display-xl font-bold text-balance">
            One platform. Different wealth journeys.
          </h2>
          <p className="lede max-w-measure lg:pb-2">The same records serve everyone around a portfolio. What each of them needs to see is different.</p>
        </Reveal>

        <div className="mt-14 flex flex-col gap-2.5 lg:mt-20 lg:h-[41rem] lg:flex-row">
          {JOURNEYS.map((j, i) => {
            const isOpen = open === i;
            return (
              <article
                key={j.key}
                className={cn(
                  'relative overflow-hidden rounded-3xl transition-[flex-grow,background-color] duration-700 ease-smooth lg:basis-0',
                  isOpen ? cn(TONE[i], 'lg:grow-[9]') : 'bg-white/60 hover:bg-white lg:grow',
                )}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`journey-${j.key}`}
                    onClick={() => setOpen(i)}
                    className={cn(
                      'group flex w-full items-center gap-4 p-5 text-left sm:px-8',
                      isOpen ? 'cursor-default lg:pointer-events-none lg:absolute lg:left-0 lg:top-0 lg:z-10 lg:w-auto lg:px-10 lg:pt-11 xl:px-12' : 'cursor-pointer lg:absolute lg:inset-0 lg:flex-col lg:items-center lg:justify-between lg:px-0 lg:py-8',
                    )}
                  >
                    <Glyph name={j.glyph} className={cn('h-11 w-11 text-deep-800 transition-colors group-hover:text-azure', isOpen && 'text-azure', !isOpen && 'lg:order-2 lg:h-12 lg:w-12')} />
                    <span className={cn('whitespace-nowrap font-bold tracking-[-0.025em] text-deep-900', isOpen ? 'text-lg' : 'text-lg lg:order-1 lg:rotate-180 lg:[writing-mode:vertical-rl]')}>{j.label}</span>
                    {!isOpen && <ArrowRight className="ml-auto h-5 w-5 rotate-90 text-muted lg:hidden" aria-hidden="true" />}
                  </button>
                </h3>
                <div
                  id={`journey-${j.key}`}
                  inert={!isOpen}
                  className={cn('grid transition-[grid-template-rows,opacity] duration-500 ease-smooth lg:absolute lg:inset-y-0 lg:left-0 lg:block lg:w-[calc((min(100vw,80rem)-6.5rem)*9/13)]', isOpen ? 'grid-rows-[1fr] opacity-100 lg:delay-200' : 'grid-rows-[0fr] opacity-0')}
                >
                  <div className="overflow-hidden lg:h-full">
                    <div className="grid gap-10 px-5 pb-8 pt-2 sm:px-8 lg:h-full lg:grid-cols-1 lg:gap-9 lg:px-10 xl:grid-cols-[1fr_1fr] xl:px-12 lg:pb-12 lg:pt-32">
                      <div className="flex flex-col">
                        <p className="text-[clamp(1.75rem,2.7vw,2.375rem)] font-bold leading-[1.12] tracking-[-0.04em] text-deep-900 text-balance">{j.headline}</p>
                        <p className="mt-4 leading-[1.65] text-copy">{j.body}</p>
                        <ul className="mt-6 border-b border-deep-900/[0.12]">
                          {j.points.map((p) => (
                            <li key={p} className="border-t border-deep-900/[0.12] py-2.5 text-[0.9375rem] font-medium text-deep-900">{p}</li>
                          ))}
                        </ul>
                        <Link href={j.href} className="group/cta mt-7 inline-flex min-h-11 items-center gap-3 self-start font-bold tracking-[-0.01em] text-deep-900 lg:mt-auto">
                          <span className="grid h-11 w-11 place-items-center rounded-full bg-azure text-white transition-colors group-hover/cta:bg-deep-900" aria-hidden="true">
                            <ArrowRight className="h-4 w-4 transition-transform group-hover/cta:translate-x-0.5" />
                          </span>
                          {j.cta}
                        </Link>
                      </div>
                      <div className="self-center max-xl:hidden">
                        <JourneyVisual kind={j.key} active={isOpen} />
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

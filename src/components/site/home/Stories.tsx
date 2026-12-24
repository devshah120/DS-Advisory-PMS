'use client';

import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SCENARIOS, TESTIMONIALS } from '@/lib/site/proof';
import { Reveal } from '@/components/site/ui/Motion';

type Slide = { quote: string; name: string; detail: string; answer?: string; photo?: string };

const real = TESTIMONIALS.length > 0;
const SLIDES: Slide[] = real
  ? TESTIMONIALS.map((t) => ({ quote: t.quote, name: t.name, detail: `${t.designation}, ${t.company}`, photo: t.photo }))
  : SCENARIOS.map((s) => ({ quote: s.situation, name: s.who, detail: s.setting, answer: s.answer }));

/** Approved testimonials when there are any; until then, situations labelled as examples. */
export function Stories() {
  const [[i, dir], set] = useState<[number, number]>([0, 1]);
  const go = (d: number) => set([(i + d + SLIDES.length) % SLIDES.length, d]);
  const s = SLIDES[i];
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 60) go(info.offset.x < 0 ? 1 : -1);
  };
  const arrow = 'grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-deep-900/25 text-deep-900 transition-colors hover:border-deep-900 hover:bg-deep-900 hover:text-white';
  return (
    <section aria-labelledby="stories-title" aria-roledescription="carousel" className="overflow-hidden bg-aqua-soft py-20 sm:py-28 lg:py-36">
      <div className="shell">
        <Reveal className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <h2 id="stories-title" className="text-display-lg font-bold">Trust is built through clarity.</h2>
            {!real && <p className="mt-4 max-w-measure text-copy">Four questions Orbit 360 is built to answer. These are example situations, not customer quotes.</p>}
          </div>
          <div className="flex items-center gap-3">
            <span className="num mr-2 text-sm font-semibold text-copy">{i + 1} of {SLIDES.length}</span>
            <button type="button" onClick={() => go(-1)} aria-label="Previous" className={arrow}><ArrowLeft className="h-5 w-5" aria-hidden="true" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next" className={arrow}><ArrowRight className="h-5 w-5" aria-hidden="true" /></button>
          </div>
        </Reveal>
        <div className="relative mt-14 min-h-[29rem] border-t-2 border-deep-900 pt-10 sm:min-h-[24rem] lg:mt-20 lg:min-h-[21rem] lg:pt-14" aria-live="polite">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.figure
              key={i}
              custom={dir}
              variants={{ enter: (d: number) => ({ x: d * 90, opacity: 0 }), rest: { x: 0, opacity: 1 }, leave: (d: number) => ({ x: d * -60, opacity: 0 }) }}
              initial="enter"
              animate="rest"
              exit="leave"
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={onDragEnd}
              className="grid cursor-grab touch-pan-y gap-10 active:cursor-grabbing lg:grid-cols-[1.7fr_1fr] lg:gap-20"
            >
              <blockquote className="text-[clamp(1.75rem,3.7vw,3.25rem)] font-bold leading-[1.12] tracking-[-0.04em] text-deep-900 text-balance">{s.quote}</blockquote>
              <figcaption className="flex flex-col gap-6 lg:pt-2">
                {s.answer && <p className="text-lg leading-[1.6] text-copy">{s.answer}</p>}
                <div className="flex items-center gap-4 lg:mt-auto">
                  {s.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.photo} alt="" width={56} height={56} loading="lazy" className="h-14 w-14 rounded-full object-cover" />
                  ) : (
                    <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0" aria-hidden="true">
                      <circle cx="28" cy="28" r="27" fill="#fff" stroke="#101B2D" strokeOpacity="0.25" />
                      <circle cx="28" cy="22" r="8.5" fill="none" stroke="#101B2D" strokeWidth="1.6" />
                      <path d="M12.5 45a16 16 0 0 1 31 0" fill="none" stroke="#101B2D" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  )}
                  <div>
                    <p className="font-bold tracking-[-0.02em] text-deep-900">{s.name}</p>
                    <p className="text-sm text-copy">{s.detail}</p>
                  </div>
                </div>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

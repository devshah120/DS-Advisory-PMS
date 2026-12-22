import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { Reveal, Stagger, StaggerItem } from '@/components/site/ui/Motion';
import { Checklist } from '@/components/site/ui/Checklist';

/** Two-column feature: copy on one side, a product visual on the other. */
export function FeatureBlock({
  id,
  title,
  body,
  points,
  visual,
  flip = false,
  dark = false,
  note,
}: {
  id?: string;
  title: string;
  body: React.ReactNode;
  points?: React.ReactNode[];
  visual: React.ReactNode;
  flip?: boolean;
  dark?: boolean;
  note?: React.ReactNode;
}) {
  return (
    <div id={id} className={cn('grid scroll-mt-28 gap-10 lg:items-center lg:gap-20',flip ? 'lg:grid-cols-[1.25fr_1fr]' : 'lg:grid-cols-[1fr_1.25fr]')}>
      <Reveal className={cn(flip && 'lg:order-2')}>
        <h2 className={cn('text-display-md font-semibold text-balance', dark && 'text-white')}>{title}</h2>
        <div className={cn('mt-5 max-w-measure space-y-4 text-[1rem] leading-[1.75]', dark ? 'text-muted-dark' : 'text-muted')}>{body}</div>
        {points && <Checklist items={points} dark={dark} className="mt-8" columns={points.length > 5 ? 2 : 1} />}
        {note && <div className="mt-8">{note}</div>}
      </Reveal>
      <Reveal delay={0.1} className={cn(flip && 'lg:order-1')}>
        {visual}
      </Reveal>
    </div>
  );
}

/** A real sequence, so it keeps its numbers: one rule, a stop per step. */
export function Steps({ steps, dark = false }: { steps: { title: string; body: string }[]; dark?: boolean }) {
  return (
    <Stagger className={cn('grid gap-y-10 sm:grid-cols-2', steps.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
      {steps.map((s, i) => (
        <StaggerItem key={s.title} className="relative pr-8">
          <div className={cn('mb-6 flex items-center', dark ? 'text-ice' : 'text-azure')} aria-hidden="true">
            <span className="num grid h-12 w-12 shrink-0 place-items-center rounded-full border border-current font-display text-lg font-medium">{i + 1}</span>
            <span className="-mr-8 h-px flex-1 bg-current opacity-35" />
          </div>
          <h3 className={cn('text-xl font-semibold', dark && 'text-white')}>{s.title}</h3>
          <p className={cn('mt-2 text-[0.9375rem] leading-relaxed', dark ? 'text-muted-dark' : 'text-muted')}>{s.body}</p>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/** Index of platform modules, each linking to its page. */
export function ModuleIndex({ modules }: { modules: { title: string; body: string; href: string }[] }) {
  return (
    <ul className="border-b border-deep-900/25">
      {modules.map((m) => (
        <li key={m.href}>
          <Link href={m.href} className="group grid items-baseline gap-2 border-t border-deep-900/25 py-7 transition-colors duration-200 hover:bg-deep-900 sm:grid-cols-[1.1fr_1fr_auto] sm:gap-10 sm:py-9">
            <span className="font-display text-2xl font-semibold tracking-[-0.02em] text-deep-900 transition-[color,transform] duration-300 group-hover:translate-x-5 group-hover:text-white sm:text-[2rem]">{m.title}</span>
            <span className="text-[0.9375rem] leading-relaxed text-muted transition-[color,transform] duration-300 group-hover:translate-x-5 group-hover:text-muted-dark sm:group-hover:translate-x-0">{m.body}</span>
            <ArrowRight className="hidden h-5 w-5 self-center text-azure transition-[color,transform] duration-300 group-hover:-translate-x-5 group-hover:text-ice sm:block" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Capabilities set as ruled entries in columns, not cards. */
export function CapabilityGrid({ items, dark = false, columns = 3 }: { items: { title: string; body: string }[]; dark?: boolean; columns?: 2 | 3 | 4 }) {
  return (
    <Stagger gap={0.03} className={cn('grid gap-x-10 gap-y-12 sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3', columns === 4 && 'lg:grid-cols-4')}>
      {items.map((c) => (
        <StaggerItem key={c.title} className={cn('border-t-2 pt-5', dark ? 'border-ice' : 'border-deep-900')}>
          <h3 className={cn('text-lg font-semibold', dark && 'text-white')}>{c.title}</h3>
          <p className={cn('mt-2 text-[0.9375rem] leading-relaxed', dark ? 'text-muted-dark' : 'text-muted')}>{c.body}</p>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/** Pull quote–style statement of principle (not a testimonial). */
export function Principle({ children, attribution }: { children: React.ReactNode; attribution?: string }) {
  return (
    <Reveal>
      <figure className="max-w-5xl">
        <blockquote className="font-display text-display-lg font-semibold text-azure text-balance">{children}</blockquote>
        {attribution && <figcaption className="mt-6 text-sm font-medium text-muted">{attribution}</figcaption>}
      </figure>
    </Reveal>
  );
}

/** Legal page shell: table of contents beside the document. */
export function LegalDoc({ sections, children }: { sections: { id: string; title: string }[]; children: React.ReactNode }) {
  return (
    <div className="shell grid gap-12 pb-24 lg:grid-cols-[15rem_1fr] lg:gap-20">
      <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
        <p className="text-sm font-semibold text-deep-900">On this page</p>
        <ol className="mt-4 space-y-2 border-l border-line">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-0.5 pl-4 text-sm text-muted transition-colors hover:border-deep-900 hover:text-deep-900">
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <article className="prose-legal max-w-3xl">{children}</article>
    </div>
  );
}

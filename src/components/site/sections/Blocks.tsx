import Link from 'next/link';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { Reveal, Stagger, StaggerItem } from '@/components/site/ui/Motion';
import { Checklist } from '@/components/site/ui/Checklist';

/** Two-column feature: copy on one side, a product visual on the other. */
export function FeatureBlock({
  id,
  eyebrow,
  title,
  body,
  points,
  visual,
  flip = false,
  dark = false,
  note,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  body: React.ReactNode;
  points?: React.ReactNode[];
  visual: React.ReactNode;
  flip?: boolean;
  dark?: boolean;
  note?: React.ReactNode;
}) {
  return (
    <div id={id} className="grid scroll-mt-28 gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
      <Reveal className={cn(flip && 'lg:order-2')}>
        <p className={cn('eyebrow', dark && 'eyebrow-dark')}>{eyebrow}</p>
        <h2 className={cn('mt-5 text-display-md font-bold text-balance', dark && 'text-white')}>{title}</h2>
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

/** Numbered workflow, laid out horizontally on desktop. */
export function Steps({ steps, dark = false }: { steps: { title: string; body: string }[]; dark?: boolean }) {
  return (
    <Stagger className={cn('grid gap-px overflow-hidden rounded-[16px] border sm:grid-cols-2', steps.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3', dark ? 'border-white/10 bg-white/10' : 'border-line bg-line')}>
      {steps.map((s, i) => (
        <StaggerItem key={s.title} className={cn('p-6 sm:p-7', dark ? 'bg-navy-900' : 'bg-white')}>
          <span className={cn('num font-display text-sm font-extrabold', dark ? 'text-emerald-bright' : 'text-emerald-deep')}>{String(i + 1).padStart(2, '0')}</span>
          <h3 className={cn('mt-6 text-base font-bold', dark && 'text-white')}>{s.title}</h3>
          <p className={cn('mt-2 text-[0.9375rem] leading-relaxed', dark ? 'text-muted-dark' : 'text-muted')}>{s.body}</p>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/** Index of platform modules, each linking to its page. */
export function ModuleIndex({ modules }: { modules: { icon: LucideIcon; title: string; body: string; href: string }[] }) {
  return (
    <Stagger className="divide-y divide-line border-y border-line">
      {modules.map((m, i) => (
        <StaggerItem key={m.href}>
          <Link href={m.href} className="group grid items-center gap-4 py-7 transition-colors hover:bg-white/60 sm:grid-cols-[3rem_1fr_1.4fr_auto] sm:gap-8 sm:px-4">
            <span className="num font-display text-sm font-bold text-muted-soft">{String(i + 1).padStart(2, '0')}</span>
            <span className="flex items-center gap-3">
              <m.icon className="h-5 w-5 text-emerald-deep" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-display text-xl font-bold text-navy-900">{m.title}</span>
            </span>
            <span className="text-[0.9375rem] leading-relaxed text-muted">{m.body}</span>
            <span className="grid h-10 w-10 place-items-center rounded-full border border-line-strong text-navy-900 transition-colors group-hover:border-navy-900 group-hover:bg-navy-900 group-hover:text-white" aria-hidden="true">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/** Compact card grid for capabilities. */
export function CapabilityGrid({ items, dark = false, columns = 3 }: { items: { icon: LucideIcon; title: string; body: string }[]; dark?: boolean; columns?: 2 | 3 | 4 }) {
  return (
    <Stagger className={cn('grid gap-4 sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3', columns === 4 && 'lg:grid-cols-4')}>
      {items.map((c) => (
        <StaggerItem key={c.title} className={cn('rounded-[14px] border p-6', dark ? 'border-white/10 bg-navy-800/60' : 'border-line bg-white')}>
          <c.icon className={cn('h-5 w-5', dark ? 'text-emerald-bright' : 'text-emerald-deep')} strokeWidth={1.75} aria-hidden="true" />
          <h3 className={cn('mt-5 text-base font-bold', dark && 'text-white')}>{c.title}</h3>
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
      <figure className="mx-auto max-w-4xl text-center">
        <blockquote className="font-display text-display-md font-bold text-navy-900 text-balance">{children}</blockquote>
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
        <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-muted">On this page</p>
        <ol className="mt-4 space-y-2 border-l border-line">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-0.5 pl-4 text-sm text-muted transition-colors hover:border-navy-900 hover:text-navy-900">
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

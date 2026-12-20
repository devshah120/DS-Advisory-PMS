import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { SITE_URL } from '@/lib/site/config';
import { jsonLd } from '@/lib/site/seo';
import { Reveal } from './Motion';

type Crumb = { label: string; href: string };

export function Breadcrumbs({ items, dark = false }: { items: Crumb[]; dark?: boolean }) {
  const all = [{ label: 'Home', href: '/' }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="mb-8">
      <ol className={cn('flex flex-wrap items-center gap-1.5 text-xs font-medium', dark ? 'text-white/55' : 'text-muted')}>
        {all.map((c, i) => (
          <li key={c.href} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />}
            {i === all.length - 1 ? (
              <span aria-current="page" className={dark ? 'text-white/85' : 'text-copy'}>
                {c.label}
              </span>
            ) : (
              <Link href={c.href} className={cn('transition-colors', dark ? 'hover:text-white' : 'hover:text-navy-900')}>
                {c.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: `${SITE_URL}${c.href}` })),
        })}
      />
    </nav>
  );
}

/** Sub-page hero. `visual` sits to the right on desktop, below on mobile. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  lede,
  actions,
  visual,
  dark = false,
  meta,
}: {
  crumbs: Crumb[];
  eyebrow: string;
  title: React.ReactNode;
  lede: React.ReactNode;
  actions?: React.ReactNode;
  visual?: React.ReactNode;
  dark?: boolean;
  meta?: React.ReactNode;
}) {
  return (
    <header className={cn('relative overflow-hidden pb-16 pt-[calc(var(--nav-h)+3rem)] sm:pb-20 lg:pb-24', dark ? 'bg-navy-900 text-white' : 'bg-paper')}>
      {dark ? (
        <div className="dot-grid-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
      ) : (
        <div className="rule-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" aria-hidden="true" />
      )}
      <div className="shell relative">
        <Breadcrumbs items={crumbs} dark={dark} />
        <div className={cn('grid items-center gap-12 lg:gap-16', visual && 'lg:grid-cols-[1.02fr_1fr]')}>
          <Reveal>
            <p className={cn('eyebrow', dark && 'eyebrow-dark')}>{eyebrow}</p>
            <h1 className={cn('mt-5 text-display-lg font-extrabold text-balance', dark && 'text-white')}>{title}</h1>
            <p className={cn('lede mt-6 max-w-[36rem]', dark && 'text-muted-dark')}>{lede}</p>
            {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
            {meta && <div className="mt-10">{meta}</div>}
          </Reveal>
          {visual && <Reveal delay={0.12}>{visual}</Reveal>}
        </div>
      </div>
    </header>
  );
}

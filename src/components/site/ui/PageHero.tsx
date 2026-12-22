import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { SITE_URL } from '@/lib/site/config';
import { jsonLd } from '@/lib/site/seo';
import { Rosette, type SealName } from './Rosette';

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
              <Link href={c.href} className={cn('transition-colors', dark ? 'hover:text-white' : 'hover:text-deep-900')}>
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

/** Sub-page hero. Each page carries its own engraving behind the product visual. */
export function PageHero({
  crumbs,
  title,
  lede,
  actions,
  visual,
  seal = 'ledger',
}: {
  crumbs: Crumb[];
  title: React.ReactNode;
  lede: React.ReactNode;
  actions?: React.ReactNode;
  visual?: React.ReactNode;
  seal?: SealName;
}) {
  return (
    <header className="relative overflow-hidden bg-mist pb-20 pt-[calc(var(--nav-h)+2.5rem)] lg:pb-28">
      <Rosette seal={seal} className="absolute -right-80 -top-52 w-[52rem] text-azure/45 max-lg:[mask-image:linear-gradient(to_bottom,black_10%,transparent_45%)] lg:-right-40 lg:-top-24 lg:w-[68rem] lg:[mask-image:linear-gradient(to_right,transparent_16%,black_46%)]" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-mist from-30% to-transparent" aria-hidden="true" />
      <div className="shell relative">
        <Breadcrumbs items={crumbs} />
        <h1 className="rise mt-6 max-w-5xl text-display-xl font-semibold text-balance lg:mt-10">{title}</h1>
        <div className={cn('mt-10 grid gap-14 lg:mt-14', visual && 'lg:grid-cols-[1fr_1.35fr] lg:gap-16')}>
          <div className="rise" style={{ animationDelay: '90ms' }}>
            <p className="max-w-[34rem] text-lg leading-[1.6] text-copy/90">{lede}</p>
            {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
          </div>
          {visual && (
            <div className="rise" style={{ animationDelay: '180ms' }}>
              {visual}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

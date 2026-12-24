import Link from 'next/link';
import { cn } from '@/lib/site/cn';
import { SITE_URL } from '@/lib/site/config';
import { jsonLd } from '@/lib/site/seo';
import { Orbits, type OrbitsProps } from './Orbits';

type Crumb = { label: string; href: string };

export function Breadcrumbs({ items, dark = false, className }: { items: Crumb[]; dark?: boolean; className?: string }) {
  const all = [{ label: 'Home', href: '/' }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className={cn('flex flex-wrap items-center gap-2 text-sm font-medium', dark ? 'text-muted-dark' : 'text-muted')}>
        {all.map((c, i) => (
          <li key={c.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="opacity-50">/</span>}
            {i === all.length - 1 ? (
              <span aria-current="page" className={dark ? 'text-white' : 'text-deep-900'}>
                {c.label}
              </span>
            ) : (
              <Link href={c.href} className={cn('-mx-1 -my-3 px-1 py-3 transition-colors', dark ? 'hover:text-white' : 'hover:text-deep-900')}>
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
          itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: `${SITE_URL}${c.href.split('#')[0]}` })),
        })}
      />
    </nav>
  );
}

/**
 * Sub-page opening. `split` sets the product beside the copy, `stage` gives it
 * the full width underneath, and `plain` is type and orbits only.
 */
export function PageHero({
  crumbs,
  title,
  lede,
  actions,
  visual,
  layout = visual ? 'split' : 'plain',
  tone = 'mist',
  orbits,
  orbitsClass,
  aside = false,
}: {
  crumbs: Crumb[];
  title: React.ReactNode;
  lede: React.ReactNode;
  actions?: React.ReactNode;
  visual?: React.ReactNode;
  layout?: 'split' | 'stage' | 'plain';
  tone?: 'mist' | 'white' | 'teal' | 'blue';
  orbits?: Partial<OrbitsProps>;
  orbitsClass?: string;
  /** Sets the lede and actions to the right of the title on wide screens. */
  aside?: boolean;
}) {
  const bg = { mist: 'bg-mist', white: 'bg-white', teal: 'bg-aqua-soft', blue: 'bg-azure-soft' }[tone];
  const copy = (
    <>
      <h1 className={cn('rise text-display-xl font-bold text-balance', layout === 'split' ? 'max-w-[13ch] lg:text-[clamp(2.625rem,4.7vw,4.5rem)]' : 'max-w-[17ch]')}>{title}</h1>
      <div className="rise" style={{ animationDelay: '90ms' }}>
        <p className={cn('mt-7 max-w-[34rem] text-lg leading-[1.65] text-copy', aside && 'lg:mt-0')}>{lede}</p>
        {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </>
  );
  return (
    <header className={cn('relative isolate overflow-hidden pt-[calc(var(--nav-h)+2rem)]', bg, layout === 'stage' ? 'pb-0' : 'pb-20 lg:pb-28')}>
      {/* On a phone the satellites would cross the headline, so only the circles stay. */}
      <Orbits
        meet={135}
        satellites={[
          { orbit: 1, period: 48 },
          { orbit: 4, period: 24, accent: true },
        ]}
        {...orbits}
        className={cn('absolute -z-10 text-azure/30 max-sm:[&_.orbit-spin]:hidden', orbitsClass ?? '-right-[22rem] -top-[20rem] w-[52rem] max-lg:opacity-60 lg:-right-[14rem] lg:-top-[24rem] lg:w-[66rem]')}
      />
      <div className="shell">
        <Breadcrumbs items={crumbs} />
        {layout === 'split' ? (
          <div className="mt-10 grid gap-14 lg:mt-16 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-16">
            <div>{copy}</div>
            <div className="rise" style={{ animationDelay: '180ms' }}>
              {visual}
            </div>
          </div>
        ) : (
          <div className={cn('mt-10 lg:mt-20', aside && 'lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16')}>{copy}</div>
        )}
        {layout === 'stage' && (
          <div className="rise mt-14 lg:mt-20" style={{ animationDelay: '180ms' }}>
            {visual}
          </div>
        )}
      </div>
    </header>
  );
}

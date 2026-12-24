import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { jsonLd, pageMetadata } from '@/lib/site/seo';
import { BRAND, SITE_URL } from '@/lib/site/config';
import { GUIDES } from '@/lib/site/resources';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ARTICLES } from '@/components/site/resources/articles';
import { GuideArt } from '@/components/site/resources/GuideArt';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  return g ? pageMetadata({ title: g.title, path: `/resources/${slug}`, description: g.summary }) : {};
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const i = GUIDES.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const g = GUIDES[i];
  const next = GUIDES[(i + 1) % GUIDES.length];
  const date = new Date(`${g.published}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <>
      <article className="bg-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.summary, datePublished: g.published, author: { '@type': 'Organization', name: BRAND.name }, publisher: { '@id': `${SITE_URL}/#org` }, mainEntityOfPage: `${SITE_URL}/resources/${slug}` })}
        />
        <header className="shell pt-[calc(var(--nav-h)+2rem)]">
          <Breadcrumbs items={[{ label: 'Resources', href: '/resources' }, { label: g.topic, href: `/resources/${slug}` }]} />
          <div className="mx-auto max-w-[44rem] pt-14 lg:pt-20">
            <GuideArt slug={slug} className="rise -ml-3 w-36 sm:w-44" />
            <h1 className="rise mt-6 text-[clamp(2.25rem,5vw,4rem)] font-bold leading-[1.04] tracking-[-0.05em] text-balance">{g.title}</h1>
            <p className="rise mt-6 text-xl leading-[1.5] text-copy" style={{ animationDelay: '90ms' }}>{g.summary}</p>
            <p className="mt-6 text-sm text-muted"><time dateTime={g.published}>{date}</time></p>
          </div>
        </header>
        <div className="shell pb-24 pt-10 lg:pb-32">
          <div className="prose-article mx-auto max-w-[44rem]">{ARTICLES[slug]}</div>
        </div>
      </article>
      <Link href={`/resources/${next.slug}`} className="group block bg-azure-soft transition-colors duration-200 hover:bg-[#D6E2FC]">
        <span className="shell grid items-center gap-8 py-16 sm:grid-cols-[1fr_auto] lg:py-24">
          <span>
            <span className="text-copy">Next guide</span>
            <span className="mt-3 block max-w-[22ch] text-display-md font-bold text-deep-900 text-balance">{next.title}</span>
          </span>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-deep-900 text-white transition-transform duration-300 group-hover:translate-x-2"><ArrowRight className="h-7 w-7" aria-hidden="true" /></span>
        </span>
      </Link>
    </>
  );
}

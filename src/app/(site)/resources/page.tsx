import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { jsonLd, pageMetadata } from '@/lib/site/seo';
import { GUIDES } from '@/lib/site/resources';
import { FAQ } from '@/lib/site/faq';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { Faq } from '@/components/site/ui/Faq';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { GuideArt } from '@/components/site/resources/GuideArt';
import { Glossary } from '@/components/site/resources/Glossary';

export const metadata = pageMetadata({
  title: 'Resources',
  path: '/resources',
  description: 'Plain guides to returns, records and tax for people who look after investments, each with a working example, plus a glossary and answers to common questions.',
  keywords: ['XIRR Explained', 'FIFO Capital Gains', 'Demat Reconciliation', 'Portfolio Management Guides'],
});

export default function ResourcesPage() {
  const [first, ...rest] = GUIDES;
  return (
    <>
      <header className="bg-paper pt-[calc(var(--nav-h)+2rem)]">
        <div className="shell">
          <Breadcrumbs items={[{ label: 'Resources', href: '/resources' }]} />
          <div className="mt-10 grid gap-6 lg:mt-16 lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-16">
            <h1 className="rise text-display-xl font-bold text-balance">The sums behind the statement</h1>
            <nav aria-label="On this page" className="rise flex flex-wrap gap-x-8 gap-y-1 lg:justify-end" style={{ animationDelay: '90ms' }}>
              {[['#guides', 'Guides'], ['#glossary', 'Glossary'], ['#questions', 'Questions']].map(([h, t]) => <TextLink key={h} href={h}>{t}</TextLink>)}
            </nav>
          </div>
        </div>
      </header>

      <section id="guides" aria-label="Guides" className="scroll-mt-10 bg-paper pb-20 pt-12 sm:pb-28 lg:pb-36 lg:pt-20">
        <div className="shell">
          <Link href={`/resources/${first.slug}`} className="group grid overflow-hidden rounded-[2rem] bg-azure text-white md:grid-cols-[1fr_1.1fr]">
            <span className="flex flex-col justify-between gap-12 p-7 sm:p-10 lg:p-14">
              <span className="text-white">{first.topic}</span>
              <span>
                <span className="block text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1.04] tracking-[-0.05em] text-balance">{first.title}</span>
                <span className="mt-5 block max-w-md text-lg leading-[1.6]">{first.summary}</span>
                <span className="mt-8 inline-flex items-center gap-2.5 font-bold">Read the guide <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1.5" aria-hidden="true" /></span>
              </span>
            </span>
            <span className="grid place-items-center bg-azure-soft p-8 lg:p-14"><GuideArt slug={first.slug} className="w-full max-w-[30rem]" /></span>
          </Link>
          <ul className="mt-6 border-b border-line-strong lg:mt-10">
            {rest.map((g) => (
              <li key={g.slug} className="border-t border-line-strong first:border-t-0">
                <Link href={`/resources/${g.slug}`} className="group grid grid-cols-[5.5rem_1fr] items-center gap-6 py-7 sm:grid-cols-[9rem_1fr_auto] sm:gap-10 lg:py-9">
                  <span className="self-start rounded-2xl bg-sand p-2 transition-colors duration-200 group-hover:bg-azure-soft sm:p-4"><GuideArt slug={g.slug} className="w-full" /></span>
                  <span>
                    <span className="block text-sm text-muted">{g.topic}</span>
                    <span className="mt-1 block text-xl font-bold leading-[1.2] tracking-[-0.035em] text-deep-900 transition-colors group-hover:text-azure-deep sm:text-[1.75rem]">{g.title}</span>
                    <span className="mt-2.5 block max-w-[42rem] leading-[1.6] text-copy">{g.summary}</span>
                  </span>
                  <ArrowRight className="hidden h-7 w-7 text-deep-900 transition-transform duration-200 group-hover:translate-x-1.5 sm:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="glossary" aria-labelledby="glossary-title" className="scroll-mt-10 bg-aqua-soft py-20 sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal>
            <h2 id="glossary-title" className="mb-8 text-display-lg font-bold">In plain words</h2>
          </Reveal>
          <Glossary />
        </div>
      </section>

      <Section id="questions" tone="white" className="scroll-mt-10" aria-labelledby="faq-title">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) })} />
        <div className="shell grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="faq-title" className="text-display-lg font-bold text-balance">Questions about Orbit 360</h2>
            <TextLink href="/contact" className="mt-5">Ask us another</TextLink>
          </Reveal>
          <Faq items={FAQ} />
        </div>
      </Section>

      <CtaBand title="Now try it on a real portfolio." body="Or rather, on a sample shaped like yours. We’ll walk you through it." />
    </>
  );
}

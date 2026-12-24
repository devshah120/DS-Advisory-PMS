import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { TextLink } from '@/components/site/ui/Button';
import { Orbits } from '@/components/site/ui/Orbits';
import { LeadForm } from '@/components/site/forms/LeadForm';

export const metadata = pageMetadata({
  title: 'Request a Demo',
  path: '/request-a-demo',
  description: 'Ask for a personal demonstration of Orbit 360. Tell us what you look after and we’ll build the session around it, using sample data.',
  keywords: ['Wealth Management Software Demo', 'Portfolio Management Software Demo'],
});

const AGENDA = [
  ['You describe the problem.', 'What you look after, where the records are now, and what takes too long.'],
  ['We show it on a sample portfolio.', 'Shaped like yours, with made-up names and figures. You don’t need to share a client’s data.'],
  ['You ask the awkward questions.', 'Including what Orbit 360 doesn’t do.'],
];

export default function RequestDemoPage() {
  return (
    <section aria-labelledby="demo-title" className="relative isolate overflow-hidden bg-azure-soft pb-24 pt-[calc(var(--nav-h)+2rem)] lg:pb-32">
      <Orbits meet={0} satellites={[{ orbit: 0, period: 72 }, { orbit: 3, period: 36, accent: true }]} className="absolute -left-[36rem] top-[18rem] -z-10 w-[72rem] text-azure/30 max-lg:hidden" />
      <div className="shell">
        <Breadcrumbs items={[{ label: 'Request a demo', href: '/request-a-demo' }]} />
        <div className="mt-10 grid gap-14 lg:mt-16 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h1 id="demo-title" className="rise text-[clamp(2.625rem,5vw,4.75rem)] font-bold leading-[1.02] tracking-[-0.05em] text-balance">See it on a portfolio like yours</h1>
            <ol className="mt-10 space-y-7 lg:mt-14">
              {AGENDA.map(([t, b]) => (
                <li key={t}>
                  <p className="text-xl font-bold tracking-[-0.03em] text-deep-900">{t}</p>
                  <p className="mt-1.5 max-w-[28rem] leading-[1.65] text-copy">{b}</p>
                </li>
              ))}
            </ol>
            <TextLink href="/contact" className="mt-9">Just have a question? Contact us</TextLink>
          </div>
          <div className="rise" style={{ animationDelay: '120ms' }}>
            <LeadForm kind="demo" />
          </div>
        </div>
      </div>
    </section>
  );
}

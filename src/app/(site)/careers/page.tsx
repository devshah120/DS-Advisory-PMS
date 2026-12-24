import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Orbits } from '@/components/site/ui/Orbits';

export const metadata = pageMetadata({ title: 'Careers', path: '/careers', description: 'Working on Orbit 360. There are no open roles listed at the moment.' });

export default function CareersPage() {
  return (
    <section aria-labelledby="careers-title" className="relative isolate flex min-h-[86svh] flex-col overflow-hidden bg-aqua-soft pb-24 pt-[calc(var(--nav-h)+2rem)]">
      <Orbits meet={0} satellites={[{ orbit: 0, period: 72, accent: true }, { orbit: 4, period: 24 }]} className="absolute -right-[20rem] top-1/2 -z-10 w-[52rem] -translate-y-1/2 text-aqua-deep/35 max-lg:-right-[34rem] max-lg:opacity-60" />
      <div className="shell flex flex-1 flex-col">
        <Breadcrumbs items={[{ label: 'Careers', href: '/careers' }]} />
        <div className="my-auto pt-14">
          <h1 id="careers-title" className="rise max-w-[14ch] text-display-xl font-bold text-balance">We aren’t listing any roles just now</h1>
          <p className="rise mt-7 max-w-[34rem] text-lg leading-[1.65] text-copy" style={{ animationDelay: '90ms' }}>If you care about getting other people’s numbers right and think we should know you, write to us anyway. Openings will appear on this page.</p>
          <div className="rise mt-9" style={{ animationDelay: '160ms' }}>
            <ButtonLink href="/contact" variant="accent" size="lg" arrow>Write to Us</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

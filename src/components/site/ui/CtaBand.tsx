import { ButtonLink } from './Button';
import { Reveal } from './Motion';
import { CtaLine } from '@/components/site/charts/CtaLine';

/** Closing call to action, shared by every page; copy can be tailored per page. */
export function CtaBand({
  title = 'Bring Clarity to Every Portfolio.',
  body = 'Discover a more connected way to manage investments, understand performance and deliver meaningful client reporting.',
  primary = 'Schedule Your Private Demo',
  secondary = 'Talk to Our Team',
}: {
  title?: string;
  body?: string;
  primary?: string;
  secondary?: string;
}) {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden bg-navy-900 py-24 text-white sm:py-28 lg:py-32">
      <div className="dot-grid-dark pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" aria-hidden="true" />
      <CtaLine className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] w-full" />
      <div className="shell relative">
        <Reveal className="max-w-4xl">
          <p className="eyebrow eyebrow-dark">Clarity. Control. Confidence.</p>
          <h2 id="cta-title" className="mt-6 text-display-xl font-extrabold text-white text-balance">
            {title}
          </h2>
          <p className="lede mt-7 max-w-2xl text-muted-dark">{body}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/contact" variant="accent" size="lg" arrow>
              {primary}
            </ButtonLink>
            <ButtonLink href="/contact#talk" variant="outline-light" size="lg">
              {secondary}
            </ButtonLink>
          </div>
          <p className="mt-8 text-xs text-white/50">A walkthrough of the platform, shaped around the books you manage.</p>
        </Reveal>
      </div>
    </section>
  );
}

import { CONTACT_URL, DEMO_URL } from '@/lib/site/config';
import { ButtonLink } from './Button';
import { Orbits } from './Orbits';
import { Reveal } from './Motion';

const SATELLITES = [
  { orbit: 0, period: 72 },
  { orbit: 2, period: 36, accent: true },
  { orbit: 4, period: 24 },
  { orbit: 6, period: 18, accent: true },
];

/** Closing call to action, shared by every page; the copy can be tailored per page. */
export function CtaBand({
  title = 'Your wealth deserves a 360° view.',
  body = 'Discover a smarter way to organize investments, understand performance, and manage wealth.',
  primary = 'Book a Personal Demo',
  secondary = 'Talk to Our Team',
  large = false,
}: {
  title?: string;
  body?: string;
  primary?: string;
  secondary?: string;
  large?: boolean;
}) {
  return (
    <section aria-labelledby="cta-title" className={`on-dark relative isolate overflow-hidden bg-deep-900 ${large ? 'py-32 sm:py-40 lg:py-56' : 'py-24 sm:py-32 lg:py-40'}`}>
      <div className="measure-grid absolute inset-0 -z-10 [--grid-line:rgba(169,194,250,0.055)] [mask-image:radial-gradient(ellipse_at_70%_50%,black_10%,transparent_70%)]" aria-hidden="true" />
      <Orbits
        meet={180}
        satellites={SATELLITES}
        className="absolute -right-[30rem] top-1/2 -z-10 w-[56rem] -translate-y-1/2 text-ice/40 max-lg:opacity-50 sm:-right-[26rem] lg:-right-[13rem] lg:w-[62rem]"
      />
      <div className="absolute inset-y-0 left-0 -z-10 w-2/3 bg-gradient-to-r from-deep-900 from-35% to-transparent" aria-hidden="true" />
      <div className="shell">
        <Reveal>
          <h2 id="cta-title" className={`font-bold !text-white text-balance ${large ? 'max-w-[11ch] text-[clamp(2.75rem,7vw,6.25rem)] leading-[1] tracking-[-0.05em]' : 'max-w-[15ch] text-display-xl'}`}>
            {title}
          </h2>
          <p className="mt-7 max-w-[30rem] text-lg leading-[1.6] text-muted-dark">{body}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={DEMO_URL} size="lg" arrow>
              {primary}
            </ButtonLink>
            <ButtonLink href={CONTACT_URL} variant="outline-light" size="lg">
              {secondary}
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

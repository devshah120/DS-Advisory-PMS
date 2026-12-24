import { ButtonLink } from '@/components/site/ui/Button';
import { Orbits } from '@/components/site/ui/Orbits';
import { DEMO_URL } from '@/lib/site/config';
import { HeroStage } from './HeroStage';

/** Copy on the left; the product, and the orbits it gathers, running off the right edge. */
export function Hero() {
  return (
    <header className="relative isolate overflow-hidden bg-mist">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(60rem_40rem_at_78%_30%,#FFFFFF,transparent_70%)]" aria-hidden="true" />
      <div className="measure-grid absolute inset-0 -z-20 [mask-image:linear-gradient(to_bottom,transparent,black_30%,black_55%,transparent_95%)]" aria-hidden="true" />
      <Orbits
        meet={165}
        satellites={[
          { orbit: 0, period: 96 },
          { orbit: 2, period: 48, accent: true },
          { orbit: 4, period: 32 },
        ]}
        className="absolute -right-[26rem] -top-[14rem] -z-10 w-[58rem] text-azure/35 max-lg:[mask-image:linear-gradient(to_bottom,black_40%,transparent_75%)] lg:left-[calc(50%-10rem)] lg:right-auto lg:-top-[23rem] lg:w-[84rem]"
      />

      <div className="shell grid gap-14 pb-20 pt-[calc(var(--nav-h)+2.75rem)] lg:min-h-[min(100svh,58rem)] lg:grid-cols-[29rem_minmax(0,1fr)] xl:grid-cols-[33rem_minmax(0,1fr)] lg:items-center lg:gap-20 lg:pb-32 lg:pt-[calc(var(--nav-h)+3.5rem)]">
        <div>
          <h1 className="rise text-[clamp(2.875rem,5.5vw,5.25rem)] font-bold leading-[1] tracking-[-0.05em] text-balance">The bigger picture of your wealth.</h1>
          <p className="rise mt-7 text-xl font-bold leading-snug tracking-[-0.02em] text-deep-900" style={{ animationDelay: '80ms' }}>
            Every investment. Every portfolio. One intelligent view.
          </p>
          <p className="rise mt-3 max-w-[30rem] text-[1.0625rem] leading-[1.7] text-copy" style={{ animationDelay: '130ms' }}>
            Take complete control of your investment universe with a powerful platform that brings your portfolios, performance, and financial insights together.
          </p>
          <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '180ms' }}>
            <ButtonLink href={DEMO_URL} size="lg" arrow>
              Book a Personal Demo
            </ButtonLink>
            <ButtonLink href="#advantage" size="lg" variant="secondary">
              Explore Orbit 360
            </ButtonLink>
          </div>
          <p className="rise mt-6 text-sm text-muted" style={{ animationDelay: '220ms' }}>
            The household shown is an illustrative sample.
          </p>
        </div>
        <div className="lg:w-[56rem]">
          <HeroStage />
        </div>
      </div>
    </header>
  );
}

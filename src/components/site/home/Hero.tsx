import { ButtonLink } from '@/components/site/ui/Button';
import { Rosette } from '@/components/site/ui/Rosette';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { PortfolioDashboard } from '@/components/site/previews/PortfolioDashboard';

/** Two engravings, one per currency, overprinted where the books meet. */
export function Hero() {
  return (
    <header className="relative overflow-hidden bg-mist pt-[calc(var(--nav-h)+3.5rem)] lg:pt-[calc(var(--nav-h)+6rem)]">
      <Rosette seal="dollar" className="absolute -right-80 -top-28 w-[44rem] text-azure/55 max-lg:[mask-image:linear-gradient(to_bottom,black_30%,transparent_52%)] sm:-right-64 lg:-right-72 lg:-top-36 lg:w-[62rem]" />
      <Rosette seal="rupee" className="absolute -right-56 -top-10 w-[34rem] text-aqua/55 max-lg:[mask-image:linear-gradient(to_bottom,black_30%,transparent_55%)] sm:-right-24 lg:right-[1%] lg:top-14 lg:w-[45rem] lg:[mask-image:linear-gradient(to_right,transparent_2%,black_42%)]" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-mist from-30% to-transparent" aria-hidden="true" />

      <div className="shell relative">
        <h1 className="rise max-w-[13ch] text-[clamp(2.75rem,7.4vw,6.75rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
          Know what every portfolio really earned.
        </h1>
        <div className="rise mt-9 max-w-[33rem]" style={{ animationDelay: '100ms' }}>
          <p className="text-lg leading-[1.6] text-copy/90 sm:text-xl">
            Orbit360 keeps your Indian and US client books on one dated ledger, then works out holdings, returns and reports from it.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/contact" size="lg">
              Request a demo
            </ButtonLink>
            <ButtonLink href="/platform" size="lg" variant="secondary">
              See the platform
            </ButtonLink>
          </div>
        </div>
      </div>

      <div className="relative mt-20 lg:mt-28">
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-white" aria-hidden="true" />
        <div className="shell relative">
          <PortfolioDashboard />
          <SampleNote className="pt-4" />
        </div>
      </div>
    </header>
  );
}

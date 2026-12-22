import { ButtonLink } from './Button';
import { Reveal } from './Motion';
import { Rosette } from './Rosette';

/** Closing call to action, shared by every page; copy can be tailored per page. */
export function CtaBand({
  title = 'See it with a book like yours.',
  body = 'A private walkthrough using sample data, shaped around the markets and reports you deal with.',
  primary = 'Request a demo',
  secondary = 'Ask a question first',
}: {
  title?: string;
  body?: string;
  primary?: string;
  secondary?: string;
}) {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden bg-azure-soft py-24 sm:py-32 lg:py-40">
      <Rosette seal="rupee" still className="absolute -right-[24rem] top-1/2 w-[44rem] -translate-y-1/2 text-aqua/50 max-lg:[mask-image:linear-gradient(to_right,transparent_18%,black_45%)] sm:-right-64 lg:-right-32 lg:w-[54rem] lg:[mask-image:linear-gradient(to_right,transparent_4%,black_34%)]" />
      <Rosette seal="dollar" still className="absolute -right-[30rem] top-1/2 hidden w-[46rem] -translate-y-1/2 text-azure/45 lg:block" />
      <div className="shell relative">
        <Reveal className="max-w-3xl">
          <h2 id="cta-title" className="text-display-lg font-semibold text-balance">
            {title}
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-[1.6] text-copy/85">{body}</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <ButtonLink href="/contact" size="lg">
              {primary}
            </ButtonLink>
            <ButtonLink href="/contact#talk" variant="ghost" size="lg">
              {secondary}
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

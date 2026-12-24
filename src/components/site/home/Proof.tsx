import { PROOF } from '@/lib/site/proof';
import { Reveal } from '@/components/site/ui/Motion';

/** Credibility, set as statements rather than a row of counters. */
export function Proof() {
  return (
    <section aria-labelledby="proof-title" className="bg-white py-20 sm:py-28 lg:py-36">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <Reveal className="lg:sticky lg:top-36 lg:self-start">
          <h2 id="proof-title" className="max-w-[12ch] text-display-lg font-bold text-balance">
            Built for people who take wealth seriously.
          </h2>
        </Reveal>
        <dl className="border-b border-line-strong">
          {PROOF.map((p) => (
            <Reveal key={p.label} className="grid grid-cols-[4.5rem_1fr] items-center gap-6 border-t border-line-strong py-7 sm:grid-cols-[8.5rem_1fr] sm:gap-10 sm:py-9">
              <dt className="num font-display text-[clamp(3.5rem,8vw,6.5rem)] font-semibold leading-[0.85] tracking-[-0.06em] text-deep-900">{p.value}</dt>
              <dd className="max-w-[27rem] text-[1.0625rem] leading-[1.6] text-copy sm:text-lg">{p.label}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

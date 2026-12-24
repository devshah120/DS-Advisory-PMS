import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Reveal } from '@/components/site/ui/Motion';
import { Section } from '@/components/site/ui/Section';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { ClientQuestions } from '@/components/site/interactive/ClientQuestions';

export const metadata = pageMetadata({
  title: 'For Financial Advisors',
  path: '/solutions/financial-advisors',
  description:
    'Walk into every client review prepared. Orbit 360 shows financial advisors what each client holds, how it did, why, and what changed since you last met, with reports ready to send afterwards.',
  keywords: ['Financial Advisor Software India', 'Client Portfolio Review', 'Investment Advisor Reporting'],
});

export default function FinancialAdvisorsPage() {
  return (
    <>
      <PageHero
        tone="teal"
        layout="split"
        orbitsClass="hidden"
        crumbs={[{ label: 'Financial advisors', href: '/solutions/financial-advisors' }]}
        title="Make every client conversation more informed."
        lede="They’ll be here at eleven. You last met in September, and there are ten minutes left to remember everything."
        actions={
          <ButtonLink href={DEMO_URL} size="lg" arrow>
            Book a Personal Demo
          </ButtonLink>
        }
        visual={<Brief />}
      />

      <Section tone="sand" aria-labelledby="ask-title">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="ask-title" className="text-display-xl font-bold text-balance">Then they ask</h2>
            <p className="lede max-w-measure">Four questions that come up in almost every review. Choose one for an answer you could give without looking away.</p>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <ClientQuestions />
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="after-title">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <Reveal>
            <h2 id="after-title" className="text-display-lg font-bold text-balance">Before they reach the car</h2>
            <p className="lede mt-5">The figures you just discussed are the figures in the file. Nothing has to be typed up again.</p>
          </Reveal>
          <Reveal>
            <ul className="border-b-2 border-deep-900">
              {[
                ['The review pack', 'PDF', 'Performance, allocation, holdings and your commentary for the quarter.'],
                ['The holdings statement', 'Excel', 'Every position with live formulas, for the client who likes to check.'],
                ['A login of their own', 'Read only', 'They can look whenever they like and can’t change a thing.'],
              ].map(([t, f, b]) => (
                <li key={t} className="grid gap-x-8 gap-y-2 border-t-2 border-deep-900 py-7 sm:grid-cols-[1fr_auto]">
                  <h3 className="text-2xl font-bold tracking-[-0.035em] text-deep-900 sm:text-3xl">{t}</h3>
                  <span className="text-sm font-bold text-azure-deep sm:pt-2">{f}</span>
                  <p className="max-w-measure text-copy sm:col-span-2">{b}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <section aria-labelledby="between-title" className="on-dark bg-deep-800 py-20 text-white sm:py-28 lg:py-36">
        <div className="shell">
          <Reveal className="max-w-3xl">
            <h2 id="between-title" className="text-display-lg font-bold !text-white text-balance">Until next time, know who to call</h2>
            <p className="mt-5 max-w-measure text-lg leading-[1.6] text-muted-dark">The market scanner can look only at what your clients own, so a share at its lowest in a year comes with the names of the people holding it.</p>
          </Reveal>
          <ul className="mt-14 border-b border-white/20 lg:mt-20">
            {[
              { share: 'Cera Sanitaryware', what: 'Lowest close in 52 weeks', who: ['Kapoor', 'Mehta', 'Nair'] },
              { share: 'Bajaj Finance', what: 'Highest close in 52 weeks', who: ['Iyer', 'Mehta', 'Pai', 'Rao', 'Sethi'] },
              { share: 'KEI Industries', what: 'Unusually heavy trading', who: ['Bose', 'Kapoor'] },
            ].map((r) => (
              <li key={r.share} className="grid gap-x-8 gap-y-2 border-t border-white/20 py-7 md:grid-cols-[1.1fr_1fr_1.2fr] md:items-baseline">
                <h3 className="text-xl font-bold tracking-[-0.03em] !text-white sm:text-2xl">{r.share}</h3>
                <p className="text-muted-dark">{r.what}</p>
                <p className="font-bold max-md:mt-2"><span className="sr-only">Held by </span>{r.who.join(', ')}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-muted-dark">Sample results and clients. A scan result is information, not a recommendation.</p>
          <TextLink href="/platform/market-intelligence" dark className="mt-8">More on market intelligence</TextLink>
        </div>
      </section>

      <CtaBand title="Your next review could start like this." body="Pick a client you’re seeing soon and we’ll show you how the ten minutes before would go." />
    </>
  );
}

/** What the client's page says ten minutes before they arrive. 3.86 + 0.10 + 0.16 = 4.12. */
function Brief() {
  return (
    <figure className="ui num relative" aria-label="Sample client brief before a meeting">
      <p className="absolute -top-10 right-2 text-[clamp(4rem,9vw,8rem)] font-bold leading-none tracking-[-0.07em] text-[#2F9488] lg:-top-16" aria-hidden="true">10:50</p>
      <div className="relative mt-10 rounded-3xl bg-white p-6 shadow-float sm:p-9">
        <p className="text-2xl font-bold tracking-[-0.04em] text-deep-900 sm:text-3xl">Rohan Kapoor</p>
        <p className="mt-1 text-muted">Since you last met, 12 September to 18 December</p>
        <div className="mt-8 flex h-14 gap-1" aria-hidden="true">
          <span className="grow-x rounded-l-xl rounded-r-md bg-chart-ctx" style={{ width: `${(3.86 / 4.12) * 100}%` }} />
          <span className="grow-x rounded-md bg-deep-900" style={{ width: `${(0.1 / 4.12) * 100}%` }} />
          <span className="grow-x rounded-l-md rounded-r-xl bg-aqua" style={{ width: `${(0.16 / 4.12) * 100}%` }} />
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {[['In September', '₹3.86 Cr', 'bg-chart-ctx'], ['Added', '₹10.0 L', 'bg-deep-900'], ['Market gain', '₹16.0 L', 'bg-aqua'], ['Now', '₹4.12 Cr', '']].map(([k, v, c]) => (
            <div key={k}><dt className="flex items-center gap-2 text-[0.8125rem] text-muted">{c && <span className={`h-2.5 w-2.5 rounded-[3px] ${c}`} aria-hidden="true" />}{k}</dt><dd className="mt-1 text-xl font-bold tracking-[-0.04em] text-deep-900">{v}</dd></div>
          ))}
        </dl>
        <h2 className="mt-9 text-base font-bold tracking-[-0.02em] text-deep-900">Worth raising</h2>
        <ul className="mt-3 border-b border-line">
          {['HDFC Bank is now 14% of the shares', 'KEI Industries splits on 7 January', 'Cera is 8.3% below what was paid'].map((t) => (
            <li key={t} className="flex items-center gap-3 border-t border-line py-3.5 text-copy"><span className="h-2 w-2 shrink-0 rounded-full bg-azure" aria-hidden="true" />{t}</li>
          ))}
        </ul>
        <figcaption className="mt-5 text-xs text-muted">Sample client, drawn from the portfolio, events and exposure screens.</figcaption>
      </div>
    </figure>
  );
}

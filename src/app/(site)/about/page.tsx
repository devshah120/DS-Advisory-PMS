import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { TextLink } from '@/components/site/ui/Button';
import { Mark } from '@/components/site/ui/Wordmark';
import { Reveal } from '@/components/site/ui/Motion';
import { Section } from '@/components/site/ui/Section';
import { CtaBand } from '@/components/site/ui/CtaBand';

export const metadata = pageMetadata({
  title: 'About',
  path: '/about',
  description: 'Orbit 360 exists because wealth gets scattered and records shouldn’t. What we believe about portfolio records, and what we won’t do.',
});

const WORDS = [
  { t: 'Connected.', b: 'Brokers, funds, family members and two countries’ markets, brought into one set of books. Each keeps its own identity inside it.' },
  { t: 'Understood.', b: 'A value tells you what you have. A return tells you how it’s doing. We keep the two apart, and explain how each was worked out.' },
  { t: 'In control.', b: 'Anything that needs judgement waits for a person. Orbit 360 prepares the decision and records it, but the decision is yours.' },
];

const WONT = [
  ['Guess.', 'If a price can’t be confirmed or an entry looks wrong, it’s marked. We don’t smooth it over to make the page look tidy.'],
  ['Tell you what to buy.', 'Orbit 360 is software for keeping and reading portfolio records. It doesn’t give investment advice.'],
  ['Average what can’t be averaged.', 'A household’s return comes from all its cash flows together, because the average of its members’ returns answers a different question.'],
  ['Sell your information.', 'What you keep in Orbit 360 is there for you and the people you allow to see it.'],
  ['Show you pretend results.', 'Every portfolio on this website is made up, and says so. We don’t publish client numbers or borrow anyone’s logo.'],
];

export default function AboutPage() {
  return (
    <>
      <header className="bg-paper pt-[calc(var(--nav-h)+2rem)]">
        <div className="shell">
          <Breadcrumbs items={[{ label: 'About', href: '/about' }]} />
          <h1 className="rise mt-12 max-w-[13ch] pb-24 text-[clamp(3rem,9.4vw,9rem)] font-bold leading-[0.96] tracking-[-0.06em] text-balance lg:mt-20 lg:pb-36">Money gets scattered. Records shouldn’t.</h1>
        </div>
      </header>

      <section aria-label="Why Orbit 360 exists" className="bg-paper pb-24 lg:pb-36">
        <div className="shell">
          <Reveal className="border-t-2 border-deep-900 pt-10 lg:ml-[33.333%] lg:pt-14">
            <div className="space-y-7 text-[clamp(1.25rem,2vw,1.625rem)] leading-[1.5] tracking-[-0.02em] text-deep-900">
              <p>Nobody plans to end up with eleven logins. A demat account opened for a public issue. Funds bought through three apps. A trust set up by a grandparent. Shares from an employer in another country.</p>
              <p>Each one sends its own statement, in its own format, up to its own date. Put together, they should answer the simplest question there is: how are we doing? Usually they can’t.</p>
              <p>Orbit 360 is built to answer it. It starts from the entries themselves, every purchase, sale, dividend and split with its date, and works everything else out from there.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="mark-title" className="on-dark overflow-hidden bg-deep-900 py-20 text-white sm:py-28 lg:py-36">
        <div className="shell grid gap-14 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-20">
          <Reveal className="mx-auto w-full max-w-[22rem] lg:max-w-[34rem]">
            <Mark inverted className="h-auto w-full" />
          </Reveal>
          <Reveal>
            <h2 id="mark-title" className="text-display-md font-bold !text-white text-balance">A full circle and a degree sign</h2>
            <p className="mt-5 max-w-measure text-lg leading-[1.65] text-muted-dark">That’s all our mark is: 360°. The line grows and thins the way an orbit does, and the circles you’ll see around this site all touch at one point, however different their size. The point is where you stand.</p>
            <dl className="mt-12 border-b border-white/20">
              {WORDS.map((w) => (
                <div key={w.t} className="border-t border-white/20 py-7">
                  <dt className="text-2xl font-bold tracking-[-0.04em] sm:text-3xl">{w.t}</dt>
                  <dd className="mt-3 max-w-measure leading-[1.65] text-muted-dark">{w.b}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <Section tone="white" aria-labelledby="wont-title">
        <div className="shell">
          <Reveal>
            <h2 id="wont-title" className="text-display-xl font-bold">We won’t</h2>
          </Reveal>
          <ul className="mt-10 lg:mt-14">
            {WONT.map(([t, b]) => (
              <li key={t} className="reveal grid gap-3 border-t border-line-strong py-8 lg:grid-cols-[1.35fr_1fr] lg:items-baseline lg:gap-16 lg:py-10">
                <h3 className="text-[clamp(1.75rem,4.2vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.05em] text-azure text-balance">{t}</h3>
                <p className="max-w-measure text-lg leading-[1.65] text-copy">{b}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-x-10 gap-y-2 border-t border-line-strong pt-8">
            <TextLink href="/platform">What Orbit 360 does today</TextLink>
            <TextLink href="/resources">How we work things out</TextLink>
          </div>
        </div>
      </Section>

      <CtaBand title="Count your logins." body="Then let us show you what they look like as one portfolio." />
    </>
  );
}

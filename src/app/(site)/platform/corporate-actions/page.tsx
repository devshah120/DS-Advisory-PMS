import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { ActionExplorer } from '@/components/site/interactive/ActionExplorer';

export const metadata = pageMetadata({
  title: 'Corporate Actions: Splits, Bonuses, Dividends and Demergers',
  path: '/platform/corporate-actions',
  description:
    'Splits, bonuses, dividends, demergers, rights and buybacks matched to every portfolio that held the share, checked before they are booked, with the original cost carried through.',
  keywords: ['Corporate Actions Software', 'Stock Split Accounting', 'Demerger Cost Calculation'],
});

/** Real dates for NVIDIA's 10-for-1 split. Shareholding is a sample. */
const NVDA = [
  { d: '22 May 2024', t: 'Announced', b: 'The company says each share will become ten.' },
  { d: '07 Jun 2024', t: 'The evening before', b: 'Whoever holds shares at this close is entitled. A sample portfolio holds 120.' },
  { d: '10 Jun 2024', t: 'Split takes effect', b: 'The price opens at about a tenth of what it was, which confirms the ratio.' },
  { d: '10 Jun 2024', t: 'In the ledger', b: 'An entry for 1,080 more shares. The portfolio holds 1,200 at the same total cost.' },
];

export default function CorporateActionsPage() {
  return (
    <>
      <PageHero
        tone="teal"
        layout="stage"
        orbits={{ meet: 200 }}
        crumbs={[
          { label: 'Features', href: '/platform' },
          { label: 'Corporate actions', href: '/platform/corporate-actions' },
        ]}
        title="The company changed your holding. Your records should know."
        lede="Splits, bonuses, dividends and demergers happen whether or not anyone updates the spreadsheet. Pick one to see what it does to 400 shares."
        actions={
          <ButtonLink href={DEMO_URL} size="lg" arrow>
            Book a Personal Demo
          </ButtonLink>
        }
        visual={
          <div className="relative pb-20 lg:pb-28">
            <ActionExplorer />
          </div>
        }
      />

      <section aria-labelledby="who-title" className="bg-white">
        <h2 id="who-title" className="sr-only">What books itself and what waits for you</h2>
        <div className="grid lg:grid-cols-2">
          <div className="bg-deep-900 px-5 py-20 text-white sm:px-8 lg:py-32 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-20">
            <Reveal>
              <h3 className="text-display-md font-bold !text-white">Books itself</h3>
              <p className="mt-4 max-w-md leading-[1.7] text-muted-dark">Routine events with nothing to decide. They are entered on the day they are due.</p>
              <ul className="mt-10 border-b border-white/20">
                {[['Ordinary dividends', 'Credited to cash for the shares held the evening before'], ['Confirmed splits', 'When two sources agree, or the price itself proves the ratio']].map(([t, b]) => (
                  <li key={t} className="border-t border-white/20 py-5">
                    <p className="text-xl font-bold tracking-[-0.03em]">{t}</p>
                    <p className="mt-1 text-[0.9375rem] text-muted-dark">{b}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
          <div className="bg-azure-soft px-5 py-20 sm:px-8 lg:py-32 lg:pl-20 lg:pr-[max(2rem,calc((100vw-80rem)/2+2rem))]">
            <Reveal>
              <h3 className="text-display-md font-bold">Waits for you</h3>
              <p className="mt-4 max-w-md leading-[1.7] text-copy">Anything with a choice in it, or a ratio only one source has reported. You see each portfolio affected before you approve.</p>
              <ul className="mt-10 border-b border-deep-900/20">
                {[['Bonus issues and demergers', 'Terms and cost split shown for review'], ['Rights and buybacks', 'Enter how many shares each client took up or gave back'], ['Mergers', 'Tick the clients whose broker has already made the change']].map(([t, b]) => (
                  <li key={t} className="border-t border-deep-900/20 py-5">
                    <p className="text-xl font-bold tracking-[-0.03em] text-deep-900">{t}</p>
                    <p className="mt-1 text-[0.9375rem] text-copy">{b}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      <Section tone="paper" aria-labelledby="nvda-title">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="nvda-title" className="max-w-[16ch] text-display-lg font-bold text-balance">
              When NVIDIA split ten for one
            </h2>
            <p className="lede max-w-measure">A real split, followed from the announcement to the ledger.</p>
          </Reveal>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl bg-line-strong sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
            {NVDA.map((n, i) => (
              <li key={n.t} className={i === 3 ? 'flex flex-col bg-azure p-7 text-white lg:min-h-[21rem]' : 'flex flex-col bg-white p-7 lg:min-h-[21rem]'}>
                <p className={i === 3 ? 'num text-sm text-white' : 'num text-sm text-muted'}>{n.d}</p>
                <p className={i === 3 ? 'mt-1 text-xl font-bold tracking-[-0.03em]' : 'mt-1 text-xl font-bold tracking-[-0.03em] text-deep-900'}>{n.t}</p>
                <p className={i === 3 ? 'mt-10 leading-[1.6] text-white lg:mt-auto' : 'mt-10 leading-[1.6] text-copy lg:mt-auto'}>{n.b}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-xs text-muted">The company, ratio and dates are real. The portfolio is a sample.</p>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="undo-title" className="lg:py-28">
        <div className="shell grid gap-6 md:grid-cols-[1fr_1.2fr] md:gap-16">
          <h2 id="undo-title" className="text-display-md font-bold text-balance">And if the terms change later?</h2>
          <div className="space-y-4 leading-[1.7] text-copy">
            <p>Demerger cost ratios are often revised after the event. A booked demerger can be rolled back and entered again with the new terms, and both steps stay in the history.</p>
            <p>Every entry points to the action that created it, along with its source, so you can always see why a holding changed.</p>
          </div>
        </div>
      </Section>

      <CtaBand title="Stop chasing record dates." body="Name a split or demerger that caused trouble, and we’ll walk through how it would have been handled." />
    </>
  );
}

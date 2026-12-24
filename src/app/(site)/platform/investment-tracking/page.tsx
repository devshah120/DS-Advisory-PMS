import { pageMetadata } from '@/lib/site/seo';
import { DEMO_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Section } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { DayStrip } from '@/components/site/interactive/DayStrip';
import { EventCalendar } from '@/components/site/previews/EventCalendar';
import { Watchlist } from '@/components/site/previews/Watchlist';

export const metadata = pageMetadata({
  title: 'Investment Tracking: Prices, Events and Holdings',
  path: '/platform/investment-tracking',
  description:
    'Follow Indian and US investments through the day. Orbit 360 prices shares, funds and ETFs, tracks dividends, results and splits, and saves each portfolio’s value every night.',
  keywords: ['Investment Tracking Software', 'Investment Tracker India', 'Mutual Fund and Stock Tracker'],
});

export default function InvestmentTrackingPage() {
  return (
    <>
      <header className="relative overflow-hidden bg-white pb-20 pt-[calc(var(--nav-h)+2rem)] lg:pb-28">
        <div className="shell">
          <Breadcrumbs
            items={[
              { label: 'Features', href: '/platform' },
              { label: 'Investment tracking', href: '/platform/investment-tracking' },
            ]}
          />
          <h1 className="rise mt-10 max-w-[19ch] text-display-xl font-bold text-balance lg:mt-14">Your portfolio keeps longer hours than you do.</h1>
          <p className="rise mt-6 max-w-[38rem] text-lg leading-[1.65] text-copy" style={{ animationDelay: '80ms' }}>
            Mumbai opens, New York closes, a company declares a dividend. Orbit 360 keeps up with all of it. This is one working day.
          </p>
          <div className="rise mt-14 border-t-2 border-deep-900 pt-10 lg:mt-20 lg:pt-14" style={{ animationDelay: '160ms' }}>
            <DayStrip />
          </div>
          <div className="mt-10">
            <ButtonLink href={DEMO_URL} size="lg" arrow>
              Book a Personal Demo
            </ButtonLink>
          </div>
          <p className="mt-8 max-w-3xl text-xs leading-relaxed text-muted">Times are for India, with US hours as they fall in winter. Prices come from public sources and may be delayed. Zerodha needs a sign-in each trading day.</p>
        </div>
      </header>

      <Section tone="mist" aria-labelledby="cal-title">
        <div className="shell">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h2 id="cal-title" className="max-w-[16ch] text-display-lg font-bold text-balance">
              Know what’s coming for what you hold
            </h2>
            <div>
              <p className="lede max-w-measure">Dividends, splits and results for the companies in your portfolios, not the whole market.</p>
              <TextLink href="/platform/corporate-actions" className="mt-3">
                How corporate actions are booked
              </TextLink>
            </div>
          </Reveal>
          <Reveal className="mt-14">
            <EventCalendar />
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="price-title">
        <div className="shell">
          <Reveal>
            <h2 id="price-title" className="max-w-[17ch] text-display-lg font-bold text-balance">
              Each investment, priced from where it trades
            </h2>
          </Reveal>
          <Reveal className="mt-12 lg:mt-16">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-deep-900 text-sm text-muted">
                  <th scope="col" className="w-[42%] pb-4 pr-5 font-medium">What you hold</th>
                  <th scope="col" className="pb-4 font-medium">Price used</th>
                  <th scope="col" className="pb-4 font-medium max-sm:hidden">Kept in</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Indian shares and ETFs', 'NSE or BSE quote, then the day’s close', 'Rupees'],
                  ['Indian mutual funds', 'Net asset value published by AMFI', 'Rupees'],
                  ['US shares and ETFs', 'Quote from the US listing, then the day’s close', 'Dollars'],
                  ['Bonds and unlisted holdings', 'Par value, or a price you set yourself', 'Either'],
                  ['Cash', 'The balance your entries add up to', 'Either'],
                ].map(([a, b, c]) => (
                  <tr key={a} className="border-b border-line-strong">
                    <th scope="row" className="py-6 pr-5 align-top text-lg font-bold leading-snug tracking-[-0.03em] text-deep-900 sm:pr-6 sm:text-xl lg:text-2xl">{a}</th>
                    <td className="py-6 align-top text-copy sm:pr-6">{b}<span className="mt-1 block text-sm text-muted sm:hidden">{c === 'Either' ? 'In rupees or dollars' : `In ${c.toLowerCase()}`}</span></td>
                    <td className="py-6 align-top text-copy max-sm:hidden">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="watch-title">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-20">
          <Reveal>
            <h2 id="watch-title" className="text-display-md font-bold text-balance">
              And the ones you’re still deciding on
            </h2>
            <p className="lede mt-5">Keep a watchlist for each client beside their holdings, and scan the Indian or US market for ideas at the end of the day.</p>
            <TextLink href="/platform/market-intelligence" className="mt-6">
              Market intelligence
            </TextLink>
          </Reveal>
          <Reveal>
            <Watchlist />
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Let the portfolio keep itself up to date." body="See a day of prices, events and entries on sample portfolios in both markets." />
    </>
  );
}

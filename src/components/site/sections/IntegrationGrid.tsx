import { cn } from '@/lib/site/cn';

export type Integration = { name: string; mono: string; role: string; detail: string };
export type IntegrationGroup = { key: string; title: string; summary: string; items: Integration[] };

/**
 * Integrations D-Profit has code for. Typographic monograms, not logos: these
 * are technical integrations with public or account-based APIs, not
 * partnerships or endorsements.
 */
export const INTEGRATIONS: IntegrationGroup[] = [
  {
    key: 'data',
    title: 'Market & reference data',
    summary: 'Prices, NAVs, identifiers, filings and fundamentals.',
    items: [
      { name: 'NSE', mono: 'NSE', role: 'Exchange data', detail: 'End-of-day bhavcopy prices, security masters mapping ISINs, and price history for the market scanner.' },
      { name: 'BSE', mono: 'BSE', role: 'Exchange data', detail: 'Corporate announcements, filings and scrip codes for Indian listings.' },
      { name: 'AMFI', mono: 'AMFI', role: 'Mutual fund NAVs', detail: 'Daily net asset values used to value Indian mutual fund holdings.' },
      { name: 'Yahoo Finance', mono: 'YF', role: 'Market prices', detail: 'Prices and history for Indian and US listings, and a second source for dividends.' },
      { name: 'OpenFIGI', mono: 'FIGI', role: 'Identifier resolution', detail: 'Maps securities to Financial Instrument Global Identifiers for the security master.' },
      { name: 'Financial Modeling Prep', mono: 'FMP', role: 'Fundamentals & events', detail: 'Company fundamentals, and calendars of splits, dividends and symbol changes used in corporate-action detection.' },
      { name: 'Finnhub', mono: 'FH', role: 'Fundamentals', detail: 'Company fundamentals, as an additional source alongside FMP.' },
    ],
  },
  {
    key: 'broker',
    title: 'Broker connection',
    summary: 'Trades from the broker into the client ledger.',
    items: [
      { name: 'Zerodha Kite', mono: 'KITE', role: 'Broker', detail: 'Connect a client’s Zerodha account through Kite Connect to bring trades into the ledger. Kite requires the account holder to sign in each trading day.' },
    ],
  },
  {
    key: 'payments',
    title: 'Payments',
    summary: 'Billing for D-Profit itself.',
    items: [{ name: 'Razorpay', mono: 'RZP', role: 'Subscription billing', detail: 'Processes payments for D-Profit platform seats. It is not used for client investment money.' }],
  },
];

export function IntegrationGrid({ detailed = false }: { detailed?: boolean }) {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {INTEGRATIONS.map((g) => (
        <section
          key={g.key}
          id={detailed ? g.key : undefined}
          aria-labelledby={`int-${g.key}`}
          className={cn(
            'scroll-mt-28 rounded-[16px] border p-6 sm:p-7',
            g.key === 'data' ? 'border-line bg-paper lg:col-span-12' : 'border-line bg-white lg:col-span-6',
          )}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id={`int-${g.key}`} className="text-base font-bold">
              {g.title}
            </h3>
            <p className="text-sm text-muted">{g.summary}</p>
          </div>
          <ul className={cn('mt-5 grid gap-3', g.key === 'data' && 'sm:grid-cols-2 lg:grid-cols-4')}>
            {g.items.map((i) => (
              <li key={i.name} className="group flex gap-4 rounded-xl border border-line bg-white p-4 transition-colors hover:border-line-strong">
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-navy-900 font-display text-[0.625rem] font-extrabold tracking-[0.06em] text-white"
                  aria-hidden="true"
                >
                  {i.mono}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-navy-900">{i.name}</p>
                  <p className="text-xs font-medium text-emerald-deep">{i.role}</p>
                  {detailed && <p className="mt-2 text-sm leading-relaxed text-muted">{i.detail}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs leading-relaxed text-muted lg:col-span-12">
        Names are trademarks of their respective owners. Listing reflects a technical integration with a public or account-based interface, not a partnership or endorsement. Availability of each source depends on the provider.
      </p>
    </div>
  );
}

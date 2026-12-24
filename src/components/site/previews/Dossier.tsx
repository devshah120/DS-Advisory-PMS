import { seriesFor } from '@/lib/site/sample-data';
import { DrawChart } from '@/components/site/charts/DrawChart';

const LINE = seriesFor('1Y', 110).map((d) => d.p);
const FEED = [
  { d: '16 Dec', k: 'Filing, BSE', t: 'Intimation of a board meeting to consider quarterly results' },
  { d: '11 Dec', k: 'News', t: 'Large technology exporters extend hiring plans for the coming year' },
  { d: '09 Dec', k: 'Filing, BSE', t: 'Shareholding pattern for the quarter' },
  { d: '02 Dec', k: 'News', t: 'Rupee steadies after a volatile November' },
];

/** One company on one page: who holds it, what it did, what it said, what is next. */
export function Dossier() {
  return (
    <figure className="ui grid gap-px overflow-hidden rounded-3xl bg-line text-copy shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] lg:grid-cols-[1.5fr_1fr]" aria-label="Sample company page for Infosys">
      <div className="flex flex-col bg-white p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-bold tracking-[-0.035em] text-deep-900 sm:text-3xl">Infosys</p>
            <p className="num mt-1 text-sm text-muted">NSE: INFY, ISIN INE009A01021</p>
          </div>
          <p className="num sm:text-right">
            <span className="block text-2xl font-bold tracking-[-0.035em] text-deep-900 max-sm:-ml-1.5 sm:text-3xl">₹1,668.90</span>
            <span className="text-sm font-semibold text-emerald-deep">+1.8% on the day</span>
          </p>
        </div>
        <DrawChart series={LINE} height={230} className="mt-8 h-48 sm:h-60 lg:h-auto lg:min-h-60 lg:flex-1" label="Sample one-year price line" />
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 text-sm sm:grid-cols-4">
          {[['Sector', 'Technology'], ['Size', 'Large cap'], ['Next event', '14 Jan, results'], ['Listed', 'NSE and BSE']].map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 font-bold text-deep-900">{v}</dd></div>
          ))}
        </dl>
      </div>
      <div className="grid gap-px bg-line">
        <div className="bg-white p-6 sm:p-8">
          <p className="text-sm font-bold text-deep-900">Held by 3 of your portfolios</p>
          <ul className="num mt-3 text-sm">
            {[['Rajiv Mehta', '₹2.14 Cr', '10.0%'], ['Mehta HUF', '₹1.17 Cr', '13.1%'], ['Rohan Kapoor', '₹0.38 Cr', '9.2%']].map(([n, v, w]) => (
              <li key={n} className="grid grid-cols-[1fr_auto_3.5rem] gap-4 border-t border-line py-3"><span className="font-medium text-copy">{n}</span><span className="font-semibold text-deep-900">{v}</span><span className="text-right text-muted">{w}</span></li>
            ))}
          </ul>
        </div>
        <div className="bg-white p-6 sm:p-8">
          <p className="text-sm font-bold text-deep-900">Filings and news</p>
          <ul className="mt-3 text-sm">
            {FEED.map((f) => (
              <li key={f.t} className="grid grid-cols-[3.25rem_1fr] gap-3 border-t border-line py-3"><span className="num text-xs leading-5 text-muted">{f.d}</span><span><span className="block leading-snug text-deep-900">{f.t}</span><span className="mt-0.5 block text-xs text-muted">{f.k}</span></span></li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="bg-paper px-6 py-3 text-xs text-muted sm:px-9 lg:col-span-2">Identifiers are real. Prices, holdings, headlines and dates are sample data.</figcaption>
    </figure>
  );
}

import { sparkline } from '@/lib/site/sample-data';
import { Sparkline } from '@/components/site/charts/Sparkline';
import { Gain } from './AppWindow';

const ROWS = [
  { n: 'Asian Paints', t: 'NSE', p: '₹2,486.40', v: -0.6, s: 13 },
  { n: 'Alphabet', t: 'NASDAQ', p: '$192.15', v: 1.1, s: 14 },
  { n: 'Pidilite Industries', t: 'NSE', p: '₹3,012.75', v: 0.8, s: 21 },
  { n: 'Eli Lilly', t: 'NYSE', p: '$812.60', v: 2.3, s: 34 },
  { n: 'Nippon India Silver ETF', t: 'NSE', p: '₹98.42', v: -1.2, s: 45 },
];

export function Watchlist() {
  return (
    <figure className="ui rounded-3xl border border-line bg-white p-5 shadow-float sm:p-7" aria-label="Sample watchlist">
      <p className="text-sm font-bold text-deep-900">Watching for Anita Mehta</p>
      <ul className="mt-3">
        {ROWS.map((r) => (
          <li key={r.n} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-t border-line py-3.5 sm:grid-cols-[1.3fr_1fr_auto_4rem] sm:gap-6">
            <span>
              <span className="block text-sm font-semibold text-deep-900">{r.n}</span>
              <span className="text-xs text-muted">{r.t}</span>
            </span>
            <Sparkline values={sparkline(r.s, 30, r.v > 0 ? 0.003 : -0.002, 0.012)} positive={r.v > 0} width={120} height={28} className="h-7 w-full max-sm:hidden" />
            <span className="num text-right text-sm font-semibold text-deep-900">{r.p}</span>
            <Gain v={r.v} className="justify-end text-xs" />
          </li>
        ))}
      </ul>
      <figcaption className="mt-2 text-xs text-muted">Sample data. Prices are illustrative.</figcaption>
    </figure>
  );
}

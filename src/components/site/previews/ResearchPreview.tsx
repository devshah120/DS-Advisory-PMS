import { FileText, Star } from 'lucide-react';
import { sparkline } from '@/lib/site/sample-data';
import { Sparkline } from '@/components/site/charts/Sparkline';
import { StaticLine } from '@/components/site/charts/StaticLine';
import { Delta, Frame, Panel, Pill } from './Frame';

const PRICE = sparkline(77, 60, 0.0016, 0.014);
const WATCH = [
  { n: 'Infosys', t: 'INFY.NS', v: 1.84, s: 11 },
  { n: 'Microsoft', t: 'MSFT', v: 0.92, s: 12 },
  { n: 'Asian Paints', t: 'ASIANPAINT.NS', v: -0.64, s: 13 },
  { n: 'Alphabet', t: 'GOOGL', v: 1.12, s: 14 },
];
const FILINGS = [
  { d: '16 Dec', k: 'BSE filing', t: 'Intimation of board meeting' },
  { d: '09 Dec', k: 'BSE filing', t: 'Shareholding pattern' },
  { d: '02 Dec', k: 'News', t: 'Sector coverage · Google News feed' },
];

/** Identifiers and classification are factual; price, fundamentals and dates are illustrative. */
export function ResearchPreview({ className }: { className?: string }) {
  return (
    <Frame title="Infosys Ltd" path="Research" active="research" market="IN" label="Sample research view with security master, fundamentals, filings and a watchlist" className={className}>
      <div className="grid gap-2 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-2">
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  <Pill tone="blue">NSE · INFY</Pill>
                  <Pill>BSE · 500209</Pill>
                  <Pill>Large cap</Pill>
                </div>
                <p className="num mt-2 font-display text-xl font-extrabold text-navy-900">₹1,668.90</p>
                <p className="text-[0.625rem] text-muted"><Delta v={1.84} /> · previous close basis</p>
              </div>
              <span className="grid h-7 w-7 place-items-center rounded-md border border-line text-chart-3" aria-hidden="true">
                <Star className="h-3.5 w-3.5 fill-current" />
              </span>
            </div>
            <StaticLine series={PRICE} height={90} className="mt-2 h-[76px] w-full" ariaLabel="Sample price history" />
          </Panel>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Sector', 'Information technology'],
              ['ISIN', 'INE009A01021'],
              ['P/E (sample)', '24.6×'],
              ['ROE (sample)', '29.8%'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line p-2">
                <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.1em] text-muted">{k}</p>
                <p className="num mt-0.5 truncate text-[0.6875rem] font-semibold text-navy-900">{v}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Panel title="Watchlist">
            <ul className="space-y-2">
              {WATCH.map((w) => (
                <li key={w.t} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[0.6875rem] font-semibold text-copy">{w.n}</p>
                    <p className="truncate text-[0.5625rem] text-muted">{w.t}</p>
                  </div>
                  <Sparkline values={sparkline(w.s, 24, w.v > 0 ? 0.003 : -0.002, 0.012)} positive={w.v > 0} width={48} height={18} className="h-[18px] w-12" />
                  <Delta v={w.v} className="w-14 text-right text-[0.625rem]" />
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Filings & news">
            <ul className="space-y-2">
              {FILINGS.map((f) => (
                <li key={f.t} className="flex gap-2">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[0.6875rem] text-copy">{f.t}</p>
                    <p className="text-[0.5625rem] text-muted">{f.k} · {f.d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </Frame>
  );
}

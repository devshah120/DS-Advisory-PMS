import type { CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';
import { ASSET_CLASSES, CLASS_COLOR, HOUSEHOLD, PORTFOLIOS, TOTAL, cr, share } from '@/lib/site/demo-book';
import { rupees } from '@/lib/site/format';
import { seriesFor } from '@/lib/site/sample-data';
import { DrawChart } from '@/components/site/charts/DrawChart';
import { Gain } from '@/components/site/previews/AppWindow';

const card = 'ui rounded-2xl border border-deep-900/[0.09] bg-white p-5 shadow-float';
const YEARS = seriesFor('3Y', 60).map((d) => d.p);

/** A different piece of the product for each audience, not one screen recoloured. */
export function JourneyVisual({ kind, active }: { kind: string; active: boolean }) {
  // Remounting on open replays the drawing.
  return <div key={String(active)}>{VISUALS[kind]}</div>;
}

/** One sale that crosses two lots, so part of the gain is long term and part short term. */
export const SALE_PRICE = 1602.75;
export const SALE_LOTS = [
  { date: '12 Feb 2024', qty: 100, cost: 1402, term: 'Long term' },
  { date: '20 Mar 2026', qty: 50, cost: 1488.5, term: 'Short term' },
];

const VISUALS: Record<string, React.ReactNode> = {
  investor: (
    <div className={card}>
      <p className="text-xs text-muted">What I own, what it earned</p>
      <p className="num mt-1 text-3xl font-bold tracking-[-0.045em] text-deep-900">₹2.36 Cr</p>
      <DrawChart series={YEARS} height={120} className="mt-4 h-28" label="Sample three-year performance line" />
      <ul className="mt-4 text-[0.8125rem]">
        {[['Demat account', '₹1.31 Cr', 15.2], ['Mutual funds', '₹0.82 Cr', 13.8], ['US shares', '₹0.23 Cr', 9.6]].map(([n, v, g]) => (
          <li key={n as string} className="flex items-center justify-between gap-3 border-t border-line py-2.5">
            <span className="font-medium text-copy">{n}</span>
            <span className="num ml-auto font-semibold text-deep-900">{v}</span>
            <Gain v={g as number} className="w-14 justify-end text-xs" />
          </li>
        ))}
      </ul>
      <Sample />
    </div>
  ),
  family: (
    <div className={card}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">{HOUSEHOLD.name}</p>
          <p className="num mt-1 text-3xl font-bold tracking-[-0.045em] text-deep-900">{cr(TOTAL)}</p>
        </div>
        <p className="num text-right text-xs text-muted">
          <span className="block text-lg font-bold text-deep-900">{HOUSEHOLD.xirr.toFixed(1)}%</span>one household XIRR
        </p>
      </div>
      <div className="mt-6 flex h-40 items-end gap-2.5" aria-hidden="true">
        {PORTFOLIOS.map((p, i) => (
          <div key={p.name} className="flex flex-1 flex-col justify-end">
            <span className="num mb-1.5 text-center text-xs font-semibold text-deep-900">{share(p.value).toFixed(0)}%</span>
            <span className={cn('rise block rounded-lg', ['bg-deep-900', 'bg-deep-700', 'bg-azure', 'bg-aqua'][i])} style={{ height: `${(p.value / PORTFOLIOS[0].value) * 110}px`, animationDelay: `${0.25 + i * 0.08}s` }} />
          </div>
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-2.5 text-center text-[0.6875rem] leading-tight text-copy">
        {PORTFOLIOS.map((p) => <li key={p.name}>{p.name}</li>)}
      </ul>
      <Sample />
    </div>
  ),
  wealth: (
    <div className={card}>
      <p className="text-[0.8125rem] font-semibold text-deep-900">Clients to look at today</p>
      <ul className="mt-3 text-[0.8125rem]">
        {[
          ['Mehta household', 'Review pack awaiting approval', 'bg-azure'],
          ['Rohan Kapoor', 'Split booked, 2 lots adjusted', 'bg-aqua'],
          ['Iyer HUF', 'Demat differs by 40 shares', 'bg-chart-3'],
          ['Desai Holdings LLP', 'Fee schedule ready', 'bg-azure'],
          ['Sunita Iyer', 'Dividend credited', 'bg-aqua'],
        ].map(([n, t, c], i) => (
          <li key={n} className="rise flex items-center gap-3 border-t border-line py-3" style={{ animationDelay: `${0.2 + i * 0.06}s` }}>
            <span className={cn('h-2 w-2 shrink-0 rounded-full', c)} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold text-deep-900">{n}</span>
              <span className="block text-xs text-muted">{t}</span>
            </span>
          </li>
        ))}
      </ul>
      <Sample />
    </div>
  ),
  advisor: (
    <div className={card}>
      <p className="text-[0.8125rem] font-semibold text-deep-900">Before you meet Anita Mehta</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 text-xs">
        {[['Portfolio value', '₹11.74 Cr'], ['XIRR, a year', '11.2%'], ['Since last review', '+₹0.38 Cr'], ['Dividends received', '₹1.92 L']].map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted">{k}</dt>
            <dd className="num mt-0.5 text-lg font-bold tracking-[-0.03em] text-deep-900">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-xs font-semibold text-deep-900">What changed</p>
      <ul className="mt-2 text-[0.8125rem] text-copy">
        <li className="border-t border-line py-2.5">Bought 90 shares of Titan Company</li>
        <li className="border-t border-line py-2.5">HDFC Bank dividend received</li>
        <li className="border-t border-line py-2.5">Fixed income up from 6.1% to 7.9%</li>
      </ul>
      <Sample />
    </div>
  ),
  trustee: (
    <div className={card}>
      <p className="text-[0.8125rem] font-semibold text-deep-900">Infosys, sale of 150 shares</p>
      <p className="num mt-0.5 text-xs text-muted">07 Nov 2026 at ₹1,602.75</p>
      <table className="mt-4 w-full text-left text-xs">
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-2 font-medium">Lot bought</th>
            <th scope="col" className="py-2 text-right font-medium">Shares</th>
            <th scope="col" className="py-2 text-right font-medium">Cost</th>
            <th scope="col" className="py-2 text-right font-medium">Gain</th>
          </tr>
        </thead>
        <tbody className="num text-copy">
          {SALE_LOTS.map((l) => (
            <tr key={l.date} className="border-t border-line align-top">
              <th scope="row" className="py-3 text-left font-semibold text-deep-900">
                {l.date}
                <span className="block font-normal text-muted">{l.term}</span>
              </th>
              <td className="py-3 text-right">{l.qty}</td>
              <td className="py-3 text-right">{rupees(l.qty * l.cost)}</td>
              <td className="py-3 text-right font-semibold text-emerald-deep">{rupees(l.qty * (SALE_PRICE - l.cost))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="num font-semibold text-deep-900">
          <tr className="border-t border-deep-900">
            <th scope="row" className="py-3 text-left">Total</th>
            <td className="py-3 text-right">150</td>
            <td className="py-3 text-right">{rupees(SALE_LOTS.reduce((s, l) => s + l.qty * l.cost, 0))}</td>
            <td className="py-3 text-right">{rupees(SALE_LOTS.reduce((s, l) => s + l.qty * (SALE_PRICE - l.cost), 0))}</td>
          </tr>
        </tfoot>
      </table>
      <Sample />
    </div>
  ),
};

function Sample() {
  return <p className="mt-3 text-[0.6875rem] text-muted">Sample data</p>;
}

export function AllocationStrip({ className }: { className?: string }) {
  return (
    <div className={cn('flex h-3 gap-[2px]', className)} aria-hidden="true">
      {ASSET_CLASSES.map((a) => (
        <span key={a.label} className="grow-x h-full first:rounded-l last:rounded-r" style={{ width: `${share(a.value)}%`, background: CLASS_COLOR[a.label] } as CSSProperties} />
      ))}
    </div>
  );
}

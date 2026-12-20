import { Frame, Delta } from './Frame';

const ROWS = [
  { n: 'HDFC Bank', t: 'HDFCBANK · NSE', q: 7_800, avg: 1_486.2, ltp: 1_792.4, w: 14.2, sec: 'Financial services' },
  { n: 'Infosys', t: 'INFY · NSE', q: 6_000, avg: 1_402.6, ltp: 1_668.9, w: 10.2, sec: 'Information technology' },
  { n: 'Larsen & Toubro', t: 'LT · NSE', q: 2_020, avg: 3_118.0, ltp: 3_904.5, w: 8.0, sec: 'Industrials' },
  { n: 'Titan Company', t: 'TITAN · NSE', q: 1_760, avg: 3_390.4, ltp: 3_512.0, w: 6.3, sec: 'Consumer' },
  { n: 'Parag Parikh Flexi Cap Fund', t: 'Direct · Growth · AMFI', q: 69_806.4, avg: 62.18, ltp: 88.71, w: 6.3, sec: 'Mutual fund' },
];

const fmt = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export function HoldingsPreview({ className }: { className?: string }) {
  return (
    <Frame title="Holdings" path="Mehta Family Trust" active="holdings" market="IN" label="Sample holdings table derived from the transaction ledger" className={className}>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[540px] text-left text-[0.6875rem]">
          <thead>
            <tr className="border-b border-line text-[0.625rem] uppercase tracking-[0.08em] text-muted">
              <th className="py-2 font-medium">Security</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Avg cost</th>
              <th className="py-2 text-right font-medium">Price</th>
              <th className="py-2 text-right font-medium">Gain</th>
              <th className="py-2 text-right font-medium">Weight</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.n} className="border-b border-line/70 last:border-0">
                <td className="py-2.5 pr-2">
                  <p className="font-semibold text-copy">{r.n}</p>
                  <p className="text-[0.625rem] text-muted">{r.t}</p>
                </td>
                <td className="num py-2.5 text-right text-copy/85">{r.q.toLocaleString('en-IN')}</td>
                <td className="num py-2.5 text-right text-copy/85">{fmt(r.avg)}</td>
                <td className="num py-2.5 text-right font-semibold text-navy-900">{fmt(r.ltp)}</td>
                <td className="py-2.5 text-right text-[0.6875rem]">
                  <Delta v={(r.ltp / r.avg - 1) * 100} />
                </td>
                <td className="num py-2.5 text-right text-copy/85">{r.w.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 border-t border-line pt-2 text-[0.625rem] text-muted">Quantities and cost are replayed from the ledger · Weights are of the client’s total value</p>
    </Frame>
  );
}

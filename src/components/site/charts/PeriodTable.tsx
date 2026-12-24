import { cn } from '@/lib/site/cn';
import { pct } from '@/lib/site/format';
import { RANGES, seriesFor, windowStats } from '@/lib/site/sample-data';

const LABEL = { '1M': '1 month', '3M': '3 months', '6M': '6 months', '1Y': '1 year', '3Y': '3 years', ALL: 'Since start' };
const ROWS = RANGES.map((r) => ({ label: LABEL[r], ...windowStats(seriesFor(r)) }));
const MAX = Math.max(...ROWS.flatMap((r) => [Math.abs(r.port), Math.abs(r.bench)]));

/** Portfolio and benchmark as paired columns, with the difference called out. */
export function PeriodTable() {
  return (
    <figure className="ui" aria-label="Sample returns by period against the benchmark">
      <table className="num w-full text-sm">
        <caption className="sr-only">Sample portfolio and benchmark returns by period</caption>
        <thead className="text-xs text-muted-dark">
          <tr className="text-right">
            <th scope="col" className="pb-4 text-left font-medium">Period</th>
            <th scope="col" className="pb-4 font-medium max-md:hidden"><span className="sr-only">Chart</span></th>
            <th scope="col" className="pb-4 font-medium">Portfolio</th>
            <th scope="col" className="pb-4 font-medium">Benchmark</th>
            <th scope="col" className="pb-4 font-medium">Difference</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className="border-t border-white/15 text-right">
              <th scope="row" className="py-5 text-left font-semibold sm:text-lg">
                {r.label}
                <span className="block text-xs font-normal text-muted-dark">{r.annualise ? 'a year' : 'in the period'}</span>
              </th>
              <td className="w-2/5 px-8 max-md:hidden" aria-hidden="true">
                {[[r.port, 'bg-ice'], [r.bench, 'bg-white/30']].map(([v, c]) => (
                  <span key={c as string} className="relative my-1 block h-2">
                    <span className={cn('absolute inset-y-0 rounded-full', c as string)} style={{ width: `${(Math.abs(v as number) / MAX) * 88}%`, ...((v as number) < 0 ? { right: '88%' } : { left: '12%' }) }} />
                  </span>
                ))}
              </td>
              <td className="py-5 font-bold sm:text-lg">{pct(r.port, 1)}</td>
              <td className="py-5 text-muted-dark sm:text-lg">{pct(r.bench, 1)}</td>
              <td className={cn('py-5 font-bold sm:text-lg', r.excess >= 0 ? 'text-emerald-bright' : 'text-[#F0A285]')}>{pct(r.excess, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-5 border-t border-white/15 pt-5 text-xs text-muted-dark">Sample portfolio. The upper bar is the portfolio, the lower one its benchmark.</figcaption>
    </figure>
  );
}

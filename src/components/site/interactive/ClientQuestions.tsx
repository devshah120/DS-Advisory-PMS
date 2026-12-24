'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';

const bar = 'h-9 rounded-lg transition-[width] duration-500 ease-smooth';
function Bars({ rows, unit = '%' }: { rows: [string, number, string][]; unit?: string }) {
  const max = Math.max(...rows.map((r) => Math.abs(r[1])));
  return (
    <ul className="space-y-4">
      {rows.map(([k, v, c]) => (
        <li key={k}>
          <div className="flex justify-between gap-4 text-[0.9375rem]"><span className="text-copy">{k}</span><span className="font-bold text-deep-900">{v < 0 ? '−' : ''}{Math.abs(v).toFixed(1)}{unit}</span></div>
          <div className="mt-1.5 rounded-lg bg-sand"><div className={cn(bar, c)} style={{ width: `${(Math.abs(v) / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

const QA: { q: string; a: string; show: React.ReactNode; where: string }[] = [
  {
    q: 'How much have I actually made?',
    a: 'You put in ₹3.12 crore over four years and it’s worth ₹4.12 crore today. That works out at 13.7% a year.',
    where: 'From the client’s Performance page',
    show: (
      <dl className="space-y-5">
        {[['Put in', '₹3.12 Cr', '75.7%', 'bg-chart-ctx'], ['Worth now', '₹4.12 Cr', '100%', 'bg-azure']].map(([k, v, w, c]) => (
          <div key={k} className="grid grid-cols-[1fr_auto] items-baseline">
            <dt className="text-copy">{k}</dt>
            <dd className="text-2xl font-bold tracking-[-0.04em] text-deep-900">{v}</dd>
            <dd className="col-span-2 mt-2" aria-hidden="true"><span className={cn(bar, 'block h-12', c)} style={{ width: w }} /></dd>
          </div>
        ))}
      </dl>
    ),
  },
  {
    q: 'Why am I behind the index this quarter?',
    a: 'Nearly all of it is two holdings. Titan and KEI Industries cost you 1.3 points between them, and everything else roughly kept pace.',
    where: 'From return contribution',
    show: <Bars unit=" pts" rows={[['HDFC Bank', 0.9, 'bg-azure'], ['Infosys', 0.4, 'bg-azure'], ['Titan', -0.8, 'bg-chart-3'], ['KEI Industries', -0.5, 'bg-chart-3']]} />,
  },
  {
    q: 'What was that ₹8,400 last week?',
    a: 'A dividend from Infosys. You held 400 shares the evening before the cut-off date, at ₹21 a share.',
    where: 'From the client’s Transactions page',
    show: (
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3 font-bold tracking-[-0.05em] text-deep-900">
        {[['400', 'shares'], ['×', ''], ['₹21', 'a share'], ['=', ''], ['₹8,400', 'received']].map(([v, k], i) => (
          <span key={i} className={k ? '' : 'pb-6 text-3xl text-muted-soft'}><span className={k ? 'block text-4xl sm:text-5xl' : ''}>{v}</span>{k && <span className="mt-1 block text-sm font-normal tracking-normal text-muted">{k}</span>}</span>
        ))}
      </div>
    ),
  },
  {
    q: 'Do I have too much in banks?',
    a: 'Financials are 31% of your shares, and HDFC Bank alone is 14%. Those are the two numbers I’d look at first.',
    where: 'From the Risk and Exposure report',
    show: <Bars rows={[['Financials', 31, 'bg-azure'], ['Technology', 24, 'bg-chart-ctx'], ['Industrials', 19, 'bg-chart-ctx'], ['Consumer', 16, 'bg-chart-ctx'], ['Healthcare', 10, 'bg-chart-ctx']]} />,
  },
];

/** The questions clients ask across a table, with an answer you could say aloud. */
export function ClientQuestions() {
  const [i, setI] = useState(0);
  const x = QA[i];
  return (
    <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
      <div role="group" aria-label="Client questions" className="flex flex-col items-start gap-3">
        {QA.map((x2, k) => (
          <button
            key={x2.q}
            type="button"
            aria-pressed={i === k}
            onClick={() => setI(k)}
            className={cn('cursor-pointer rounded-[1.75rem] rounded-bl-md px-6 py-4 text-left text-[clamp(1.125rem,2.1vw,1.625rem)] font-bold leading-snug tracking-[-0.035em] transition-colors duration-200 sm:px-8 sm:py-5', i === k ? 'bg-deep-900 text-white' : 'bg-white text-deep-900 hover:bg-azure-soft', ['', 'sm:ml-10', 'sm:ml-4', 'sm:ml-16'][k])}
          >
            {x2.q}
          </button>
        ))}
      </div>
      <figure className="flex min-h-[30rem] flex-col rounded-3xl bg-white p-7 shadow-float sm:p-10" aria-live="polite">
        <p className="text-xl font-bold leading-[1.4] tracking-[-0.025em] text-deep-900 sm:text-2xl">{x.a}</p>
        <div className="ui num mt-9">{x.show}</div>
        <figcaption className="mt-auto flex items-center gap-2 pt-9 text-sm text-muted"><ArrowUpRight className="h-4 w-4" aria-hidden="true" />{x.where}. Sample client.</figcaption>
      </figure>
    </div>
  );
}

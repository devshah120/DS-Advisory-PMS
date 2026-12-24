import { cn } from '@/lib/site/cn';

type Ev = { n: string; t: string; tone: string };
const DIV = 'bg-aqua-soft text-emerald-deep';
const RES = 'bg-azure-soft text-azure-deep';
const ACT = 'bg-[#FBF0DD] text-[#7A4F12]';
/** Two sample weeks from Monday 4 January 2027. Events are invented; the companies are the sample household's. */
const EVENTS: Record<number, Ev[]> = {
  5: [{ n: 'Infosys', t: 'Dividend credited', tone: DIV }],
  7: [{ n: 'KEI Industries', t: 'Split, ex-date', tone: ACT }],
  8: [{ n: 'Costco', t: 'Sales update', tone: RES }],
  12: [{ n: 'HDFC Bank', t: 'Quarterly results', tone: RES }, { n: 'Visa', t: 'Dividend, ex-date', tone: DIV }],
  14: [{ n: 'Infosys', t: 'Quarterly results', tone: RES }],
  15: [{ n: 'Titan Company', t: 'Bonus, record date', tone: ACT }],
};
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export function EventCalendar() {
  return (
    <figure className="ui" aria-label="Sample two-week calendar of events for held companies">
      <ol className="grid gap-px overflow-hidden rounded-2xl border border-line-strong bg-line-strong sm:grid-cols-5">
        {[4, 5, 6, 7, 8, 11, 12, 13, 14, 15].map((d, i) => {
          const ev = EVENTS[d];
          return (
            <li key={d} className={cn('flex gap-4 bg-white p-4 sm:min-h-[10.5rem] sm:flex-col', !ev && 'max-sm:hidden')}>
              <p className="num w-14 shrink-0 whitespace-nowrap text-sm text-muted">
                <span className="font-bold text-deep-900">{d}</span> {DAYS[i % 5]}
              </p>
              {ev && (
                <ul className="flex-1 space-y-2 sm:mt-auto sm:flex-none">
                  {ev.map((e) => (
                    <li key={e.n} className={cn('rounded-lg px-3 py-2.5 text-xs leading-snug', e.tone)}>
                      <span className="block text-[0.8125rem] font-bold">{e.n}</span>
                      {e.t}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-4 text-xs text-muted">Sample calendar, January 2027. The events shown are illustrative.</figcaption>
    </figure>
  );
}

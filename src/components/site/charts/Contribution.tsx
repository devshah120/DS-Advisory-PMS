import { cn } from '@/lib/site/cn';

const ROWS = [
  { n: 'Microsoft', v: 2.41, own: 38.4 },
  { n: 'HDFC Bank', v: 2.14, own: 20.6 },
  { n: 'Infosys', v: 1.62, own: 19.0 },
  { n: 'Larsen & Toubro', v: 1.38, own: 25.2 },
  { n: 'Gold BeES', v: 1.12, own: 48.3 },
  { n: 'Bajaj Finance', v: 0.97, own: 44.0 },
  { n: 'KEI Industries', v: -0.18, own: -4.1 },
  { n: 'Cera Sanitaryware', v: -0.31, own: -8.3 },
];
const NEG = 0.35;
const SPAN = 2.5 + NEG;
const zero = (NEG / SPAN) * 100;

/** Contribution as bars from a shared zero, with the holding's own gain for contrast. */
export function Contribution() {
  return (
    <figure className="ui" aria-label="Sample contribution to return by holding">
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-5 border-b border-deep-900 pb-3 text-xs text-muted sm:grid-cols-[10rem_1fr_4.5rem_4.5rem]">
        <span>Holding</span>
        <span className="max-sm:hidden">Points added to the year’s return</span>
        <span className="text-right">Added</span>
        <span className="text-right">Own gain</span>
      </div>
      <ul>
        {ROWS.map((r, i) => (
          <li key={r.n} className="num grid grid-cols-[1fr_auto_auto] items-center gap-x-5 gap-y-2 border-b border-line py-4 text-sm sm:grid-cols-[10rem_1fr_4.5rem_4.5rem]">
            <span className="font-semibold text-deep-900">{r.n}</span>
            <span className="relative h-5 max-sm:order-last max-sm:col-span-3" aria-hidden="true">
              <span className="absolute inset-y-[-0.35rem] w-px bg-line-strong" style={{ left: `${zero}%` }} />
              <span
                className={cn('grow-x absolute inset-y-0 rounded-[4px]', r.v < 0 ? 'origin-right bg-loss' : 'bg-azure')}
                style={{ animationDelay: `${i * 60}ms`, width: `${(Math.abs(r.v) / SPAN) * 100}%`, ...(r.v < 0 ? { right: `${100 - zero}%` } : { left: `${zero}%` }) }}
              />
            </span>
            <span className={cn('w-[4.5rem] text-right font-bold', r.v < 0 ? 'text-loss' : 'text-deep-900')}>{r.v < 0 ? '−' : '+'}{Math.abs(r.v).toFixed(2)}</span>
            <span className="w-[4.5rem] text-right text-muted">{r.own < 0 ? '−' : ''}{Math.abs(r.own).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-4 text-xs leading-relaxed text-muted">Sample figures. Gold BeES gained the most on cost, yet Microsoft added twice as much to the year, because more money was in it.</figcaption>
    </figure>
  );
}

import { cn } from '@/lib/site/cn';
import { Reveal } from '@/components/site/ui/Motion';

const hit = 'rounded-md bg-azure px-1.5 py-0.5 font-bold text-white';
const STEPS: { from: string; note: string; body: React.ReactNode }[] = [
  {
    from: 'On the report',
    note: 'A line in the holdings statement.',
    body: (
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <span className="font-bold text-deep-900">HDFC Bank</span>
        <span className={hit}>₹4.62 Cr</span>
      </div>
    ),
  },
  {
    from: 'The holding',
    note: 'Shares times the closing price.',
    body: (
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <span className={hit}>46,600</span>
        <span className="text-copy">× ₹991.40</span>
      </div>
    ),
  },
  {
    from: 'The entries',
    note: 'What added up to that many shares.',
    body: (
      <ul className="space-y-2 text-[0.8125rem]">
        <li className="flex justify-between gap-3"><span className="text-copy">26 Aug 2025, bonus</span><span className="font-semibold text-deep-900">+23,300</span></li>
        <li className="flex justify-between gap-3"><span className="text-copy">10 Oct 2024, bought</span><span className={hit}>+23,300</span></li>
      </ul>
    ),
  },
  {
    from: 'The file',
    note: 'The broker’s own export, as imported.',
    body: (
      <div className="text-[0.8125rem]">
        <p className="font-bold text-deep-900">trades_oct_2024.xlsx</p>
        <p className="mt-1 text-copy">Imported 11 Oct 2024</p>
      </div>
    ),
  },
];

/** One figure walked back to its source, each step set lower than the last. */
export function TraceNumber() {
  return (
    <figure aria-label="How one figure on a report is traced to its source file">
      <ol className="grid gap-4 lg:grid-cols-4 lg:gap-0">
        {STEPS.map((s, i) => (
          <li key={s.from} className={cn('relative', ['', 'lg:mt-16', 'lg:mt-32', 'lg:mt-48'][i], i > 0 && 'lg:-ml-6')} style={{ zIndex: i }}>
            {i > 0 && <svg viewBox="0 0 40 64" className="absolute -top-16 left-10 hidden h-16 w-10 text-azure lg:block" fill="none" aria-hidden="true"><path d="M20 0V54M13 47l7 8 7-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            <Reveal className={cn('ui num flex flex-col lg:min-h-[12.5rem] rounded-2xl border border-line-strong bg-white p-5 shadow-card sm:p-6', i < STEPS.length - 1 && 'lg:pr-12')}>
              <p className="text-lg font-bold tracking-[-0.025em] text-deep-900">{s.from}</p>
              <p className="mt-0.5 text-[0.8125rem] text-muted">{s.note}</p>
              <div className="mt-4 border-t border-line pt-4 lg:mt-auto">{s.body}</div>
            </Reveal>
          </li>
        ))}
      </ol>
      <figcaption className="mt-8 text-xs text-muted lg:-mt-8 lg:max-w-[16rem]">Sample figures. The bonus issue is real; the holding is not.</figcaption>
    </figure>
  );
}

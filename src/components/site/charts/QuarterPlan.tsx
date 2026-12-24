import { cn } from '@/lib/site/cn';

type Mark = { from: number; to: number };
const COLS = 15; // thirteen weeks and the two after
const ROWS: { what: string; when: string; marks: Mark[]; tone: string; you: boolean }[] = [
  { what: 'Prices, values and benchmarks', when: 'Every trading day', marks: [{ from: 1, to: 15 }], tone: 'bg-chart-ctx', you: false },
  { what: 'Dividends and splits', when: 'As they fall due', marks: [2, 4, 5, 8, 11, 12].map((w) => ({ from: w, to: w })), tone: 'bg-chart-ctx', you: false },
  { what: 'Bonuses, demergers and rights', when: 'When you approve them', marks: [3, 9].map((w) => ({ from: w, to: w })), tone: 'bg-azure', you: true },
  { what: 'Holdings checked against the demat file', when: 'Once a month, say', marks: [4, 8, 13].map((w) => ({ from: w, to: w })), tone: 'bg-azure', you: true },
  { what: 'Review packs drafted, edited, approved', when: 'After quarter end', marks: [{ from: 14, to: 15 }], tone: 'bg-azure', you: true },
  { what: 'Fee invoices', when: 'After quarter end', marks: [{ from: 14, to: 14 }], tone: 'bg-azure', you: true },
];

/** A quarter as a plan: grey runs without you, blue needs someone at the desk. */
export function QuarterPlan() {
  return (
    <figure aria-label="The work in one quarter">
      <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-copy">
        <span className="flex items-center gap-2.5"><span className="h-3 w-6 rounded-full bg-chart-ctx" aria-hidden="true" />Runs without you</span>
        <span className="flex items-center gap-2.5"><span className="h-3 w-6 rounded-full bg-azure" aria-hidden="true" />Needs someone</span>
      </div>
      <div className="relative mt-8">
        <ul className="border-b border-line-strong">
          {ROWS.map((r) => (
            <li key={r.what} className="grid gap-3 border-t border-line-strong py-5 lg:grid-cols-[21rem_1fr] lg:items-center lg:gap-10">
              <p>
                <span className="block font-bold tracking-[-0.02em] text-deep-900">{r.what}</span>
                <span className="text-sm text-muted">{r.when}<span className="sr-only">{r.you ? ', needs someone' : ', runs without you'}</span></span>
              </p>
              <div className="relative grid h-9 gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} aria-hidden="true">
                {r.marks.map((m) => (
                  <span key={m.from} className={cn('h-9 rounded-lg', r.tone)} style={{ gridColumn: `${m.from} / ${m.to + 1}`, gridRow: 1 }} />
                ))}
                <span className="absolute -bottom-5 -top-5 w-px bg-deep-900 max-lg:-bottom-0 max-lg:-top-0" style={{ left: `${(13 / COLS) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="num mt-3 text-sm text-muted lg:ml-[23.5rem]" aria-hidden="true">
          <div className="relative h-5">
            <span className="absolute left-0">Week 1</span>
            <span className="absolute -translate-x-full whitespace-nowrap pr-2 font-bold text-deep-900" style={{ left: `${(13 / COLS) * 100}%` }}>Quarter ends</span>
          </div>
        </div>
      </div>
      <figcaption className="mt-6 text-xs text-muted">An example quarter. How often you reconcile is up to you.</figcaption>
    </figure>
  );
}

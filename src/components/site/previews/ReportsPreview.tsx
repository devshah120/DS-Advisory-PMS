import { FileSpreadsheet, FileText } from 'lucide-react';
import { Frame, Pill } from './Frame';

const REPORTS = [
  { n: 'Quarterly client review pack', d: 'Performance, allocation, holdings, activity, commentary', f: ['PDF'] },
  { n: 'Performance summary', d: 'Period and annualised returns against benchmark', f: ['PDF', 'XLSX'] },
  { n: 'Holdings statement', d: 'Live formulas for reconciliation', f: ['XLSX'] },
  { n: 'Fee report', d: 'Per-client fees; household totals sum member rows', f: ['XLSX'] },
  { n: 'Capital gains · FIFO', d: 'Realised gains with Section 112A detail', f: ['XLSX'] },
  { n: 'Schedule FA', d: 'Foreign assets for Indian tax filing', f: ['View'] },
];

export function ReportsPreview({ className }: { className?: string }) {
  return (
    <Frame title="Reports" path="Mehta Family Trust" active="reports" label="Sample report library with export formats" className={className}>
      <ul className="divide-y divide-line">
        {REPORTS.map((r) => (
          <li key={r.n} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-deep-800" aria-hidden="true">
              {r.f.includes('PDF') ? <FileText className="h-4 w-4" strokeWidth={1.75} /> : <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.75rem] font-semibold text-copy">{r.n}</p>
              <p className="truncate text-[0.625rem] text-muted">{r.d}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              {r.f.map((f) => (
                <Pill key={f} tone={f === 'PDF' ? 'mist' : f === 'XLSX' ? 'green' : 'neutral'}>{f}</Pill>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

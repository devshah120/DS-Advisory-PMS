'use client';

import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { configProblem } from '@/lib/import/parse';
import type { ImportConfig, ImportTable, ParseResult, ProblemRow } from '@/lib/import/types';
import { MAX_ROWS } from '@/lib/universal-import.api';
import { cn } from '@/lib/utils';
import { Notice } from './shared';

/** File lines that are not in the preview, each with its reason and its own cells. */
export function RowList({ rows, table, limit = 50 }: { rows: ProblemRow[]; table: ImportTable; limit?: number }) {
  const [shown, setShown] = useState(limit);
  const cols = Math.min(8, table.headers.length);
  return (
    <div className="overflow-x-auto rounded-[10px] border border-border bg-white">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border bg-surface-2 text-left text-ink-tertiary">
            <th className="px-2.5 py-1.5 font-semibold">Row</th>
            <th className="px-2.5 py-1.5 font-semibold">Why</th>
            {table.headers.slice(0, cols).map((h, i) => <th key={i} className="whitespace-nowrap px-2.5 py-1.5 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.slice(0, shown).map((r, i) => (
            <tr key={i}>
              <td className="px-2.5 py-1.5 tabular-nums text-ink-secondary">{r.line}</td>
              <td className="min-w-[200px] px-2.5 py-1.5 font-medium text-ink">{r.reason}</td>
              {r.cells.slice(0, cols).map((c, j) => <td key={j} className="max-w-[160px] truncate whitespace-nowrap px-2.5 py-1.5 text-ink-secondary" title={c}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > shown && (
        <button type="button" className="w-full border-t border-border py-2 text-xs font-medium text-brand hover:bg-surface-2" onClick={() => setShown(shown + 200)}>
          Show more ({rows.length - shown} left)
        </button>
      )}
    </div>
  );
}

/** What the mapping makes of the file, before anything is compared with the book. */
export function HealthCheck({
  table,
  config,
  parsed,
  blocked,
  loading,
  onProceed,
}: {
  table: ImportTable;
  config: ImportConfig;
  parsed: ParseResult;
  /** What the page still needs, such as a client. */
  blocked: string | null;
  loading: boolean;
  onProceed: () => void;
}) {
  const [open, setOpen] = useState<'problems' | 'warnings' | 'ignored' | null>(null);
  const cells = new Map(table.rows.map((r) => [r.line, r.cells]));
  const warned: ProblemRow[] = parsed.rows.filter((r) => r.warnings.length).map((r) => ({ line: r.line, reason: r.warnings.join('. '), cells: cells.get(r.line) ?? [] }));
  const problem =
    configProblem(config) ??
    (parsed.rows.length === 0 ? 'No rows could be read with this mapping.' : parsed.rows.length > MAX_ROWS ? `A file can hold at most ${MAX_ROWS.toLocaleString('en-IN')} rows. Split the date range and upload it in parts.` : null) ??
    blocked;
  const attention = parsed.problems.length + warned.length;

  const stat = (label: string, value: string | number) => (
    <div className="px-4 py-3">
      <dt className="text-xs text-ink-secondary">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-semibold tabular-nums text-ink">{value}</dd>
    </div>
  );
  const toggle = (which: 'problems' | 'warnings' | 'ignored', label: string) => (
    <button
      type="button"
      aria-expanded={open === which}
      onClick={() => setOpen(open === which ? null : which)}
      className="inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline"
    >
      {label}
      <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open === which && 'rotate-180')} />
    </button>
  );

  return (
    <Card padding="none" className="overflow-hidden">
      <dl className="grid grid-cols-2 border-b border-border sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-border">
        {stat('Parsed', `${parsed.rows.length.toLocaleString('en-IN')} rows`)}
        {stat('Skipped empty/totals', parsed.skipped)}
        {stat('Warnings/Unrecognized', attention)}
        {stat('Mode', config.mode === 'holdings' ? 'Holdings Snapshot' : 'Transaction History')}
        {stat('Currency fallback', config.defaultCurrency)}
      </dl>
      <div className="space-y-3 px-5 py-4">
        {(attention > 0 || parsed.ignored.length > 0) && (
          <div className="flex flex-wrap gap-x-5 gap-y-1.5">
            {parsed.problems.length > 0 && toggle('problems', `${parsed.problems.length} row${parsed.problems.length === 1 ? '' : 's'} could not be read`)}
            {warned.length > 0 && toggle('warnings', `${warned.length} row${warned.length === 1 ? '' : 's'} with a warning`)}
            {parsed.ignored.length > 0 && toggle('ignored', `${parsed.ignored.length} ignored (cash sweeps and values set to Ignore)`)}
          </div>
        )}
        {open === 'problems' && <RowList key="p" rows={parsed.problems} table={table} />}
        {open === 'warnings' && <RowList key="w" rows={warned} table={table} />}
        {open === 'ignored' && <RowList key="i" rows={parsed.ignored} table={table} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {problem ? <Notice tone="warning">{problem}</Notice> : <p className="text-[13px] text-ink-secondary">Nothing is saved until you confirm in the preview.</p>}
          <Button rightIcon={<ArrowRight className="h-4 w-4" />} disabled={!!problem} loading={loading} onClick={onProceed}>
            Proceed to Preview
          </Button>
        </div>
      </div>
    </Card>
  );
}

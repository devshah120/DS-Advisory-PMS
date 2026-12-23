'use client';

import { useMemo, useState } from 'react';
import { Badge, Card, HoldingLabel, Tabs } from '@/components/ui';
import { FIRST_TRADE_DATE, OPENING_DATE, lineProblem, type SnapshotLine, type SnapshotStatus } from '@/lib/import/snapshot';
import type { PreviewClient } from '@/lib/universal-import.api';
import { cn } from '@/lib/utils';
import { checkbox, qty, th, todayLocal } from './shared';

type Filter = SnapshotStatus | 'ALL';
export interface LineEdit {
  include?: boolean;
  price?: string;
  date?: string;
}

const BADGE: Record<SnapshotStatus, { label: string; tone: 'success' | 'warning' | 'info' | 'danger' }> = {
  UNCHANGED: { label: 'Unchanged', tone: 'success' },
  CHANGED: { label: 'Changed', tone: 'warning' },
  NEW: { label: 'New', tone: 'info' },
  MISSING: { label: 'Missing', tone: 'danger' },
};

/** A line with the user's edits on it. */
export function edited(line: SnapshotLine, edit: LineEdit | undefined): SnapshotLine {
  if (!edit) return line;
  const price = edit.price === undefined ? line.price : Number(edit.price) || null;
  return { ...line, price, date: edit.date ?? line.date, include: line.bookable && (edit.include ?? line.include) };
}

const field = 'h-8 rounded-[8px] border bg-white px-2 text-[13px] text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:bg-surface-2 disabled:text-ink-tertiary';

export function HoldingsPreview({
  lines,
  edits,
  onEdit,
  clients,
}: {
  lines: SnapshotLine[];
  edits: Record<string, LineEdit>;
  onEdit: (ids: string[], edit: LineEdit) => void;
  clients: PreviewClient[];
}) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const count = useMemo(() => {
    const c: Record<Filter, number> = { ALL: lines.length, UNCHANGED: 0, CHANGED: 0, NEW: 0, MISSING: 0 };
    for (const l of lines) c[l.status] += 1;
    return c;
  }, [lines]);
  const visible = filter === 'ALL' ? lines : lines.filter((l) => l.status === filter);
  const tickable = visible.filter((l) => l.bookable);
  const allOn = tickable.length > 0 && tickable.every((l) => edited(l, edits[l.id]).include);
  const clientOf = new Map(clients.map((c) => [c.id, c]));
  const today = todayLocal();

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-border px-4 py-3">
        <Tabs
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
          tabs={[
            { value: 'ALL', label: 'All', count: count.ALL },
            { value: 'NEW', label: 'New', count: count.NEW },
            { value: 'CHANGED', label: 'Changed', count: count.CHANGED },
            { value: 'MISSING', label: 'Missing', count: count.MISSING },
            { value: 'UNCHANGED', label: 'Unchanged', count: count.UNCHANGED },
          ]}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px]">
          <thead>
            <tr className="border-b border-border bg-surface-2">
              <th className="w-10 py-2.5 pl-4 text-left">
                {/* Ticks only what this tab shows, so Missing is never selected by accident from another tab. */}
                <input type="checkbox" aria-label="Select all shown" className={checkbox} disabled={tickable.length === 0 || filter === 'ALL'} title={filter === 'ALL' ? 'Choose New, Changed or Missing to select a whole group' : undefined} checked={allOn} onChange={() => onEdit(tickable.map((l) => l.id), { include: !allOn })} />
              </th>
              <th className={th}>Security</th>
              {clients.length > 1 && <th className={th}>Client</th>}
              <th className={th}>Status</th>
              <th className={cn(th, 'text-right')}>Orbit360 Qty</th>
              <th className={cn(th, 'text-right')}>File Qty</th>
              <th className={th}>Will Book</th>
              <th className={th}>Price</th>
              <th className={th}>Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((raw) => {
              const edit = edits[raw.id];
              const l = edited(raw, edit);
              const client = clientOf.get(l.clientId);
              const problem = l.include ? lineProblem(l, !!client?.emptyBook, today) : null;
              return (
                <tr key={l.id} className="text-[13px]">
                  <td className="py-3 pl-4 align-top">
                    <input type="checkbox" aria-label={`Import ${l.company}`} className={checkbox} disabled={!l.bookable} checked={l.include} onChange={(e) => onEdit([l.id], { include: e.target.checked })} />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <HoldingLabel symbol={l.symbol ?? l.isin ?? l.company} name={l.company} maxWidth={260} />
                    {l.reason && <p className="mt-1 max-w-[300px] text-xs text-ink-secondary">{l.reason}</p>}
                  </td>
                  {clients.length > 1 && <td className="max-w-[150px] truncate px-3 py-3 align-top">{client?.name}</td>}
                  <td className="px-3 py-3 align-top"><Badge tone={BADGE[l.status].tone}>{BADGE[l.status].label}</Badge></td>
                  <td className="px-3 py-3 text-right align-top tabular-nums">{qty(l.bookQty)}</td>
                  <td className="px-3 py-3 text-right align-top tabular-nums">{qty(l.fileQty)}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-top">
                    {l.side && l.bookable ? <span className={l.include ? 'font-medium text-ink' : 'text-ink-tertiary'}>{l.side === 'BUY' ? 'Buy' : 'Sell'} {qty(l.quantity)}</span> : <span className="text-ink-tertiary">—</span>}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    {l.bookable && (
                      <>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          aria-label={`Price for ${l.company}`}
                          title={l.priceNote ?? undefined}
                          disabled={!l.include}
                          value={edit?.price ?? (raw.price === null ? '' : Number(raw.price.toFixed(4)))}
                          onChange={(e) => onEdit([l.id], { price: e.target.value })}
                          className={cn(field, 'w-28 text-right', problem && !l.price ? 'border-warning' : 'border-border')}
                        />
                        {l.include && l.priceNote && edit?.price === undefined && <p className="mt-1 max-w-[190px] text-2xs text-ink-tertiary">{l.priceNote}</p>}
                      </>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    {l.bookable && (
                      <>
                        <input
                          type="date"
                          aria-label={`Date for ${l.company}`}
                          min={l.status === 'NEW' && client?.emptyBook ? undefined : FIRST_TRADE_DATE}
                          max={today}
                          disabled={!l.include}
                          value={l.date}
                          onChange={(e) => onEdit([l.id], { date: e.target.value })}
                          className={cn(field, 'w-[138px]', problem && l.price ? 'border-warning' : 'border-border')}
                        />
                        {problem ? <p className="mt-1 text-2xs font-medium text-danger">{problem}</p> : l.include && l.date === OPENING_DATE ? <p className="mt-1 text-2xs text-ink-tertiary">Opening position</p> : null}
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-[13px] text-ink-secondary">No holdings here.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

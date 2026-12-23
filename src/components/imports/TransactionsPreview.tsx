'use client';

import { useMemo, useState } from 'react';
import { Badge, Button, Card, HoldingLabel, Tabs } from '@/components/ui';
import { amountWithCharges } from '@/lib/import/parse';
import { ACTION_LABEL, type NormalizedRow } from '@/lib/import/types';
import type { PreviewClient, PreviewRow, PreviewStatus } from '@/lib/universal-import.api';
import { cn, formatCurrency } from '@/lib/utils';
import { checkbox, day, qty, th } from './shared';

type Filter = 'new' | 'duplicate' | 'check' | 'none' | 'all';

const GROUP: Record<PreviewStatus, Exclude<Filter, 'all'>> = { NEW: 'new', DUPLICATE: 'duplicate', OPENING: 'check', CHECK: 'check', NOT_BOOKED: 'none', NO_CLIENT: 'none' };
const BADGE: Record<PreviewStatus, { label: string; tone: 'success' | 'warning' | 'neutral' | 'info' }> = {
  NEW: { label: 'New', tone: 'success' },
  DUPLICATE: { label: 'Possible duplicate', tone: 'info' },
  OPENING: { label: 'Before opening', tone: 'warning' },
  CHECK: { label: 'Check', tone: 'warning' },
  NOT_BOOKED: { label: 'Not booked', tone: 'neutral' },
  NO_CLIENT: { label: 'No client', tone: 'neutral' },
};
const PAGE = 100;

export function TransactionsPreview({
  rows,
  parsed,
  clients,
  ticked,
  onTick,
  includeCharges,
  onIncludeCharges,
}: {
  rows: PreviewRow[];
  parsed: Map<string, NormalizedRow>;
  clients: PreviewClient[];
  ticked: (r: PreviewRow) => boolean;
  onTick: (keys: string[], on: boolean) => void;
  includeCharges: boolean;
  onIncludeCharges: (on: boolean) => void;
}) {
  const [filter, setFilter] = useState<Filter>(() => (rows.some((r) => r.status === 'NEW') ? 'new' : 'all'));
  const [shown, setShown] = useState(PAGE);
  const count = useMemo(() => {
    const c = { new: 0, duplicate: 0, check: 0, none: 0, all: rows.length };
    for (const r of rows) c[GROUP[r.status]] += 1;
    return c;
  }, [rows]);
  const visible = filter === 'all' ? rows : rows.filter((r) => GROUP[r.status] === filter);
  const tickable = visible.filter((r) => r.bookable);
  const allOn = tickable.length > 0 && tickable.every(ticked);
  const nameOf = new Map(clients.map((c) => [c.id, c.name]));
  const charges = rows.reduce((s, r) => s + (r.bookable ? parsed.get(r.key)?.charges ?? 0 : 0), 0);
  const currency = rows.length ? parsed.get(rows[0].key)?.currency ?? 'INR' : 'INR';

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <Tabs
          value={filter}
          onChange={(v) => {
            setFilter(v as Filter);
            setShown(PAGE);
          }}
          tabs={[
            { value: 'new', label: 'New Transactions', count: count.new },
            { value: 'duplicate', label: 'Possible Duplicates', count: count.duplicate },
            { value: 'check', label: 'Needs a Check', count: count.check },
            { value: 'none', label: 'Not Booked', count: count.none },
            { value: 'all', label: 'All', count: count.all },
          ]}
        />
        {charges > 0 && (
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
            <input type="checkbox" className={checkbox} checked={includeCharges} onChange={(e) => onIncludeCharges(e.target.checked)} />
            Include charges in cost ({formatCurrency(charges, currency)} in this file)
          </label>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px]">
          <thead>
            <tr className="border-b border-border bg-surface-2">
              <th className="w-10 py-2.5 pl-4 text-left">
                <input type="checkbox" aria-label="Select all shown" className={checkbox} disabled={tickable.length === 0} checked={allOn} onChange={() => onTick(tickable.map((r) => r.key), !allOn)} />
              </th>
              <th className={th}>Date</th>
              <th className={th}>Security</th>
              <th className={th}>Action</th>
              <th className={cn(th, 'text-right')}>Quantity</th>
              <th className={cn(th, 'text-right')}>Price</th>
              <th className={cn(th, 'text-right')}>Amount</th>
              {clients.length > 1 && <th className={th}>Client</th>}
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.slice(0, shown).map((r) => {
              const p = parsed.get(r.key)!;
              const amount = amountWithCharges(p, includeCharges);
              const notes = [r.reason, ...p.warnings].filter(Boolean).join(' ');
              return (
                <tr key={r.key} className={cn('text-[13px]', !r.bookable && 'text-ink-tertiary')}>
                  <td className="py-2.5 pl-4 align-top">
                    <input type="checkbox" aria-label={`Import row ${p.line}`} className={cn(checkbox, 'mt-0.5')} disabled={!r.bookable} checked={ticked(r)} onChange={(e) => onTick([r.key], e.target.checked)} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 align-top tabular-nums">
                    {day(p.date)}
                    <p className="text-2xs text-ink-tertiary">Row {p.line}</p>
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <HoldingLabel symbol={r.symbol ?? p.rawSymbol ?? p.isin ?? p.name ?? '—'} name={r.company ?? p.name} maxWidth={250} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 align-top">{ACTION_LABEL[p.action]}</td>
                  <td className="px-3 py-2.5 text-right align-top tabular-nums">{qty(p.quantity)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right align-top tabular-nums">{p.price !== null ? formatCurrency(p.price, p.currency) : '—'}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right align-top font-medium tabular-nums">{amount !== null ? formatCurrency(amount, p.currency) : '—'}</td>
                  {clients.length > 1 && <td className="max-w-[160px] truncate px-3 py-2.5 align-top">{r.clientId ? nameOf.get(r.clientId) : '—'}</td>}
                  <td className="min-w-[220px] max-w-[320px] px-3 py-2.5 align-top">
                    <Badge tone={BADGE[r.status].tone}>{BADGE[r.status].label}</Badge>
                    {notes && <p className="mt-1 text-xs text-ink-secondary">{notes}</p>}
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-[13px] text-ink-secondary">No rows here.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {visible.length > shown && (
        <div className="border-t border-border p-3 text-center">
          <Button size="sm" variant="outline" onClick={() => setShown(shown + 500)}>Show More ({(visible.length - shown).toLocaleString('en-IN')} left)</Button>
        </div>
      )}
    </Card>
  );
}

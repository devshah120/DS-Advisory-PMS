'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, HoldingLabel, Skeleton } from '@/components/ui';
import { importError, universalImportApi, type ImportBatch, type ImportChanges } from '@/lib/universal-import.api';
import { cn, formatCurrency } from '@/lib/utils';
import { Notice, day, qty, th } from './shared';

const PAGE = 100;

const CHANGE = {
  inserted: { label: 'Added', tone: 'success' },
  updated: { label: 'Updated', tone: 'info' },
  closed: { label: 'Closed', tone: 'warning' },
} as const;

const TYPE_LABEL: Record<string, string> = { fees: 'Fee', fee: 'Fee', reinvest: 'Dividend Reinvested' };
const typeLabel = (t: string) => TYPE_LABEL[t] ?? t.charAt(0).toUpperCase() + t.slice(1);

/** Old value, then new. One value when there was none before or it did not change. */
function Moved({ from, to }: { from: string | null; to: string }) {
  if (from === null || from === to) return <>{to}</>;
  return (
    <>
      <span className="text-ink-tertiary">{from}</span>
      <span className="mx-1.5 text-ink-tertiary" aria-label="to">→</span>
      <span className="font-medium">{to}</span>
    </>
  );
}

function Section({ title, count, head, children }: { title: string; count: number; head: ReactNode; children: (limit: number) => ReactNode }) {
  const [limit, setLimit] = useState(PAGE);
  if (count === 0) return null;
  return (
    <section>
      <h4 className="mb-1.5 text-[13px] font-semibold text-ink">
        {title} <span className="font-normal text-ink-tertiary">{count.toLocaleString('en-IN')}</span>
      </h4>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-white">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="border-b border-border">{head}</tr>
          </thead>
          <tbody className="divide-y divide-border">{children(limit)}</tbody>
        </table>
        {count > limit && (
          <div className="border-t border-border p-2 text-center">
            <Button size="sm" variant="ghost" onClick={() => setLimit(limit + 500)}>Show More ({(count - limit).toLocaleString('en-IN')} left)</Button>
          </div>
        )}
      </div>
    </section>
  );
}

/** The exact rows one import added, changed or closed. */
export function BatchChanges({ batch, currency }: { batch: ImportBatch; currency: string }) {
  const [data, setData] = useState<ImportChanges | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    universalImportApi
      .changes(batch.id)
      .then((d) => mounted && setData(d))
      .catch((err) => mounted && setError(importError(err)));
    return () => {
      mounted = false;
    };
  }, [batch.id]);

  if (error) return <Notice tone="warning">Could not load this import&apos;s rows. {error}</Notice>;
  if (!data) return <Skeleton className="h-24 w-full" />;
  if (data.holdings.length === 0 && data.transactions.length === 0) {
    return <p className="text-[13px] text-ink-secondary">This import changed nothing. Every row was skipped or could not be booked.</p>;
  }

  const many = batch.clients.length > 1;
  const nameOf = new Map(batch.clients.map((c) => [c.id, `${c.name}${c.accountNumber ? ` · ${c.accountNumber}` : ''}`]));
  const clientCell = (id: string) => many && <td className="max-w-[200px] truncate px-3 py-2 align-top text-ink-secondary">{nameOf.get(id) ?? 'Deleted client'}</td>;
  const money = (n: number | null) => (n === null ? '—' : formatCurrency(n, currency));

  return (
    <div className="space-y-4">
      {!data.recorded && <Notice>This import was made before change history was kept, so the holdings it changed are not listed.</Notice>}
      <Section
        title="Holdings"
        count={data.holdings.length}
        head={
          <>
            <th className={th}>Security</th>
            {many && <th className={th}>Client</th>}
            <th className={th}>Change</th>
            <th className={cn(th, 'text-right')}>Quantity</th>
            <th className={cn(th, 'text-right')}>Average Cost</th>
          </>
        }
      >
        {(limit) =>
          data.holdings.slice(0, limit).map((h) => (
            <tr key={h.id}>
              <td className="px-3 py-2 align-top"><HoldingLabel symbol={h.ticker} name={h.company} /></td>
              {clientCell(h.clientId)}
              <td className="px-3 py-2 align-top"><Badge tone={CHANGE[h.changeType].tone}>{CHANGE[h.changeType].label}</Badge></td>
              <td className="whitespace-nowrap px-3 py-2 text-right align-top tabular-nums text-ink"><Moved from={h.before && qty(h.before.quantity)} to={qty(h.after.quantity)} /></td>
              <td className="whitespace-nowrap px-3 py-2 text-right align-top tabular-nums text-ink">
                {h.changeType === 'closed' ? <span className="text-ink-tertiary">{money(h.before?.averageCost ?? null)}</span> : <Moved from={h.before && h.before.quantity > 0 ? money(h.before.averageCost) : null} to={money(h.after.averageCost)} />}
              </td>
            </tr>
          ))
        }
      </Section>
      <Section
        title="Transactions Added"
        count={data.transactions.length}
        head={
          <>
            <th className={th}>Date</th>
            <th className={th}>Security</th>
            {many && <th className={th}>Client</th>}
            <th className={th}>Type</th>
            <th className={cn(th, 'text-right')}>Quantity</th>
            <th className={cn(th, 'text-right')}>Price</th>
            <th className={cn(th, 'text-right')}>Amount</th>
          </>
        }
      >
        {(limit) =>
          data.transactions.slice(0, limit).map((t) => (
            <tr key={t.id}>
              <td className="whitespace-nowrap px-3 py-2 align-top tabular-nums text-ink">{day(t.date)}</td>
              <td className="px-3 py-2 align-top">{t.ticker ? <HoldingLabel symbol={t.ticker} name={t.company} /> : <span className="text-ink-secondary">Account</span>}</td>
              {clientCell(t.clientId)}
              <td className="whitespace-nowrap px-3 py-2 align-top text-ink">{typeLabel(t.type)}</td>
              <td className="px-3 py-2 text-right align-top tabular-nums text-ink">{qty(t.quantity)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-right align-top tabular-nums text-ink">{t.price ? money(t.price) : '—'}</td>
              <td className="whitespace-nowrap px-3 py-2 text-right align-top font-medium tabular-nums text-ink">{money(t.amount)}</td>
            </tr>
          ))
        }
      </Section>
    </div>
  );
}

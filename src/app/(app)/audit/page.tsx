'use client';

import { Fragment, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, ScrollText, ShieldCheck } from 'lucide-react';
import { auditApi, type AuditEntry, type AuditPage } from '@/lib/audit.api';
import { parseApiError } from '@/lib/clients.api';
import { formatDatetime } from '@/lib/utils';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useSession } from '@/components/layout/SessionContext';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton, useToast } from '@/components/ui';

/** The events the trail records, with how each reads in the list. */
const ACTIONS: Array<{ value: string; label: string; tone: 'neutral' | 'brand' | 'warning' | 'danger' | 'info' }> = [
  { value: 'PRICE_OVERRIDE', label: 'Price override', tone: 'warning' },
  { value: 'SECURITY_EDIT', label: 'Security edit', tone: 'info' },
  { value: 'TRANSACTION_UPDATE', label: 'Transaction edit', tone: 'brand' },
  { value: 'TRANSACTION_DELETE', label: 'Transaction delete', tone: 'danger' },
  { value: 'HOLDING_DELETE', label: 'Position removed', tone: 'danger' },
  { value: 'BULK_IMPORT', label: 'Bulk import', tone: 'neutral' },
  { value: 'IMPORT_ROLLBACK', label: 'Import undone', tone: 'warning' },
  { value: 'CLIENT_DELETE', label: 'Client deleted', tone: 'danger' },
];
const actionMeta = (a: string) => ACTIONS.find((x) => x.value === a) ?? { value: a, label: a, tone: 'neutral' as const };

const ROLE_SHORT: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  PORTFOLIO_MANAGER: 'Advisor',
  RESEARCH_ANALYST: 'RM',
  VIEWER: 'Client',
};

const PAGE_SIZE = 50;

/**
 * The audit trail: who changed a price, a trade, a client or imported a file,
 * and what it was before. Read-only by construction; the API has no route
 * that edits or deletes a line.
 */
export default function AuditTrailPage() {
  const { toast } = useToast();
  const { isSuperAdmin, ready } = useSession();
  const allowed = ready && isSuperAdmin;
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);

  usePageHeading({
    title: 'Audit Trail',
    subtitle: 'Price overrides, transaction edits and deletes, bulk imports and client deletions. Append-only.',
  });

  useEffect(() => {
    if (!allowed) return;
    let mounted = true;
    setLoading(true);
    auditApi
      .list({ action, from, to, page, limit: PAGE_SIZE })
      .then((d) => mounted && setData(d))
      .catch((err) => mounted && toast({ tone: 'error', title: parseApiError(err).message }))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, action, from, to, page]);

  if (ready && !allowed) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title="Super Admin access required"
          description="Only a Super Admin can read the audit trail."
        />
      </Card>
    );
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <Card>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-4">
        <Select label="Event" value={action} onChange={(e) => resetPage(setAction)(e.target.value)}>
          <option value="">All events</option>
          {ACTIONS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </Select>
        <Input label="From" type="date" value={from} onChange={(e) => resetPage(setFrom)(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => resetPage(setTo)(e.target.value)} />
        <div className="flex items-end">
          <Button
            variant="secondary"
            disabled={!action && !from && !to}
            onClick={() => {
              setAction('');
              setFrom('');
              setTo('');
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-6 w-6" />}
          title="Nothing recorded yet"
          description={
            action || from || to
              ? 'No events match these filters.'
              : 'Price overrides, transaction edits and deletes, bulk imports and client deletions will appear here.'
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-ink-tertiary">
                  <th className="w-6 py-2" />
                  <th className="py-2 pr-4 font-semibold">When</th>
                  <th className="py-2 pr-4 font-semibold">Who</th>
                  <th className="py-2 pr-4 font-semibold">Event</th>
                  <th className="py-2 pr-4 font-semibold">Client</th>
                  <th className="py-2 font-semibold">What changed</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => {
                  const meta = actionMeta(e.action);
                  const expanded = open === e.id;
                  const hasDetail = !!(e.before || e.after);
                  return (
                    <Fragment key={e.id}>
                      <tr
                        className={`border-b border-border align-top ${hasDetail ? 'cursor-pointer hover:bg-surface-2' : ''}`}
                        onClick={() => hasDetail && setOpen(expanded ? null : e.id)}
                      >
                        <td className="py-2.5 text-ink-tertiary">
                          {hasDetail && (expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-4 tabular-nums text-ink-secondary">{formatDatetime(e.timestamp)}</td>
                        <td className="py-2.5 pr-4">
                          <p className="font-medium text-ink">{e.userName}</p>
                          <p className="text-[12px] text-ink-tertiary">
                            {e.actorRole ? ROLE_SHORT[e.actorRole] ?? e.actorRole : 'Automated'}
                            {e.impersonatorName ? ` · via ${e.impersonatorName}` : ''}
                          </p>
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </td>
                        <td className="py-2.5 pr-4 text-ink-secondary">{e.clientName ?? (e.clientId ? 'Deleted client' : '—')}</td>
                        <td className="py-2.5 text-ink">{e.summary ?? e.entityLabel ?? e.entityId ?? '—'}</td>
                      </tr>
                      {expanded && (
                        <tr className="border-b border-border bg-surface-2">
                          <td />
                          <td colSpan={5} className="py-3 pr-4">
                            <ChangeTable before={e.before} after={e.after} />
                            {e.ipAddress && <p className="mt-2 text-[11.5px] text-ink-tertiary">From {e.ipAddress}</p>}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-[12.5px] text-ink-tertiary">
            <span>
              {data.total.toLocaleString('en-US')} event{data.total === 1 ? '' : 's'} · page {data.page} of {pages}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

/** Fields that tell a reader nothing about the change. */
const NOISE = new Set(['id', 'createdAt', 'updatedAt', 'clientId']);

/**
 * Before and after, field by field. An edit shows only what moved; a delete
 * (no after) shows the record that was removed; an import shows its outcome.
 */
function ChangeTable({ before, after }: { before: AuditEntry['before']; after: AuditEntry['after'] }) {
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter((k) => !NOISE.has(k));
  const show = (v: unknown) =>
    v === null || v === undefined ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  const rows = before && after ? keys.filter((k) => show(before[k]) !== show(after[k])) : keys;
  if (rows.length === 0) return <p className="text-[12.5px] text-ink-tertiary">No field changed.</p>;
  return (
    <table className="w-full text-[12.5px]">
      <thead>
        <tr className="text-[11px] uppercase tracking-wider text-ink-tertiary">
          <th className="w-48 py-1 pr-4 text-left font-semibold">Field</th>
          {before && <th className="py-1 pr-4 text-left font-semibold">Before</th>}
          {after && <th className="py-1 text-left font-semibold">After</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((k) => (
          <tr key={k} className="align-top">
            <td className="py-1 pr-4 text-ink-secondary">{k}</td>
            {before && <td className="max-w-[28rem] break-words py-1 pr-4 font-mono text-[12px] text-ink">{show(before[k])}</td>}
            {after && <td className="max-w-[28rem] break-words py-1 font-mono text-[12px] text-ink">{show(after[k])}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

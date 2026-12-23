'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronRight, FileUp, History, Undo2 } from 'lucide-react';
import { BatchChanges } from '@/components/imports/BatchChanges';
import { UndoImportModal } from '@/components/imports/UndoImportModal';
import { th } from '@/components/imports/shared';
import { useMarket } from '@/components/layout/MarketContext';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { Badge, Button, Card, EmptyState, Select, Skeleton, useToast } from '@/components/ui';
import { clientsApi } from '@/lib/clients.api';
import { importError, universalImportApi, type BatchStatus, type ImportBatch } from '@/lib/universal-import.api';
import { cn, formatDate, formatDatetime } from '@/lib/utils';
import type { Client } from '@/types';

const STATUS: Record<BatchStatus, { label: string; tone: 'success' | 'neutral' | 'warning' }> = {
  completed: { label: 'Completed', tone: 'success' },
  rolled_back: { label: 'Rolled Back', tone: 'neutral' },
  open: { label: 'Incomplete', tone: 'warning' },
};

const account = (c: { broker: string; accountNumber: string }) => [c.broker, c.accountNumber].filter(Boolean).join(' ') || '—';

/** One value, or how many there are with the full list on hover. */
function OneOrMany({ values, many }: { values: string[]; many: string }) {
  const unique = [...new Set(values)];
  return unique.length === 1 ? <>{unique[0]}</> : <span title={unique.join('\n')}>{unique.length} {many}</span>;
}

/** Every file import, what it changed, and a way to take it back. */
export default function UploadHistoryPage() {
  const { market, meta, ready } = useMarket();
  const { toast } = useToast();
  const router = useRouter();
  /** The latest request. A slower earlier answer must not replace it. */
  const run = useRef(0);

  const [clients, setClients] = useState<Client[]>([]);
  const [name, setName] = useState('');
  const [accountId, setAccountId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ total: number; pageSize: number; items: ImportBatch[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [undoing, setUndoing] = useState<ImportBatch | null>(null);

  usePageHeading({
    title: 'Upload History',
    subtitle: 'Every file import, the rows it changed, and undo',
    actions: (
      <Button leftIcon={<FileUp className="h-4 w-4" />} onClick={() => router.push('/imports')}>
        Import File
      </Button>
    ),
  });

  // Clients belong to one book, so a filter cannot outlive a switch of books.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setName('');
    setAccountId('');
    setPage(1);
    setData(null);
    setOpen(null);
    clientsApi
      .list({ limit: 500, market })
      .then((list) => !cancelled && setClients([...list].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => !cancelled && toast({ tone: 'error', title: 'Could not load clients' }));
    return () => {
      cancelled = true;
    };
  }, [market, ready, toast]);

  const names = useMemo(() => [...new Set(clients.map((c) => c.name))], [clients]);
  const accounts = useMemo(() => clients.filter((c) => !name || c.name === name), [clients, name]);
  const clientIds = useMemo(() => (accountId ? [accountId] : name ? accounts.map((c) => c.id) : []), [accountId, name, accounts]);

  const load = useCallback(async () => {
    if (!ready) return;
    const mine = ++run.current;
    setLoading(true);
    try {
      const d = await universalImportApi.history({ market, clientIds, status, page });
      if (mine === run.current) setData(d);
    } catch (err) {
      if (mine === run.current) toast({ tone: 'error', title: 'Could not load upload history', description: importError(err) });
    } finally {
      if (mine === run.current) setLoading(false);
    }
  }, [ready, market, clientIds, status, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const closeUndo = useCallback(() => setUndoing(null), []);
  const filtered = !!(name || accountId || status);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <Card>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-4">
        <Select
          label="Client"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setAccountId('');
            setPage(1);
          }}
        >
          <option value="">All clients</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
        <Select
          label="Broker Account"
          value={accountId}
          onChange={(e) => {
            setAccountId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All accounts</option>
          {accounts.map((c) => <option key={c.id} value={c.id}>{account(c)}{name ? '' : ` · ${c.name}`}</option>)}
        </Select>
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All</option>
          {Object.entries(STATUS).map(([value, s]) => <option key={value} value={value}>{s.label}</option>)}
        </Select>
        <div className="flex items-end">
          <Button
            variant="secondary"
            disabled={!filtered}
            onClick={() => {
              setName('');
              setAccountId('');
              setStatus('');
              setPage(1);
            }}
          >
            Clear Filters
          </Button>
        </div>
      </div>

      {!data ? (
        loading ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : (
          <EmptyState icon={<History className="h-6 w-6" />} title="Upload history did not load" action={<Button variant="outline" onClick={load}>Try Again</Button>} />
        )
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title={filtered ? 'No imports match these filters' : `No file imports in the ${meta.label} book yet`}
          description={filtered ? undefined : 'Files booked through File Import are listed here, with the rows each one changed.'}
        />
      ) : (
        <div className={cn(loading && 'opacity-60')} aria-busy={loading}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border">
                  <th className="w-8" />
                  {['Uploaded At', 'Filename', 'Client', 'Broker Account', 'Mode', 'Summary', 'Status'].map((h) => <th key={h} className={th}>{h}</th>)}
                  <th className={cn(th, 'text-right')}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((b) => {
                  const expanded = open === b.id;
                  const toggle = () => setOpen(expanded ? null : b.id);
                  return (
                    <Fragment key={b.id}>
                      <tr className="cursor-pointer border-b border-border align-top hover:bg-surface-2" onClick={toggle}>
                        <td className="py-3 pl-1">
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-label={`${expanded ? 'Hide' : 'Show'} the rows of ${b.fileName}`}
                            className="rounded p-0.5 text-ink-tertiary hover:text-ink"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggle();
                            }}
                          >
                            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </td>
                        <td className="min-w-[116px] px-3 py-3 tabular-nums text-ink-secondary">{formatDatetime(b.uploadedAt)}</td>
                        <td className="max-w-[200px] px-3 py-3">
                          <p className="truncate font-medium text-ink" title={b.fileName}>{b.fileName}</p>
                          <p className="text-2xs text-ink-tertiary">#{b.shortId}</p>
                        </td>
                        <td className="px-3 py-3 text-ink"><OneOrMany values={b.clients.map((c) => c.name)} many="clients" /></td>
                        <td className="px-3 py-3 text-ink-secondary"><OneOrMany values={b.clients.map(account)} many="accounts" /></td>
                        <td className="whitespace-nowrap px-3 py-3 text-ink-secondary">{b.mode === 'holdings' ? 'Holdings Snapshot' : 'Transaction History'}</td>
                        <td className="px-3 py-3 tabular-nums text-ink">
                          <p className="whitespace-nowrap">{b.added} added · {b.updated} updated</p>
                          <p className="whitespace-nowrap">{b.closed} closed · {b.skipped} skipped</p>
                          {b.failed > 0 && <p className="text-2xs text-danger">{b.failed} not booked</p>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <Badge tone={STATUS[b.status].tone}>{STATUS[b.status].label}</Badge>
                          {b.rolledBackAt && <p className="mt-1 text-2xs text-ink-tertiary">{formatDate(b.rolledBackAt)}</p>}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<Undo2 className="h-3.5 w-3.5" />}
                            disabled={!b.canUndo}
                            onClick={(e) => {
                              e.stopPropagation();
                              setUndoing(b);
                            }}
                          >
                            Undo Import
                          </Button>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="border-b border-border bg-surface-2">
                          <td colSpan={9} className="px-4 py-4"><BatchChanges batch={b} currency={meta.currency} /></td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-[12.5px] text-ink-tertiary">
            <span>{data.total.toLocaleString('en-IN')} import{data.total === 1 ? '' : 's'} · page {page} of {pages}</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page >= pages || loading} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        </div>
      )}

      {undoing && (
        <UndoImportModal
          batch={undoing}
          onClose={closeUndo}
          onDone={() => {
            setUndoing(null);
            load();
          }}
        />
      )}
    </Card>
  );
}

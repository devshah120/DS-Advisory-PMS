'use client';

import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, History, RefreshCw, Undo2, UserCheck } from 'lucide-react';
import { InlineSelect, Notice, day, th } from '@/components/imports/shared';
import { Badge, Button, Card, EmptyState, HoldingLabel, Input, Skeleton, useToast } from '@/components/ui';
import { clientsApi } from '@/lib/clients.api';
import { caHubApi, type HistoryEvent } from '@/lib/ca-hub.api';
import { importError } from '@/lib/universal-import.api';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { ApplyModal } from './ApplyModal';
import { CatchUpModal } from './CatchUpModal';
import { UndoModal } from './UndoModal';
import { Change, SourceBadges, TypeBadge, averageCost, shares, termsInShort, useLoad } from './shared';

const STATUS: Record<string, { label: string; tone: 'success' | 'neutral' | 'warning' }> = {
  PROCESSED: { label: 'Applied', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'neutral' },
  CANCELLED: { label: 'Undone', tone: 'warning' },
};
const LINE: Record<string, string> = { APPLIED: 'Applied', REVERSED: 'Undone' };
const PAGE = 50;

/** Every client one action reached, with their figures before and after. */
function Reached({ event }: { event: HistoryEvent }) {
  const { data, error } = useLoad(() => caHubApi.detail(event.id));
  if (error) return <div className="bg-surface-2 p-4"><Notice tone="warning">{error}</Notice></div>;
  if (!data) return <div className="bg-surface-2 p-4"><Skeleton className="h-16 w-full" /></div>;
  if (data.clients.length === 0) return <p className="bg-surface-2 px-4 py-4 text-[13px] text-ink-secondary">{event.closedReason ? `Reason: ${event.closedReason}` : 'It was not applied to any client.'}</p>;
  return (
    <div className="overflow-x-auto bg-surface-2 px-4 py-3">
      <table className="w-full text-[13px]">
        <thead><tr>{['Client', 'Shares', 'Average Cost', 'Cash', ''].map((h, i) => <th key={i} className={cn(th, i > 0 && i < 4 && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">
          {data.clients.map((c) => (
            <tr key={c.clientId} className="align-top">
              <td className="px-3 py-2 font-medium text-ink">{c.clientName}</td>
              <td className="px-3 py-2 text-right"><Change before={c.quantityBefore} after={c.quantityAfter} show={(n) => shares(n, event.market)} /></td>
              <td className="px-3 py-2 text-right"><Change before={c.averageCostBefore} after={c.averageCostAfter} show={(n) => averageCost(n, c.currency)} /></td>
              <td className="px-3 py-2 text-right tabular-nums">{c.cash ? formatCurrency(c.cash, c.currency) : '—'}</td>
              <td className="px-3 py-2 text-ink-secondary">{c.status === 'APPLIED' && c.rows === 0 && c.note ? c.note : LINE[c.status] ?? c.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HistoryPanel({ events, loading, error, onReload }: { events: HistoryEvent[] | null; loading: boolean; error: string | null; onReload: () => Promise<void> | void }) {
  const { toast } = useToast();
  const [status, setStatus] = useState('PROCESSED');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [applying, setApplying] = useState<HistoryEvent | null>(null);
  const [undoing, setUndoing] = useState<HistoryEvent | null>(null);
  const [reopening, setReopening] = useState<string | null>(null);
  const [clients, setClients] = useState<Array<{ id: string; name: string; detail: string }> | null>(null);
  const [loadingClients, setLoadingClients] = useState(false);

  const rows = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (events ?? []).filter((e) => (!status || e.status === status) && (!words || `${e.symbol} ${e.company ?? ''}`.toLowerCase().includes(words)));
  }, [events, status, search]);

  async function checkClient() {
    setLoadingClients(true);
    try {
      const [india, us] = await Promise.all([clientsApi.list({ limit: 500, market: 'INDIA' }), clientsApi.list({ limit: 500, market: 'US' })]);
      setClients([...india, ...us].map((c) => ({ id: c.id, name: c.name, detail: [c.broker, c.accountNumber].filter(Boolean).join(' ') })).sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      toast({ tone: 'error', title: 'Could not load clients', description: importError(err) });
    } finally {
      setLoadingClients(false);
    }
  }

  async function reopen(e: HistoryEvent) {
    setReopening(e.id);
    try {
      await caHubApi.reopen(e.id);
      toast({ tone: 'success', title: `${e.label} is back in the review queue` });
      await onReload();
    } catch (err) {
      toast({ tone: 'error', title: 'Could not reopen it', description: importError(err) });
    } finally {
      setReopening(null);
    }
  }

  if (error && !events) return <Notice tone="warning" action={<Button size="sm" variant="outline" onClick={() => onReload()}>Try Again</Button>}>{error}</Notice>;
  if (!events) return <Card><Skeleton className="h-48 w-full" /></Card>;

  return (
    <>
      <Card padding="none" className={cn('overflow-hidden', loading && 'opacity-80')}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <Input aria-label="Search history" placeholder="Search a company or symbol" containerClassName="w-64" className="h-9 text-[13px]" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} />
          <div className="w-36"><InlineSelect aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setShown(PAGE); }}>
            <option value="PROCESSED">Applied</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Undone</option>
            <option value="">All</option>
          </InlineSelect></div>
          <Button size="sm" variant="outline" className="sm:ml-auto" loading={loadingClients} leftIcon={<UserCheck className="h-3.5 w-3.5" />} onClick={checkClient}>Check One Client</Button>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<History className="h-6 w-6" />} title="Nothing here" description={events.length === 0 ? 'Actions appear here once they are applied or rejected.' : 'No action matches this search.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="border-b border-border bg-surface-2">
                <tr>
                  <th className="w-8" />
                  {['Ex-Date', 'Security', 'Type', 'Details', 'Sources', 'Clients', 'Status', 'Actions'].map((h) => <th key={h} className={cn(th, h === 'Actions' && 'text-right')}>{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.slice(0, shown).map((e) => {
                  const isOpen = open === e.id;
                  const s = STATUS[e.status] ?? { label: e.status, tone: 'neutral' as const };
                  return (
                    <Fragment key={e.id}>
                      <tr className="align-top">
                        <td className="py-3 pl-3">
                          <button type="button" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} the clients of ${e.label}`} className="rounded p-0.5 text-ink-tertiary hover:text-ink" onClick={() => setOpen(isOpen ? null : e.id)}>
                            {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink">{day(e.exDate)}</td>
                        <td className="px-3 py-3"><HoldingLabel symbol={e.symbol} name={e.company} maxWidth={220} /></td>
                        <td className="px-3 py-3"><TypeBadge type={e.actionType} /></td>
                        <td className="whitespace-nowrap px-3 py-3 font-medium text-ink">{termsInShort(e)}</td>
                        <td className="px-3 py-3"><SourceBadges event={e} /></td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                          <p className="font-medium text-ink">{e.appliedClients || '—'}</p>
                          {e.appliedClients > e.changedClients && <p className="text-xs text-ink-secondary">{e.appliedClients - e.changedClients} already had it</p>}
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={s.tone}>{s.label}</Badge>
                          {e.processedAt && <p className="mt-1 whitespace-nowrap text-xs text-ink-secondary">{formatDate(e.processedAt)}</p>}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            {e.status === 'PROCESSED' ? (
                              <>
                                <Button size="sm" variant="outline" title="Re-check, and apply to clients uploaded since" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => setApplying(e)}>Re-Check Clients</Button>
                                <Button size="sm" variant="ghost" leftIcon={<Undo2 className="h-3.5 w-3.5" />} disabled={e.appliedClients === 0} onClick={() => setUndoing(e)}>Undo</Button>
                              </>
                            ) : (
                              <Button size="sm" variant="outline" loading={reopening === e.id} disabled={!!reopening} onClick={() => reopen(e)}>Reopen</Button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isOpen && <tr><td colSpan={9} className="p-0"><Reached event={e} /></td></tr>}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > shown && (
          <div className="border-t border-border px-4 py-3 text-center">
            <Button size="sm" variant="outline" onClick={() => setShown(shown + PAGE)}>Show More ({rows.length - shown})</Button>
          </div>
        )}
      </Card>

      {applying && (
        <ApplyModal
          event={applying}
          appliesFrom={applying.effectiveDate}
          onClose={() => setApplying(null)}
          onDone={() => {
            setApplying(null);
            onReload();
          }}
        />
      )}
      {undoing && (
        <UndoModal
          event={undoing}
          onClose={() => setUndoing(null)}
          onDone={() => {
            setUndoing(null);
            setOpen(null);
            onReload();
          }}
        />
      )}
      {clients && <CatchUpModal clients={clients} onClose={() => setClients(null)} onApplied={onReload} />}
    </>
  );
}

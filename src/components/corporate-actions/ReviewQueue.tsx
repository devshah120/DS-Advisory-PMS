'use client';

import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ListChecks } from 'lucide-react';
import { Notice, day, th } from '@/components/imports/shared';
import { Badge, Button, Card, EmptyState, HoldingLabel, Modal, Skeleton, Textarea, useToast } from '@/components/ui';
import { caHubApi, type Edits, type HubHealth, type QueueEvent } from '@/lib/ca-hub.api';
import { appliesFrom, editsFrom, isCash, isRatio, termErrors, termsOf, type TermsForm } from '@/lib/ca-terms';
import { importError } from '@/lib/universal-import.api';
import { cn } from '@/lib/utils';
import { ApplyModal } from './ApplyModal';
import { ConfidenceBadge, SourceBadges, TermsFields, TypeBadge, fieldName, figure, shares, sourceName, syncToast, termsInShort } from './shared';

const MARKET_NAME = { INDIA: 'India', US: 'US' };

/** What the sources say, side by side, and the fields to correct it. */
function Review({
  event,
  form,
  errors,
  busy,
  canCrossCheck,
  onForm,
  onSave,
  onSync,
  onCrossCheck,
}: {
  event: QueueEvent;
  form: TermsForm;
  errors: ReturnType<typeof termErrors>;
  busy: string | null;
  canCrossCheck: boolean;
  onForm: (f: TermsForm) => void;
  onSave: () => void;
  onSync: () => void;
  onCrossCheck: () => void;
}) {
  const changed = !!editsFrom(event.actionType, form, termsOf(event));
  return (
    <div className="space-y-4 bg-surface-2 px-4 py-4">
      {event.conflicts.length > 0 && (
        <div className={cn('rounded-[10px] border bg-white px-3.5 py-3 text-[13px]', event.hasConflict ? 'border-danger' : 'border-border')}>
          <p className={cn('font-semibold', event.hasConflict ? 'text-danger' : 'text-ink')}>
            {event.hasConflict ? 'The sources disagree. Check the company notice, correct the figures below, then approve.' : 'The sources disagreed and the figures were settled by hand.'}
          </p>
          <ul className="mt-1.5 space-y-0.5 text-ink">
            {event.conflicts.map((c) => (
              <li key={c.field}>
                <span className="text-ink-secondary">{fieldName(c.field)}:</span>{' '}
                {c.values.map((v) => `${sourceName(v.source)} says ${figure(v.value)}`).join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}
      {event.reviewReason && !event.hasConflict ? (
        <Notice tone="warning">{event.reviewReason}</Notice>
      ) : (
        event.problems.length > 0 && <Notice tone="warning">{[...new Set(event.problems)].map((p) => <p key={p}>{p}</p>)}</Notice>
      )}
      {event.purpose && <p className="text-[13px] text-ink-secondary">Exchange wording: <span className="text-ink">{event.purpose}</span></p>}
      {event.notes && <p className="text-[13px] text-ink-secondary">{event.notes}</p>}

      <TermsFields type={event.actionType} form={form} errors={errors} disabled={!!busy} onChange={onForm} />

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={!changed || !!busy} loading={busy === 'save'} onClick={onSave}>Save Changes</Button>
        {canCrossCheck && <Button size="sm" variant="outline" disabled={!!busy} loading={busy === 'check'} onClick={onCrossCheck}>Cross-Check with Alpha Vantage</Button>}
        <Button size="sm" variant="outline" disabled={!!busy || event.affectedClients === 0} loading={busy === 'sync'} onClick={onSync}>Sync This Ticker</Button>
      </div>
    </div>
  );
}

export function ReviewQueue({ events, loading, error, health, onReload }: { events: QueueEvent[] | null; loading: boolean; error: string | null; health: HubHealth | null; onReload: () => Promise<void> | void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState<string | null>(null);
  /** Unsaved corrections, by event. */
  const [forms, setForms] = useState<Record<string, TermsForm>>({});
  /** Events whose missing figures are pointed out, after a press that needed them. */
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<{ id: string; what: string } | null>(null);
  const [applying, setApplying] = useState<{ event: QueueEvent; edits?: Edits; from: string } | null>(null);
  const [rejecting, setRejecting] = useState<QueueEvent | null>(null);
  const [reason, setReason] = useState('');

  const saved = useMemo(() => new Map((events ?? []).map((e) => [e.id, termsOf(e)])), [events]);
  const formOf = (e: QueueEvent) => forms[e.id] ?? saved.get(e.id)!;
  const forget = (id: string) => setForms(({ [id]: _, ...rest }) => rest);

  /** The corrections to send, or null when something is still missing and the row was opened to show it. */
  function ready(e: QueueEvent): { edits?: Edits } | null {
    const form = formOf(e);
    if (Object.keys(termErrors(e.actionType, form)).length > 0) {
      setOpen(e.id);
      setChecked((c) => ({ ...c, [e.id]: true }));
      return null;
    }
    return { edits: editsFrom(e.actionType, form, saved.get(e.id)) };
  }

  async function act(e: QueueEvent, what: string, run: () => Promise<{ title: string; description?: string; tone?: 'success' | 'warning' } | void>) {
    setBusy({ id: e.id, what });
    try {
      const said = await run();
      if (said) toast({ tone: 'success', ...said });
      await onReload();
    } catch (err) {
      toast({ tone: 'error', title: 'Not done', description: importError(err) });
    } finally {
      setBusy(null);
    }
  }

  const approve = (e: QueueEvent) => {
    const go = ready(e);
    if (!go) return;
    act(e, 'approve', async () => {
      await caHubApi.approve(e.id, go.edits);
      forget(e.id);
      return { title: `${e.label} approved`, description: 'Nothing is booked until you apply it.' };
    });
  };

  const reject = () => {
    const e = rejecting!;
    act(e, 'reject', async () => {
      await caHubApi.reject(e.id, reason);
      setRejecting(null);
      setReason('');
      return { title: `${e.label} rejected`, description: 'A later sync will not bring it back. Reopen it from History if needed.' };
    });
  };

  if (error && !events) return <Notice tone="warning" action={<Button size="sm" variant="outline" onClick={() => onReload()}>Try Again</Button>}>{error}</Notice>;
  if (!events) return <Card><Skeleton className="h-48 w-full" /></Card>;
  if (events.length === 0) {
    return (
      <Card>
        <EmptyState icon={<ListChecks className="h-6 w-6" />} title="Nothing to review" description="New corporate actions for the securities your clients hold appear here after a sync or a file upload." />
      </Card>
    );
  }

  return (
    <>
      <Card padding="none" className={cn('overflow-hidden', loading && 'opacity-80')}>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="border-b border-border bg-surface-2">
              <tr>
                <th className="w-8" />
                {['Ex-Date', 'Security', 'Type', 'Details', 'Sources', 'Clients', 'Confidence', 'Actions'].map((h) => <th key={h} className={cn(th, h === 'Actions' && 'text-right')}>{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((e) => {
                const isOpen = open === e.id;
                const mine = busy?.id === e.id ? busy.what : null;
                const edited = !!forms[e.id] && !!editsFrom(e.actionType, forms[e.id], saved.get(e.id));
                return (
                  <Fragment key={e.id}>
                    <tr className={cn('align-top', e.hasConflict && 'bg-danger-soft')}>
                      <td className="py-3 pl-3">
                        <button type="button" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} the figures of ${e.label}`} className="rounded p-0.5 text-ink-tertiary hover:text-ink" onClick={() => setOpen(isOpen ? null : e.id)}>
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink">{day(e.exDate)}</td>
                      <td className="px-3 py-3"><HoldingLabel symbol={e.symbol} name={e.company} detail={MARKET_NAME[e.market]} maxWidth={220} /></td>
                      <td className="px-3 py-3"><TypeBadge type={e.actionType} /></td>
                      <td className="px-3 py-3">
                        <p className={cn('whitespace-nowrap font-medium', e.hasConflict ? 'text-danger' : 'text-ink')}>{termsInShort(e)}</p>
                        {e.paymentDate && isCash(e.actionType) && <p className="whitespace-nowrap text-xs text-ink-secondary">Paid {day(e.paymentDate)}</p>}
                        {e.newSymbol && <p className="text-xs text-ink-secondary">Into {e.newCompany ?? e.newSymbol}</p>}
                        {edited && <p className="text-xs font-medium text-[#b45309]">Edited, not saved</p>}
                      </td>
                      <td className="px-3 py-3"><SourceBadges event={e} /></td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                        <p className="font-medium text-ink">{e.affectedClients}</p>
                        <p className="text-xs text-ink-secondary">{shares(e.affectedShares, e.market)} shares</p>
                      </td>
                      <td className="min-w-[150px] px-3 py-3">
                        <ConfidenceBadge event={e} />
                        <p className="mt-1 text-xs text-ink-secondary">{e.plan}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-col items-end gap-1.5">
                          <Button
                            size="sm" disabled={!!busy} title="See the effect on each affected portfolio, then apply"
                            onClick={() => {
                              const go = ready(e);
                              if (go) setApplying({ event: e, edits: go.edits, from: appliesFrom(e.actionType, formOf(e)) });
                            }}
                          >
                            {e.status === 'APPROVED' && !edited ? 'Apply…' : 'Approve & Apply…'}
                          </Button>
                          <div className="flex items-center gap-1.5">
                            {e.status === 'APPROVED' && !edited ? <Badge tone="success">Approved</Badge> : <Button size="sm" variant="outline" disabled={!!busy} loading={mine === 'approve'} onClick={() => approve(e)}>Approve</Button>}
                            <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => setRejecting(e)}>Reject</Button>
                          </div>
                        </div>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={9} className="p-0">
                          <Review
                            event={e}
                            form={formOf(e)}
                            errors={checked[e.id] ? termErrors(e.actionType, formOf(e)) : {}}
                            busy={mine}
                            canCrossCheck={!!health?.alphaVantage.configured && e.market === 'US' && (isRatio(e.actionType) || ['DIVIDEND', 'SPECIAL_DIVIDEND'].includes(e.actionType))}
                            onForm={(f) => setForms((all) => ({ ...all, [e.id]: f }))}
                            onSave={() => {
                              const edits = editsFrom(e.actionType, formOf(e), saved.get(e.id));
                              if (edits) act(e, 'save', async () => {
                                await caHubApi.edit(e.id, edits);
                                forget(e.id);
                                return { title: 'Saved' };
                              });
                            }}
                            onSync={() => act(e, 'sync', async () => syncToast((await caHubApi.syncTicker(e.symbol)).outcomes))}
                            onCrossCheck={() => act(e, 'check', async () => {
                              const r = await caHubApi.crossCheck(e.id);
                              return { tone: r.confirmed ? 'success' : 'warning', title: r.message };
                            })}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {applying && (
        <ApplyModal
          event={applying.event}
          edits={applying.edits}
          appliesFrom={applying.from}
          onClose={() => setApplying(null)}
          onDone={() => {
            forget(applying.event.id);
            setApplying(null);
            onReload();
          }}
        />
      )}
      {rejecting && (
        <Modal
          isOpen
          onClose={() => !busy && setRejecting(null)}
          title="Reject This Action"
          description={rejecting.label}
          footer={
            <>
              <Button variant="outline" disabled={!!busy} onClick={() => setRejecting(null)}>Cancel</Button>
              <Button variant="danger" loading={!!busy} onClick={reject}>Reject</Button>
            </>
          }
        >
          <Textarea label="Reason" placeholder="Optional" maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} helper="Rejected actions stay rejected when the sources report them again." />
        </Modal>
      )}
    </>
  );
}

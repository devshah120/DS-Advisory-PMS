'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Notice, checkbox, day, th, todayLocal } from '@/components/imports/shared';
import { Button, Input, Modal, Skeleton, useToast } from '@/components/ui';
import { displayTicker } from '@/lib/market-scope';
import { caHubApi, type ApplyPreview, type ClientImpact, type Edits, type HubEvent } from '@/lib/ca-hub.api';
import { isCash, needsClientChoice } from '@/lib/ca-terms';
import { importError } from '@/lib/universal-import.api';
import { cn, formatCurrency } from '@/lib/utils';
import { Change, averageCost, shares } from './shared';

const input = 'h-8 w-24 rounded-[8px] border border-border bg-white px-2 text-right text-[13px] tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';
const TYPING = 500;

/** Numbers typed against clients, without the empty and invalid ones. */
const numbers = (typed: Record<string, string>, max: number) =>
  Object.fromEntries(Object.entries(typed).filter(([, v]) => v.trim() !== '' && Number(v) >= 0 && Number(v) <= max).map(([id, v]) => [id, Number(v)]));

/**
 * The exact effect on each client, computed by the server with the same code
 * that books it, and the button that books it. Used the first time and again
 * for clients added since: those who already have it are never listed.
 */
export function ApplyModal({
  event,
  edits,
  appliesFrom,
  onClose,
  onDone,
}: {
  event: HubEvent;
  /** Corrections made in the queue, saved together with the booking. */
  edits?: Edits;
  /** The day it can be booked from, after those corrections. */
  appliesFrom: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const run = useRef(0);
  const [preview, setPreview] = useState<ApplyPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [withholding, setWithholding] = useState<Record<string, string>>({});
  const [taken, setTaken] = useState<Record<string, string>>({});

  const type = event.actionType;
  const cash = isCash(type) && type !== 'RETURN_OF_CAPITAL';
  const chosen = type === 'RIGHTS_ISSUE' || type === 'BUYBACK';
  const byHand = needsClientChoice(type);
  const applied = event.status === 'PROCESSED';
  const early = !applied && appliesFrom > todayLocal();

  const options = useMemo(() => ({ edits, withholdingPct: numbers(withholding, 100), elections: numbers(taken, 1e12) }), [edits, withholding, taken]);

  useEffect(() => {
    const mine = ++run.current;
    setLoading(true);
    // The first preview is wanted at once. Later ones follow typing.
    const timer = setTimeout(
      () =>
        caHubApi
          .preview(event.id, options)
          .then((p) => {
            if (mine !== run.current) return;
            setPreview(p);
            setError(null);
          })
          .catch((err) => mine === run.current && setError(importError(err)))
          .finally(() => mine === run.current && setLoading(false)),
      mine === 1 ? 0 : TYPING,
    );
    return () => {
      clearTimeout(timer);
      run.current += 1;
    };
  }, [event.id, options]);

  const clients = (preview?.clients ?? []).filter((c) => c.status !== 'SKIPPED');
  const skipped = (preview?.clients ?? []).filter((c) => c.status === 'SKIPPED');
  const ticked = (c: ClientImpact) => c.status === 'READY' && (ticks[c.clientId] ?? (!byHand && !c.caution && !c.undone));
  const on = clients.filter(ticked);
  const tickable = clients.filter((c) => c.status === 'READY');
  const invalid = Object.values(withholding).some((v) => v.trim() !== '' && !(Number(v) >= 0 && Number(v) <= 100)) || Object.values(taken).some((v) => v.trim() !== '' && !(Number(v) >= 0));
  /** Every holder already has it from the broker's file. Recording that takes it off the queue. */
  const onlyRecord = !applied && clients.length === 0 && skipped.length > 0;
  const received = clients.some((c) => c.received);

  async function apply() {
    setApplying(true);
    setError(null);
    try {
      const only = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => on.some((c) => c.clientId === id)));
      const r = await caHubApi.apply(event.id, {
        edits: options.edits,
        // Those who need nothing are noted as having it, and are not asked about again.
        clientIds: [...on, ...skipped].map((c) => c.clientId),
        withholdingPct: only(options.withholdingPct),
        elections: only(options.elections),
      });
      toast({ tone: 'success', title: `${event.label} applied`, description: `${r.clientsProcessed} ${r.clientsProcessed === 1 ? 'client' : 'clients'}, ${r.transactionsCreated} ledger ${r.transactionsCreated === 1 ? 'row' : 'rows'}.` });
      onDone();
    } catch (err) {
      setError(importError(err));
      setApplying(false);
    }
  }

  return (
    <Modal
      isOpen
      size="2xl"
      onClose={() => !applying && onClose()}
      title={applied ? 'Apply to Remaining Clients' : 'Approve and Apply to Affected Portfolios'}
      description={`${event.label} · ex-date ${day(edits?.exDate ?? event.exDate)}`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-ink-secondary">{loading ? 'Working out the effect…' : clients.length > 0 ? `${on.length} of ${clients.length} ${clients.length === 1 ? 'client' : 'clients'} selected` : ''}</p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={applying} onClick={onClose}>Cancel</Button>
            <Button loading={applying} disabled={loading || !!error || early || invalid || (on.length === 0 && !onlyRecord)} onClick={apply}>
              {onlyRecord ? 'Mark as Done' : `Apply to ${on.length} ${on.length === 1 ? 'Client' : 'Clients'}`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {early && <Notice>This takes effect on {day(appliesFrom)}. It can be approved now and applied from that day.</Notice>}
        {error && <Notice tone="warning">{error}</Notice>}
        {preview?.warnings.map((w) => <Notice key={w} tone="warning">{w}</Notice>)}
        {cash && clients.length > 0 && (
          <Notice
            action={
              <label className="flex items-center gap-2 text-[13px] text-ink">
                Tax withheld, all clients
                <input
                  type="number" min={0} max={100} step="any" inputMode="decimal" placeholder="0" className={cn(input, 'w-20')} disabled={applying}
                  onChange={(e) => setWithholding(Object.fromEntries(tickable.map((c) => [c.clientId, e.target.value])))}
                />
                %
              </label>
            }
          >
            Estimated. Reconcile the cash with the broker statement. A dividend the broker file already recorded is not paid again.
          </Notice>
        )}
        {chosen && clients.length > 0 && (
          <Notice>
            {type === 'RIGHTS_ISSUE'
              ? 'Enter the shares each client took up. A ticked client with none has only the entitlement noted.'
              : 'Enter the shares the company accepted from each client. They are booked as a sale at the buyback price.'}
          </Notice>
        )}
        {type === 'MERGER' && clients.length > 0 && <Notice>Tick each client whose broker statement shows the exchange.</Notice>}

        {!preview && !error && <Skeleton className="h-40 w-full" />}
        {onlyRecord && <Notice tone="success">Every client already has this in their book, so there is nothing to change.</Notice>}
        {preview && clients.length === 0 && !onlyRecord && (
          <p className="py-8 text-center text-sm text-ink-secondary">
            {preview.appliedClients > 0 ? 'Every client entitled to this already has it.' : 'No client held this security before the ex-date.'}
          </p>
        )}

        {clients.length > 0 && (
          <div className={cn('max-h-[46vh] overflow-auto rounded-[10px] border border-border', loading && 'opacity-60')} aria-busy={loading}>
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr>
                  <th className="w-10 px-3">
                    <input
                      type="checkbox" className={checkbox} aria-label="Select every client" disabled={applying || tickable.length === 0}
                      checked={tickable.length > 0 && tickable.every(ticked)}
                      onChange={(e) => setTicks(Object.fromEntries(tickable.map((c) => [c.clientId, e.target.checked])))}
                    />
                  </th>
                  <th className={th}>Client</th>
                  {chosen && <th className={cn(th, 'text-right')}>{type === 'BUYBACK' ? 'Accepted' : 'Taken Up'}</th>}
                  <th className={cn(th, 'text-right')}>Shares</th>
                  <th className={cn(th, 'text-right')}>Average Cost</th>
                  {received && <th className={cn(th, 'text-right')}>Receives</th>}
                  {cash && <th className={cn(th, 'text-right')}>Withheld %</th>}
                  <th className={cn(th, 'text-right')}>Cash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {clients.map((c) => (
                  <tr key={c.clientId} className="align-top">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox" className={checkbox} aria-label={`Apply to ${c.clientName}`} disabled={applying || c.status !== 'READY'}
                        checked={ticked(c)} onChange={(e) => setTicks((t) => ({ ...t, [c.clientId]: e.target.checked }))}
                      />
                    </td>
                    <td className="max-w-[320px] px-3 py-2.5">
                      <p className="font-semibold text-ink">{c.clientName}</p>
                      {c.status === 'BLOCKED' && <p className="text-xs font-medium text-danger">Cannot be applied. {c.note}</p>}
                      {c.undone && <p className="text-xs text-[#b45309]">This was applied and undone before.</p>}
                      {c.caution && <p className="text-xs text-[#b45309]">{c.caution}</p>}
                      {c.status === 'READY' && c.note && <p className="text-xs text-ink-secondary">{c.note}</p>}
                    </td>
                    {chosen && (
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number" min={0} step="any" inputMode="decimal" placeholder="0" className={input} disabled={applying} aria-label={`Shares for ${c.clientName}`}
                          value={taken[c.clientId] ?? ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            setTaken((t) => ({ ...t, [c.clientId]: value }));
                            setTicks((t) => ({ ...t, [c.clientId]: Number(value) > 0 }));
                          }}
                        />
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-right"><Change before={c.quantityBefore} after={c.quantityAfter} show={(n) => shares(n, event.market)} /></td>
                    <td className="px-3 py-2.5 text-right"><Change before={c.averageCostBefore} after={c.averageCostAfter} show={(n) => averageCost(n, c.currency)} /></td>
                    {received && (
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                        {c.received ? (
                          <>
                            <p className="font-semibold text-ink">{shares(c.received.quantity, event.market)} {displayTicker(c.received.symbol)}</p>
                            <p className="text-xs text-ink-secondary">at {averageCost(c.received.averageCost, c.currency)}</p>
                          </>
                        ) : '—'}
                      </td>
                    )}
                    {cash && (
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number" min={0} max={100} step="any" inputMode="decimal" className={cn(input, 'w-20')} disabled={applying} aria-label={`Tax withheld for ${c.clientName}, percent`}
                          placeholder={String(c.withholdingPct ?? 0)} value={withholding[c.clientId] ?? ''}
                          onChange={(e) => setWithholding((w) => ({ ...w, [c.clientId]: e.target.value }))}
                        />
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                      {c.cashImpact ? <p className="font-semibold text-ink">{formatCurrency(c.cashImpact, c.currency)}</p> : <span className="text-ink-tertiary">—</span>}
                      {!!c.withheld && <p className="text-xs text-ink-secondary">{formatCurrency(c.gross ?? 0, c.currency)} less {formatCurrency(c.withheld, c.currency)}</p>}
                      {cash && c.entitledShares !== undefined && c.entitledShares !== c.quantityBefore && <p className="text-xs text-ink-secondary">on {shares(c.entitledShares, event.market)} shares</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {skipped.length > 0 && (
          <details className="text-[13px] text-ink-secondary" open={onlyRecord}>
            <summary className="cursor-pointer">{skipped.length} {skipped.length === 1 ? 'client needs' : 'clients need'} nothing</summary>
            <ul className="mt-1 space-y-0.5 pl-4">{skipped.map((c) => <li key={c.clientId}>{c.clientName}: {c.note}</li>)}</ul>
          </details>
        )}
      </div>
    </Modal>
  );
}

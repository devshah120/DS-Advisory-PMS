'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Notice, checkbox, day } from '@/components/imports/shared';
import { Button, Modal, Select, Skeleton } from '@/components/ui';
import { caHubApi, type CatchUp, type CatchUpResult } from '@/lib/ca-hub.api';
import { importError } from '@/lib/universal-import.api';
import { formatCurrency } from '@/lib/utils';
import { Change, averageCost, shares } from './shared';

/** Which applied actions one client is missing, usually after its holdings were uploaded late. */
export function CatchUpModal({ clients, onClose, onApplied }: { clients: Array<{ id: string; name: string; detail?: string }>; onClose: () => void; onApplied?: () => void }) {
  const run = useRef(0);
  const [clientId, setClientId] = useState(clients.length === 1 ? clients[0].id : '');
  const [found, setFound] = useState<CatchUp | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<CatchUpResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const look = useCallback((id: string) => {
    const mine = ++run.current;
    setFound(null);
    setError(null);
    if (!id) return;
    caHubApi
      .catchUp(id)
      .then((f) => mine === run.current && setFound(f))
      .catch((err) => mine === run.current && setError(importError(err)));
  }, []);
  useEffect(() => {
    setTicks({});
    setResults(null);
    look(clientId);
    return () => {
      run.current += 1;
    };
  }, [clientId, look]);

  const actions = found?.actions ?? [];
  const ticked = (a: CatchUp['actions'][number]) => a.impact.status === 'READY' && (ticks[a.id] ?? (!a.impact.caution && !a.impact.undone));
  const chosen = actions.filter(ticked);

  async function apply() {
    setWorking(true);
    setError(null);
    try {
      const r = await caHubApi.applyCatchUp(clientId, chosen.map((a) => a.id));
      setResults(r.results);
      onApplied?.();
      look(clientId);
    } catch (err) {
      setError(importError(err));
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal
      isOpen
      size="xl"
      onClose={() => !working && onClose()}
      title="Check a Client for Missed Actions"
      description="Splits, bonuses and dividends already applied to other clients"
      footer={
        <>
          <Button variant="outline" disabled={working} onClick={onClose}>{results ? 'Done' : 'Cancel'}</Button>
          {actions.length > 0 && <Button loading={working} disabled={chosen.length === 0} onClick={apply}>Apply {chosen.length}</Button>}
        </>
      }
    >
      <div className="space-y-3">
        {clients.length > 1 && (
          <Select label="Client" value={clientId} disabled={working} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Select a client…</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.detail ? ` · ${c.detail}` : ''}</option>)}
          </Select>
        )}
        {results?.map((r) => (
          <Notice key={r.id} tone={r.error ? 'warning' : 'success'}>
            <span className="font-medium">{r.label}:</span> {r.error ?? (r.applied ? 'applied.' : 'already in the book.')}
          </Notice>
        ))}
        {error && <Notice tone="warning">{error}</Notice>}
        {clientId && !found && !error && <Skeleton className="h-24 w-full" />}
        {found && actions.length === 0 && !results && <p className="py-6 text-center text-sm text-ink-secondary">{found.clientName} is up to date.</p>}
        {actions.length > 0 && (
          <ul className="divide-y divide-border rounded-[10px] border border-border text-[13px]">
            {actions.map((a) => (
              <li key={a.id}>
                <label className="flex items-start gap-3 px-3 py-2.5">
                  <input type="checkbox" className={`${checkbox} mt-0.5`} checked={ticked(a)} disabled={working || a.impact.status !== 'READY'} onChange={(e) => setTicks((t) => ({ ...t, [a.id]: e.target.checked }))} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{a.label}</span>
                    <span className="block text-xs text-ink-secondary">Ex-date {day(a.exDate)}{a.impact.note ? `. ${a.impact.note}` : ''}</span>
                    {a.impact.undone && <span className="block text-xs text-[#b45309]">This was applied to this client and undone before.</span>}
                    {a.impact.caution && <span className="block text-xs text-[#b45309]">{a.impact.caution}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    {a.impact.quantityBefore !== a.impact.quantityAfter && (
                      <>
                        <span className="block"><Change before={a.impact.quantityBefore} after={a.impact.quantityAfter} show={(n) => shares(n, a.market)} /></span>
                        <span className="block text-xs"><Change before={a.impact.averageCostBefore} after={a.impact.averageCostAfter} show={(n) => averageCost(n, a.impact.currency)} /></span>
                      </>
                    )}
                    {a.impact.cashImpact !== 0 && <span className="block font-medium tabular-nums text-ink">{formatCurrency(a.impact.cashImpact, a.impact.currency)}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

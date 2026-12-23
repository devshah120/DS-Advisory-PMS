'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Notice, checkbox } from '@/components/imports/shared';
import { Button, Modal, Skeleton, useToast } from '@/components/ui';
import { caHubApi, type HistoryEvent, type HubUndoCheck } from '@/lib/ca-hub.api';
import { importError } from '@/lib/universal-import.api';

/** Takes an applied action back out, for every client or for some. The server checks for later changes first. */
export function UndoModal({ event, onClose, onDone }: { event: HistoryEvent; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const run = useRef(0);
  const [clients, setClients] = useState<HubUndoCheck['clients'] | null>(null);
  const [check, setCheck] = useState<HubUndoCheck | null>(null);
  const [off, setOff] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  /** A demerger moves symbols between holdings, so it comes out of every book at once. */
  const together = event.actionType === 'DEMERGER';

  const look = useCallback(
    (ids?: string[]) => {
      const mine = ++run.current;
      setCheck(null);
      setError(null);
      caHubApi
        .undoCheck(event.id, ids)
        .then((c) => {
          if (mine !== run.current) return;
          setCheck(c);
          setClients((all) => all ?? c.clients);
        })
        .catch((err) => mine === run.current && setError(importError(err)));
    },
    [event.id],
  );
  useEffect(() => {
    look();
    return () => {
      run.current += 1;
    };
  }, [look]);

  const chosen = (clients ?? []).filter((c) => !off.has(c.clientId));

  function toggle(id: string) {
    const next = new Set(off);
    if (!next.delete(id)) next.add(id);
    setOff(next);
    const ids = clients!.filter((c) => !next.has(c.clientId)).map((c) => c.clientId);
    if (ids.length > 0) look(ids);
  }

  async function undo() {
    setWorking(true);
    setError(null);
    try {
      const r = await caHubApi.undo(event.id, together || off.size === 0 ? undefined : chosen.map((c) => c.clientId));
      toast({ tone: 'success', title: `${event.label} undone`, description: `${r.clients} ${r.clients === 1 ? 'client' : 'clients'}, ${r.rows} ledger ${r.rows === 1 ? 'row' : 'rows'} removed.` });
      onDone();
    } catch (err) {
      setError(importError(err));
      setWorking(false);
    }
  }

  const blocked = !!check?.conflicts.length;
  return (
    <Modal
      isOpen
      size="lg"
      onClose={() => !working && onClose()}
      title="Undo Application"
      description={event.label}
      footer={
        <>
          <Button variant="outline" disabled={working} onClick={onClose}>Cancel</Button>
          <Button variant="danger" loading={working} disabled={!check || blocked || chosen.length === 0} onClick={undo}>
            Undo for {chosen.length} {chosen.length === 1 ? 'Client' : 'Clients'}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-ink">
        {!clients && !error && <Skeleton className="h-24 w-full" />}
        {clients && (
          <>
            <p>
              {together
                ? 'Each holding goes back to what it was before. A demerger is undone for every client together.'
                : 'Each holding goes back to what it was before. Untick a client to leave their book as it is.'}
            </p>
            <ul className="max-h-56 divide-y divide-border overflow-y-auto rounded-[10px] border border-border text-[13px]">
              {clients.map((c) => (
                <li key={c.clientId}>
                  <label className="flex items-center gap-3 px-3 py-2">
                    <input type="checkbox" className={checkbox} checked={!off.has(c.clientId)} disabled={together || working} onChange={() => toggle(c.clientId)} />
                    <span className="min-w-0 flex-1 truncate font-medium">{c.clientName}</span>
                    <span className="text-ink-secondary">{c.rows === 0 ? 'Already had it' : `${c.rows} ledger ${c.rows === 1 ? 'row' : 'rows'}`}</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        {blocked && <Notice tone="warning">These books changed after this was applied. Undo the later change first, or untick the client.</Notice>}
        {check?.conflicts.map((m) => <Notice key={m} tone="warning">{m}</Notice>)}
        {!blocked && check?.warnings.map((m) => <Notice key={m}>{m}</Notice>)}
        {error && <Notice tone="warning">{error}</Notice>}
      </div>
    </Modal>
  );
}

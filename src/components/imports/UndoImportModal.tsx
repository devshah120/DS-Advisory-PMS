'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Modal, Skeleton, useToast } from '@/components/ui';
import { importError, universalImportApi, type ImportBatch, type UndoCheck } from '@/lib/universal-import.api';
import { Notice } from './shared';

/** Confirms an undo. The server checks for later changes first, and again as it runs. */
export function UndoImportModal({ batch, onClose, onDone }: { batch: ImportBatch; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const [check, setCheck] = useState<UndoCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    let mounted = true;
    universalImportApi
      .checkUndo(batch.id)
      .then((c) => mounted && setCheck(c))
      .catch((err) => mounted && setError(importError(err)));
    return () => {
      mounted = false;
    };
  }, [batch.id]);

  // Closing mid-undo would hide its outcome.
  const close = useCallback(() => {
    if (!working) onClose();
  }, [working, onClose]);

  async function undo() {
    setWorking(true);
    setError(null);
    try {
      const r = await universalImportApi.undo(batch.id);
      const parts = [`${r.removed} removed`, r.restored && `${r.restored} restored`, r.reopened && `${r.reopened} reopened`].filter(Boolean);
      toast({ tone: 'success', title: `Import rolled back: ${parts.join(', ')}` });
      onDone();
    } catch (err) {
      setError(importError(err));
      setWorking(false);
    }
  }

  const blocked = !!check?.conflicts.length;
  const c = check?.counts;
  return (
    <Modal
      isOpen
      onClose={close}
      title="Undo Import"
      description={`#${batch.shortId} · ${batch.fileName}`}
      footer={
        <>
          <Button variant="outline" disabled={working} onClick={close}>{blocked ? 'Close' : 'Cancel'}</Button>
          {!blocked && <Button variant="danger" loading={working} disabled={!check} onClick={undo}>Undo Import</Button>}
        </>
      }
    >
      <div className="space-y-3 text-sm text-ink">
        {!check && !error && <Skeleton className="h-16 w-full" />}
        {c && !blocked && (
          <>
            <p>
              This will delete {c.added} added row(s), restore {c.updated} updated row(s), and reopen {c.closed} closed row(s).
            </p>
            {c.opened > 0 && (
              <p className="text-[13px] text-ink-secondary">
                The added rows are transactions. {c.opened} {c.opened === 1 ? 'holding' : 'holdings'} this import opened will be removed with them.
              </p>
            )}
            {batch.status === 'open' && <Notice>This import stopped before the end of the file. Undoing it removes the part that was booked.</Notice>}
          </>
        )}
        {check?.conflicts.map((m) => <Notice key={m} tone="warning">{m}</Notice>)}
        {!blocked && check?.warnings.map((m) => <Notice key={m}>{m}</Notice>)}
        {error && <Notice tone="warning">{error}</Notice>}
      </div>
    </Modal>
  );
}

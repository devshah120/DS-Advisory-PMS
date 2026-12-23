'use client';

import { useRef, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { Notice, checkbox, day, th } from '@/components/imports/shared';
import { Button, Modal } from '@/components/ui';
import { caHubApi, type CsvResult } from '@/lib/ca-hub.api';
import { importError } from '@/lib/universal-import.api';
import { cn } from '@/lib/utils';

const MAX_MB = 15;

/** Reads the corporate-actions file a person downloaded from NSE or BSE. */
export function CsvUploadModal({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<(CsvResult & { fileName: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  async function read(file: File | undefined) {
    if (picker.current) picker.current.value = '';
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setError(`The file is larger than ${MAX_MB} MB.`);
    setReading(true);
    setError(null);
    setResult(null);
    setAll(false);
    try {
      setResult({ ...(await caHubApi.importCsv(file.name, await file.text())), fileName: file.name });
      onImported();
    } catch (err) {
      setError(importError(err));
    } finally {
      setReading(false);
    }
  }

  const r = result;
  const facts = r && [
    r.created > 0 && `${r.created} new in the queue`,
    r.merged > 0 && `${r.merged} already known and updated`,
    r.conflicts > 0 && `${r.conflicts} disagree with another source`,
    r.meetings > 0 && `${r.meetings} meetings and interest payments skipped`,
    r.beforeOpening > 0 && `${r.beforeOpening} before 1 July 2026 skipped`,
    r.errors.length > 0 && `${r.errors.length} could not be saved`,
  ].filter(Boolean);

  return (
    <Modal
      isOpen
      size="xl"
      onClose={() => !reading && onClose()}
      title="Upload NSE/BSE CSV"
      description="The corporate actions file from the exchange website"
      footer={<Button variant={r ? 'primary' : 'outline'} disabled={reading} onClick={onClose}>{r ? 'Done' : 'Cancel'}</Button>}
    >
      <div className="space-y-3">
        <input ref={picker} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => read(e.target.files?.[0])} />
        <button
          type="button"
          disabled={reading}
          onClick={() => picker.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            read(e.dataTransfer.files?.[0]);
          }}
          className={cn('flex w-full flex-col items-center rounded-[12px] border border-dashed px-6 text-center transition-colors', r ? 'py-5' : 'py-10', dragging ? 'border-brand bg-brand-soft' : 'border-border-strong bg-surface-2 hover:border-brand')}
        >
          {reading ? <Loader2 className="h-6 w-6 animate-spin text-brand" /> : <FileUp className="h-6 w-6 text-brand" />}
          <span className="mt-2 text-[15px] font-semibold text-ink">{reading ? 'Reading the file…' : r ? 'Choose another file' : 'Choose a file or drop it here'}</span>
          {!r && <span className="mt-1 max-w-md text-[13px] text-ink-secondary">Open Corporate Actions on nseindia.com or bseindia.com, choose the dates, and use its download button. Either file is recognised.</span>}
        </button>
        {error && <Notice tone="warning">{error}</Notice>}
        {r && (
          <>
            <Notice tone={r.errors.length > 0 ? 'warning' : 'success'}>
              <p className="font-semibold">Matched {r.matched.toLocaleString('en-IN')} events for held stocks out of {r.totalRows.toLocaleString('en-IN')} total CSV rows</p>
              <p className="text-ink-secondary">{r.exchange} file {r.fileName}{facts!.length > 0 ? `: ${facts!.join(', ')}.` : '.'}</p>
            </Notice>
            {r.errors.map((m) => <Notice key={m} tone="warning">{m}</Notice>)}
            {r.unreadable.length > 0 && (
              <Notice tone="warning">
                <p className="font-medium">{r.unreadable.length} for held stocks could not be read. Add them by hand if they matter.</p>
                <ul className="mt-1 max-h-32 space-y-0.5 overflow-y-auto">{r.unreadable.map((u, i) => <li key={i}>{u.symbol}, {day(u.exDate)}: {u.purpose}</li>)}</ul>
              </Notice>
            )}
            {r.notHeldCount > 0 && (
              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
                <input type="checkbox" className={checkbox} checked={all} onChange={(e) => setAll(e.target.checked)} />
                Show the {r.notHeldCount.toLocaleString('en-IN')} events for stocks no client holds
              </label>
            )}
            {all && (
              <div className="max-h-64 overflow-auto rounded-[10px] border border-border">
                <table className="w-full text-[13px]">
                  <thead className="sticky top-0 bg-surface-2"><tr>{['Ex-Date', 'Security', 'Purpose'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-border">
                    {r.notHeld.map((n, i) => (
                      <tr key={i}>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums text-ink-secondary">{day(n.exDate)}</td>
                        <td className="px-3 py-2"><p className="font-medium text-ink">{n.company ?? n.code}</p>{n.company && <p className="text-xs text-ink-tertiary">{n.code}</p>}</td>
                        <td className="px-3 py-2 text-ink">{n.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {r.notHeldCount > r.notHeld.length && <p className="border-t border-border px-3 py-2 text-xs text-ink-secondary">The first {r.notHeld.length.toLocaleString('en-IN')} are listed.</p>}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { Notice, checkbox, th } from '@/components/imports/shared';
import { Badge, Button, Card, EmptyState, HoldingLabel, Skeleton, useToast } from '@/components/ui';
import { caHubApi, type FilingAlert } from '@/lib/ca-hub.api';
import { importError } from '@/lib/universal-import.api';
import { cn, formatDate } from '@/lib/utils';

/** SEC filings that may announce a corporate action. The terms are in the document, so a person reads it. */
export function FilingAlerts({ filings, loading, error, onReload, onConvert }: { filings: FilingAlert[] | null; loading: boolean; error: string | null; onReload: () => Promise<void> | void; onConvert: (f: FilingAlert) => void }) {
  const { toast } = useToast();
  const [every, setEvery] = useState(false);
  const [dismissing, setDismissing] = useState<string | null>(null);

  const rows = useMemo(() => (filings ?? []).filter((f) => every || f.relevant), [filings, every]);
  const other = (filings ?? []).filter((f) => !f.relevant).length;

  async function dismiss(f: FilingAlert) {
    setDismissing(f.id);
    try {
      await caHubApi.dismissFiling(f.id);
      await onReload();
    } catch (err) {
      toast({ tone: 'error', title: 'Not dismissed', description: importError(err) });
    } finally {
      setDismissing(null);
    }
  }

  if (error && !filings) return <Notice tone="warning" action={<Button size="sm" variant="outline" onClick={() => onReload()}>Try Again</Button>}>{error}</Notice>;
  if (!filings) return <Card><Skeleton className="h-48 w-full" /></Card>;

  return (
    <Card padding="none" className={cn('overflow-hidden', loading && 'opacity-80')}>
      {other > 0 && (
        <label className="flex cursor-pointer items-center gap-2 border-b border-border px-4 py-3 text-[13px] text-ink">
          <input type="checkbox" className={checkbox} checked={every} onChange={(e) => setEvery(e.target.checked)} />
          Include {other} 8-K {other === 1 ? 'filing' : 'filings'} about other matters, such as results
        </label>
      )}
      {rows.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" />} title="No filings to read" description="Form 8937 and 8-K filings of the US securities your clients hold appear here after a sync." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="border-b border-border bg-surface-2">
              <tr>{['Filed', 'Security', 'Form', 'What It May Mean', 'Actions'].map((h) => <th key={h} className={cn(th, h === 'Actions' && 'text-right')}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((f) => (
                <tr key={f.id} className="align-top">
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink">{formatDate(f.filingDate)}</td>
                  <td className="px-3 py-3"><HoldingLabel symbol={f.symbol} name={f.company} maxWidth={220} /></td>
                  <td className="px-3 py-3">
                    <Badge tone={f.form.startsWith('8937') ? 'info' : 'neutral'}>{f.form}</Badge>
                    {f.items.length > 0 && <p className="mt-1 text-xs text-ink-secondary">Items {f.items.join(', ')}</p>}
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-ink">{f.note}</p>
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 font-medium text-brand hover:underline">Read the filing <ExternalLink className="h-3.5 w-3.5" /></a>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="outline" disabled={!!dismissing} onClick={() => onConvert(f)}>Convert to Corporate Action</Button>
                      <Button size="sm" variant="ghost" loading={dismissing === f.id} disabled={!!dismissing} onClick={() => dismiss(f)}>Dismiss</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

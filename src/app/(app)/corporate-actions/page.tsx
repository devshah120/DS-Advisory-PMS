'use client';

import { useCallback, useEffect, useState } from 'react';
import { FileUp, Plus, ShieldCheck } from 'lucide-react';
import { CsvUploadModal } from '@/components/corporate-actions/CsvUploadModal';
import { FilingAlerts } from '@/components/corporate-actions/FilingAlerts';
import { HistoryPanel } from '@/components/corporate-actions/HistoryPanel';
import { ManualEventModal } from '@/components/corporate-actions/ManualEventModal';
import { ReviewQueue } from '@/components/corporate-actions/ReviewQueue';
import { SyncHealthBar } from '@/components/corporate-actions/SyncHealthBar';
import { useLoad } from '@/components/corporate-actions/shared';
import { InlineSelect } from '@/components/imports/shared';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useSession } from '@/components/layout/SessionContext';
import { Button, Card, EmptyState, Tabs } from '@/components/ui';
import { caHubApi, type FilingAlert } from '@/lib/ca-hub.api';
import type { Market } from '@/lib/market-scope';

type Tab = 'queue' | 'history' | 'filings';
const POLL = 4000;

/**
 * Corporate actions from free sources, reviewed here and applied to every
 * client who held the security. One action concerns every manager's clients,
 * so the page is for the firm-wide roles, as in the API.
 */
export default function CorporateActionsHubPage() {
  const { role, ready } = useSession();
  const allowed = ready && (role === 'super_admin' || role === 'admin');
  const [tab, setTab] = useState<Tab>('queue');
  const [market, setMarket] = useState<Market | ''>('');
  const [uploading, setUploading] = useState(false);
  /** Adding by hand, from a filing when one was chosen. */
  const [adding, setAdding] = useState<{ filing?: FilingAlert } | null>(null);

  usePageHeading({
    title: 'Corporate Actions Hub',
    subtitle: 'Splits, bonuses, dividends and demergers, for every client',
    actions: allowed ? (
      <>
        <Button variant="outline" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => setUploading(true)}>Upload NSE/BSE CSV</Button>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAdding({})}>Add Manual Event (Demerger / Form 8937)</Button>
      </>
    ) : undefined,
  });

  const health = useLoad(caHubApi.health, allowed);
  const queue = useLoad(caHubApi.queue, allowed);
  const history = useLoad(caHubApi.history, allowed);
  const filings = useLoad(() => caHubApi.filings(false), allowed);

  const { reload: reloadHealth } = health;
  const { reload: reloadQueue } = queue;
  const { reload: reloadHistory } = history;
  const { reload: reloadFilings } = filings;
  const reloadAll = useCallback(async () => {
    await Promise.all([reloadHealth(), reloadQueue(), reloadHistory(), reloadFilings()]);
  }, [reloadHealth, reloadQueue, reloadHistory, reloadFilings]);

  // A sync runs on the server. It is followed until it ends, then the lists are read again.
  const running = !!health.data?.job?.running;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(reloadHealth, POLL);
    return () => {
      clearInterval(timer);
      reloadQueue();
      reloadHistory();
      reloadFilings();
    };
  }, [running, reloadHealth, reloadQueue, reloadHistory, reloadFilings]);

  if (ready && !allowed) {
    return (
      <Card>
        <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="Admin access required" description="A corporate action is applied to every manager’s clients, so only an Admin or Super Admin can review them." />
      </Card>
    );
  }

  const inMarket = <T extends { market: Market }>(rows: T[] | null) => rows && rows.filter((r) => !market || r.market === market);
  const waiting = inMarket(queue.data);

  return (
    <div className="space-y-4">
      <SyncHealthBar
        health={health.data}
        error={health.error}
        onRefresh={reloadHealth}
        onTickerSynced={reloadAll}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={(v) => setTab(v as Tab)}
          tabs={[
            { value: 'queue', label: 'Pending Review', count: waiting?.length },
            { value: 'history', label: 'Applied & History' },
            { value: 'filings', label: 'Filing Alerts', count: filings.data?.filter((f) => f.relevant).length },
          ]}
        />
        {tab !== 'filings' && (
          <div className="w-40"><InlineSelect aria-label="Market" value={market} onChange={(e) => setMarket(e.target.value as Market | '')}>
            <option value="">All markets</option>
            <option value="INDIA">India</option>
            <option value="US">US and Global</option>
          </InlineSelect></div>
        )}
      </div>

      {tab === 'queue' && <ReviewQueue events={waiting} loading={queue.loading} error={queue.error} health={health.data} onReload={reloadAll} />}
      {tab === 'history' && <HistoryPanel events={inMarket(history.data)} loading={history.loading} error={history.error} onReload={reloadAll} />}
      {tab === 'filings' && <FilingAlerts filings={filings.data} loading={filings.loading} error={filings.error} onReload={reloadFilings} onConvert={(filing) => setAdding({ filing })} />}

      {uploading && <CsvUploadModal onClose={() => setUploading(false)} onImported={reloadAll} />}
      {adding && (
        <ManualEventModal
          filing={adding.filing}
          onClose={() => setAdding(null)}
          onAdded={() => {
            setAdding(null);
            setTab('queue');
            reloadAll();
          }}
        />
      )}
    </div>
  );
}

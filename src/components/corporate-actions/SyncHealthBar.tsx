'use client';

import { useState, type ReactNode } from 'react';
import { Globe2, RefreshCw } from 'lucide-react';
import { Notice } from '@/components/imports/shared';
import { Button, Card, Input, Skeleton, useToast } from '@/components/ui';
import { caHubApi, type HubHealth, type SyncScope } from '@/lib/ca-hub.api';
import { importError } from '@/lib/universal-import.api';
import { cn, formatDatetime } from '@/lib/utils';
import { outcomeLine, syncToast } from './shared';

const when = (at: string | null) => (at ? formatDatetime(at) : 'Never');

/** One free source: what is left of its allowance, and when it last ran. */
function Source({ name, value, unit, share, line, problem }: { name: string; value: ReactNode; unit?: string; share?: number; line: string; problem?: string | null }) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="text-[13px] font-medium text-ink">{name}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
        {value}
        {unit && <span className="ml-1 text-[13px] font-normal text-ink-secondary">{unit}</span>}
      </p>
      {share !== undefined && (
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3">
          <div className={cn('h-full rounded-full', share >= 1 ? 'bg-warning' : 'bg-brand')} style={{ width: `${Math.min(100, share * 100)}%` }} />
        </div>
      )}
      <p className={cn('mt-1.5 line-clamp-2 text-xs', problem ? 'text-[#b45309]' : 'text-ink-secondary')} title={problem ?? undefined}>{problem ?? line}</p>
    </div>
  );
}

export function SyncHealthBar({
  health,
  error,
  onRefresh,
  onTickerSynced,
}: {
  health: HubHealth | null;
  error: string | null;
  onRefresh: () => void;
  onTickerSynced: () => void;
}) {
  const { toast } = useToast();
  const [starting, setStarting] = useState<SyncScope | null>(null);
  const [symbol, setSymbol] = useState('');
  const [checking, setChecking] = useState(false);
  const running = !!health?.job?.running;

  async function sync(scope: SyncScope) {
    setStarting(scope);
    try {
      await caHubApi.sync(scope);
      onRefresh();
    } catch (err) {
      toast({ tone: 'error', title: 'The sync did not start', description: importError(err) });
    } finally {
      setStarting(null);
    }
  }

  async function syncOne() {
    setChecking(true);
    try {
      const r = await caHubApi.syncTicker(symbol);
      toast(syncToast(r.outcomes));
      setSymbol('');
      onTickerSynced();
    } catch (err) {
      toast({ tone: 'error', title: 'Could not check this ticker', description: importError(err) });
    } finally {
      setChecking(false);
    }
  }

  const { massive, eodhd, alphaVantage, sec, csv, job } = health ?? {};
  const off = 'Off. No API key is set.';

  return (
    <Card padding="none" className="overflow-hidden">
      {error && !health ? (
        <Notice tone="warning" className="m-4" action={<Button size="sm" variant="outline" onClick={onRefresh}>Try Again</Button>}>{error}</Notice>
      ) : !health ? (
        <Skeleton className="m-4 h-20" />
      ) : (
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
          <Source
            name="Massive"
            value={massive!.configured ? massive!.lastMinute : '—'}
            unit={massive!.configured ? `of ${massive!.perMinute} this minute` : undefined}
            share={massive!.configured ? massive!.lastMinute / massive!.perMinute : undefined}
            line={massive!.configured ? `Last used ${when(massive!.lastCallAt)}. The free tier covers the last 2 years.` : off}
            problem={massive!.lastError}
          />
          <Source
            name="EODHD"
            value={eodhd!.configured ? eodhd!.used : '—'}
            unit={eodhd!.configured ? `of ${eodhd!.cap} today` : undefined}
            share={eodhd!.configured ? eodhd!.used / eodhd!.cap : undefined}
            line={eodhd!.configured ? `Last used ${when(eodhd!.lastCallAt)}` : off}
            problem={eodhd!.lastError}
          />
          <Source
            name="Alpha Vantage"
            value={alphaVantage!.configured ? alphaVantage!.used : '—'}
            unit={alphaVantage!.configured ? `of ${alphaVantage!.cap} today` : undefined}
            share={alphaVantage!.configured ? alphaVantage!.used / alphaVantage!.cap : undefined}
            line={alphaVantage!.configured ? 'Used only to cross-check' : off}
            problem={alphaVantage!.lastError}
          />
          <Source
            name="SEC EDGAR"
            value={sec!.configured ? 'On' : '—'}
            line={sec!.configured ? `Last run ${when(sec!.lastCallAt)}` : 'Off. SEC_EDGAR_USER_AGENT is not set.'}
            problem={sec!.lastError}
          />
          <Source
            name="NSE and BSE Files"
            value={<span className="text-[15px]">{csv!.nse.droppedAt || csv!.bse.droppedAt ? 'Uploaded' : 'None yet'}</span>}
            line={`NSE ${when(csv!.nse.droppedAt)} · BSE ${when(csv!.bse.droppedAt)}`}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-surface-2 px-4 py-3">
        <Button size="sm" variant="outline" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} loading={starting === 'US'} disabled={running || !!starting || !health} onClick={() => sync('US')}>
          Sync Held US Tickers
        </Button>
        <Button size="sm" variant="outline" leftIcon={<Globe2 className="h-3.5 w-3.5" />} loading={starting === 'GLOBAL'} disabled={running || !!starting || !health} onClick={() => sync('GLOBAL')}>
          Sync Global Tickers
        </Button>
        <form
          className="flex items-center gap-2 sm:ml-auto"
          onSubmit={(e) => {
            e.preventDefault();
            if (symbol.trim()) syncOne();
          }}
        >
          <Input aria-label="Ticker to sync" placeholder="AAPL or INFY.NS" maxLength={20} value={symbol} onChange={(e) => setSymbol(e.target.value)} containerClassName="w-40" className="h-8 text-[13px]" />
          <Button size="sm" type="submit" variant="outline" loading={checking} disabled={!symbol.trim() || running}>Sync This Ticker</Button>
        </form>
      </div>

      {(job || (health && !health.dailySync)) && (
        <div className="border-t border-border px-4 py-2.5 text-[13px] text-ink-secondary" aria-live="polite">
          {job && (
            <p>
              <span className="font-medium text-ink">{job.running ? 'Sync running.' : `Last sync finished ${when(job.finishedAt)}.`}</span>{' '}
              {job.outcomes.map(outcomeLine).join(' · ') || (job.running ? 'Free sources are read slowly to stay inside their limits. You can leave this page.' : '')}
            </p>
          )}
          {health && !health.dailySync && <p>The daily sync is switched off (CORP_ACTION_SYNC_ENABLED). Use the buttons above.</p>}
        </div>
      )}
    </Card>
  );
}

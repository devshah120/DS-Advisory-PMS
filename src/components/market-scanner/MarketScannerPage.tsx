'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, RefreshCw } from 'lucide-react';
import { Badge, Button, DataTable, HoverPanel, Select, Tabs, useToast, type Column } from '@/components/ui';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useSession } from '@/components/layout/SessionContext';
import { StockTearSheetDrawer } from '@/components/tradingview/StockTearSheetDrawer';
import { useHeldPositions } from '@/components/tradingview/useHeldPositions';
import { marketScannerApi, type ScanRefreshStatus, type ScanRow, type ScanView } from '@/lib/market-scanner.api';
import {
  CRORE,
  DEFAULT_FILTERS,
  PENNY_PRICE,
  TAB_LABEL,
  applyFilters,
  averageVolume,
  heldByLabel,
  isHighDelivery,
  lookbackFor,
  volumeMultiple,
  type Lookback,
  type ScanFilters,
  type ScanScope,
  type ScanTab,
} from '@/lib/marketScan';
import { downloadScanPdf, downloadScanWorkbook, type ScanExport } from '@/lib/marketScannerExport';
import { fmtDay } from '@/lib/taxExportStyle';
import { cn, formatSignedPct } from '@/lib/utils';
import { toTradingViewSymbol } from '@/utils/tvSymbolMapper';

const SCOPES: Array<{ value: ScanScope; label: string }> = [
  { value: 'all', label: 'All Market' },
  { value: 'held', label: 'Held by Clients' },
  { value: 'watchlist', label: 'In Watchlist' },
];
const TURNOVERS = [0, 1, 5, 10, 25, 100];
const MULTIPLES = [1.5, 2, 3, 5];
const LOOKBACKS: Lookback[] = [5, 10, 20];
const POLL_MS = 3000;

const price = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const DASH = <span className="text-ink-tertiary">—</span>;
/** Sorts rows with no figure after every row that has one, largest first. */
const last = (n: number | null) => n ?? Number.MIN_SAFE_INTEGER;

/**
 * 52-week highs, 52-week lows and volume shockers across NSE and BSE, with
 * which of our clients hold each name. Always the Indian market, whichever book
 * the header has selected: there is no US scan behind it.
 */
export default function MarketScannerPage() {
  const { toast } = useToast();
  const { role } = useSession();
  const canRefresh = role !== 'viewer';

  const [scan, setScan] = useState<ScanView | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<ScanRefreshStatus | null>(null);
  const [tab, setTab] = useState<ScanTab>('high');
  const [filters, setFilters] = useState<ScanFilters>(DEFAULT_FILTERS);
  const [open, setOpen] = useState<ScanRow | null>(null);
  const { load: loadHeld, heldIn } = useHeldPositions('INDIA');

  usePageHeading({
    title: 'Market Scanner',
    subtitle: scan?.asOf
      ? `${whole.format(scan.universe.nse + scan.universe.bse)} NSE and BSE stocks at the close of ${fmtDay(scan.asOf)}`
      : '52-week highs, lows and volume shockers across NSE and BSE',
  });

  const load = useCallback(async () => {
    try {
      const view = await marketScannerApi.view();
      setScan(view);
      return view;
    } catch {
      toast({ tone: 'error', title: 'Failed to load the market scan' });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Refresh runs on the server; the page only watches it.
  const running = status?.running ?? false;
  /** Set while this user's own Refresh is under way: the session on screen when they pressed it. */
  const asked = useRef<{ before: string | null } | null>(null);

  useEffect(() => {
    void load();
    // The nightly run, or a colleague's, may already be under way.
    marketScannerApi.refreshStatus().then(setStatus, () => undefined);
  }, [load]);

  const finish = useCallback(
    async (done: ScanRefreshStatus) => {
      const mine = asked.current;
      asked.current = null;
      const view = await load();
      if (!mine) return;
      if (done.error) {
        toast({ tone: 'error', title: 'The refresh did not finish', description: done.error });
      } else if (view?.asOf) {
        toast({
          tone: 'success',
          title:
            view.asOf === mine.before
              ? `Already up to date: ${fmtDay(view.asOf)} is the latest published session`
              : `Scan updated to ${fmtDay(view.asOf)}`,
        });
      }
    },
    [load, toast],
  );

  useEffect(() => {
    if (!running) return;
    let stopped = false;
    const timer = setInterval(async () => {
      try {
        const next = await marketScannerApi.refreshStatus();
        // Two slow polls can both come back finished; only the first one counts.
        if (stopped) return;
        setStatus(next);
        if (next.running) return;
        stopped = true;
        await finish(next);
      } catch {
        // One missed poll is not a failure; the next one answers.
      }
    }, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [running, finish]);

  const refresh = async () => {
    asked.current = { before: scan?.asOf ?? null };
    try {
      const started = await marketScannerApi.refresh();
      setStatus(started);
      // With nothing new to fetch it can be over before the answer arrives.
      if (!started.running) await finish(started);
    } catch {
      asked.current = null;
      toast({ tone: 'error', title: 'Could not start the refresh' });
    }
  };

  const set = (patch: Partial<ScanFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const results = useMemo(() => {
    const rows = scan?.rows ?? [];
    return {
      high: applyFilters(rows, 'high', filters),
      low: applyFilters(rows, 'low', filters),
      volume: applyFilters(rows, 'volume', filters),
    };
  }, [scan, filters]);
  const { rows, hidden } = results[tab];
  const lookback = lookbackFor(tab, filters);

  const openRow = (r: ScanRow) => {
    if (r.holders.length) loadHeld();
    setOpen(r);
  };

  const exportAs = (download: (x: ScanExport) => Promise<void>) => async (exported: ScanRow[]) => {
    if (!scan?.asOf) return;
    try {
      await download({ tab, filters, asOf: scan.asOf, rows: exported });
    } catch {
      toast({ tone: 'error', title: 'Export failed' });
    }
  };

  const columns: Column<ScanRow>[] = [
    {
      key: 'symbol',
      header: 'Company',
      accessor: (r) => r.name || r.symbol,
      render: (r) => (
        <div className="min-w-[150px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="max-w-[240px] truncate font-semibold text-ink" title={r.name || r.symbol}>
              {r.name || r.symbol}
            </span>
            <span className="rounded-[5px] border border-border px-1 text-2xs font-medium text-ink-tertiary">
              {r.exchange}
            </span>
            {isHighDelivery(r, lookback) && (
              <span
                className="whitespace-nowrap rounded-[5px] bg-[#EDF2F8] px-1.5 text-2xs font-semibold text-[#1B365D]"
                title="At least twice the average volume, half of it or more delivered, on a day the price rose"
              >
                High Delivery
              </span>
            )}
          </div>
          {r.name && <p className="text-2xs tracking-wide text-ink-tertiary">{r.symbol}</p>}
        </div>
      ),
    },
    { key: 'close', header: 'Close', align: 'right', accessor: (r) => r.close, render: (r) => price.format(r.close) },
    {
      key: 'change',
      header: '1D Change %',
      align: 'right',
      accessor: (r) => last(r.dayChangePct),
      render: (r) =>
        r.dayChangePct === null ? (
          DASH
        ) : (
          <span
            className={cn('font-medium', r.dayChangePct > 0 && 'text-success', r.dayChangePct < 0 && 'text-danger')}
          >
            {formatSignedPct(r.dayChangePct)}
          </span>
        ),
    },
    {
      key: 'range',
      header: '52W High / Low',
      align: 'right',
      // Sorts by distance from the high, the figure the second line gives.
      accessor: (r) => r.pctFromHigh,
      render: (r) => (
        <div className="whitespace-nowrap" title={rangeNote(r)}>
          <p>
            {price.format(r.high52)} <span className="text-ink-tertiary">/ {price.format(r.low52)}</span>
          </p>
          <p className="text-xs text-ink-tertiary">
            {r.pctFromHigh > -0.005 ? 'At high' : `${Math.abs(r.pctFromHigh).toFixed(2)}% off high`}
          </p>
          {/* Listed within the year: its high and low are since listing, not 52 weeks. */}
          {r.sessions < (scan?.sessions ?? 0) && (
            <p className="text-xs text-ink-tertiary">{r.sessions} sessions</p>
          )}
        </div>
      ),
    },
    {
      key: 'volume',
      header: 'Today Vol',
      align: 'right',
      accessor: (r) => r.volume,
      render: (r) => whole.format(r.volume),
    },
    {
      key: 'avg',
      header: `Avg Vol (${lookback}D)`,
      align: 'right',
      accessor: (r) => last(averageVolume(r, lookback)),
      render: (r) => {
        const avg = averageVolume(r, lookback);
        return avg === null ? DASH : whole.format(avg);
      },
    },
    {
      key: 'multiple',
      header: 'Vol Multiple (x)',
      align: 'right',
      accessor: (r) => last(volumeMultiple(r, lookback)),
      render: (r) => {
        const m = volumeMultiple(r, lookback);
        return m === null ? DASH : <span className={cn(m >= 2 && 'font-semibold')}>{price.format(m)}x</span>;
      },
    },
    {
      key: 'turnover',
      header: 'Turnover (Cr)',
      align: 'right',
      accessor: (r) => r.turnoverInr,
      render: (r) => price.format(r.turnoverInr / CRORE),
    },
    {
      key: 'delivery',
      header: 'Delivery %',
      align: 'right',
      accessor: (r) => last(r.deliveryPct),
      render: (r) => (r.deliveryPct === null ? DASH : `${r.deliveryPct.toFixed(2)}%`),
    },
    {
      key: 'held',
      header: 'Held By',
      align: 'right',
      accessor: (r) => r.holders.length || (r.onWatchlist ? 0.5 : 0),
      render: (r) =>
        r.holders.length ? (
          <HoverPanel label={heldByLabel(r)} width={280} estimatedHeight={90 + r.holders.length * 24} pinOnClick>
            <Holders row={r} />
          </HoverPanel>
        ) : r.onWatchlist ? (
          <Badge tone="neutral">Watchlist</Badge>
        ) : (
          DASH
        ),
    },
  ];

  const openTicker = open ? (open.holders[0]?.ticker ?? open.ticker) : '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={(v) => setTab(v as ScanTab)}
          tabs={(Object.keys(TAB_LABEL) as ScanTab[]).map((value) => ({
            value,
            label: TAB_LABEL[value],
            count: scan?.asOf ? results[value].rows.length : undefined,
          }))}
        />
        {canRefresh && (
          <Button
            variant="outline"
            size="sm"
            loading={running}
            onClick={refresh}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            {running ? 'Refreshing…' : 'Refresh'}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Scope">
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={filters.scope === s.value}
              onClick={() => set({ scope: s.value })}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                filters.scope === s.value
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border text-ink-secondary hover:bg-surface-2',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'high' && (
            <FilterSelect
              label="Distance from high"
              value={filters.nearHigh ? 'near' : 'at'}
              onChange={(v) => set({ nearHigh: v === 'near' })}
              options={[
                ['at', 'At 52W high'],
                ['near', 'Within 5% of 52W high'],
              ]}
            />
          )}
          {tab === 'volume' && (
            <>
              <FilterSelect
                label="Average volume period"
                value={String(filters.lookback)}
                onChange={(v) => set({ lookback: Number(v) as Lookback })}
                options={LOOKBACKS.map((n) => [String(n), `vs ${n}D average`])}
              />
              <FilterSelect
                label="Minimum volume multiple"
                value={String(filters.minMultiple)}
                onChange={(v) => set({ minMultiple: Number(v) })}
                options={MULTIPLES.map((n) => [String(n), `${n}x or more`])}
              />
            </>
          )}
          <FilterSelect
            label="Exchange"
            value={filters.exchange}
            onChange={(v) => set({ exchange: v as ScanFilters['exchange'] })}
            options={[
              ['all', 'NSE & BSE'],
              ['NSE', 'NSE'],
              ['BSE', 'BSE only'],
            ]}
          />
          <FilterSelect
            label="Type"
            value={filters.kind}
            onChange={(v) => set({ kind: v as ScanFilters['kind'] })}
            options={[
              ['stocks', 'Stocks'],
              ['etfs', 'ETFs'],
              ['all', 'Stocks & ETFs'],
            ]}
          />
          <FilterSelect
            label="Minimum turnover"
            value={String(filters.minTurnover)}
            onChange={(v) => set({ minTurnover: Number(v) })}
            options={TURNOVERS.map((cr) => [String(cr * CRORE), cr ? `Turnover ≥ ₹${cr} Cr` : 'Any turnover'])}
          />
          <label className="flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap text-[13px] text-ink-secondary">
            <input
              type="checkbox"
              checked={filters.skipPenny}
              onChange={(e) => set({ skipPenny: e.target.checked })}
              className="h-4 w-4 accent-[#1B365D]"
            />
            Price ≥ ₹{PENNY_PRICE}
          </label>
        </div>
      </div>

      <HistoryNotice scan={scan} status={status} />

      <DataTable
        // Each tab opens on its own sort, so it is its own table.
        key={tab}
        dense
        columns={columns}
        data={rows}
        loading={loading}
        rowKey={(r) => r.isin}
        onRowClick={openRow}
        defaultSort={{ key: tab === 'volume' ? 'multiple' : 'turnover', dir: 'desc' }}
        searchPlaceholder="Search by symbol or company…"
        searchKeys={(r) => `${r.symbol} ${r.name}`}
        pageSize={25}
        exportMenu={[
          { label: 'PDF', icon: <FileText className="h-4 w-4" />, onSelect: exportAs(downloadScanPdf) },
          { label: 'Excel', icon: <FileSpreadsheet className="h-4 w-4" />, onSelect: exportAs(downloadScanWorkbook) },
        ]}
        emptyTitle={scan?.asOf ? 'No stocks match' : 'No scan yet'}
        emptyDescription={
          scan?.asOf
            ? 'Nothing in this session meets the filters above.'
            : `The scan runs every evening at 7 PM IST.${canRefresh ? ' Press Refresh to run it now; the first run loads a year of prices and takes several minutes.' : ''}`
        }
      />

      {hidden > 0 && (
        <p className="px-1 text-[13px] text-ink-tertiary">
          {whole.format(hidden)} more {hidden === 1 ? 'is' : 'are'} left out by the turnover, price and type filters.{' '}
          <button
            type="button"
            onClick={() => set({ minTurnover: 0, skipPenny: false, kind: 'all' })}
            className="font-medium text-brand hover:underline"
          >
            Show all
          </button>
        </p>
      )}

      <StockTearSheetDrawer
        subject={
          open && {
            ticker: openTicker,
            company: open.name,
            market: 'INDIA',
            held: open.holders.length ? heldIn(openTicker) : null,
            tvSymbol: open.bseSymbol ? toTradingViewSymbol(`${open.bseSymbol}.BO`, 'INDIA') : null,
          }
        }
        onClose={() => setOpen(null)}
      />
    </div>
  );
}

function rangeNote(r: ScanRow): string {
  const parts = [`High on ${fmtDay(r.high52Date)}, low on ${fmtDay(r.low52Date)}`];
  if (r.adjustment) parts.push(`earlier prices restated on ${fmtDay(r.adjustment.date)} (${r.adjustment.label})`);
  return parts.join('; ');
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[value: string, label: string]>;
}) {
  return (
    <Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 text-[13px]">
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </Select>
  );
}

function Holders({ row }: { row: ScanRow }) {
  const total = row.holders.reduce((s, h) => s + h.quantity, 0);
  return (
    <div className="w-full rounded-xl border border-border bg-surface p-3 text-left shadow-lg">
      <p className="mb-2 text-[13px] font-semibold text-ink">{row.symbol}</p>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-ink-tertiary">
            <th className="pb-1 text-left font-medium">Client</th>
            <th className="pb-1 text-right font-medium">Shares</th>
          </tr>
        </thead>
        <tbody>
          {row.holders.map((h) => (
            <tr key={`${h.clientId}-${h.ticker}`} className="border-t border-border/60 text-ink-secondary">
              <td className="max-w-[170px] truncate py-1 pr-2">{h.clientName}</td>
              <td className="py-1 text-right tabular-nums">{whole.format(h.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-border font-semibold text-ink">
            <td className="pt-1.5">{heldByLabel(row)}</td>
            <td className="pt-1.5 text-right tabular-nums">{whole.format(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Says when the figures rest on less than a full year, and how a first load is going. */
function HistoryNotice({ scan, status }: { scan: ScanView | null; status: ScanRefreshStatus | null }) {
  const firstLoad = !!status?.running && status.phase === 'prices' && status.toLoad > 5;
  const short = !!scan?.asOf && scan.sessions < scan.windowSessions;
  const missing = scan?.missing ?? [];
  if (!firstLoad && !short && !missing.length) return null;

  return (
    <div
      className="rounded-[12px] border border-border bg-surface-2 px-4 py-3 text-[13px] text-ink-secondary"
      role="status"
    >
      {firstLoad ? (
        <p>
          Loading the year’s prices: {status.loaded} of {status.toLoad} days. You can leave this page; it carries on.
        </p>
      ) : (
        <p>
          {short &&
            `Highs and lows cover ${scan.sessions} of ${scan.windowSessions} sessions so far, so some are not yet true 52-week figures. `}
          {missing.length > 0 &&
            `The exchange files for ${missing.map(fmtDay).join(', ')} could not be fetched; the next refresh tries again.`}
        </p>
      )}
    </div>
  );
}

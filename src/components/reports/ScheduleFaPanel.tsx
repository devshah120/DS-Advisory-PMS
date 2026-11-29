'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, FileSpreadsheet, FileText, Globe2, RefreshCw } from 'lucide-react';
import { reportsApi } from '@/lib/reports.api';
import { clientsApi } from '@/lib/clients.api';
import { downloadScheduleFaWorkbook, scheduleFaCaveats } from '@/lib/scheduleFaExport';
import { downloadScheduleFaPdf } from '@/lib/taxReportPdf';
import { fmtDay } from '@/lib/taxExportStyle';
import { FxTableStatus, ScheduleFaReport, ScheduleFaWorkingKind } from '@/types/reports';
import { Client } from '@/types';
import { Badge, Button, Card, CardHeader, EmptyState, Select, Skeleton, Tabs, useToast } from '@/components/ui';

/**
 * ITR Schedule FA, Table A3 — every US security an Indian-resident client held
 * at any point in a calendar year, in rupees at SBI TT buying rates.
 *
 * Always lists the US book's clients, whatever book the page is set to: Table
 * A3 is about foreign holdings, and the Indian book has none.
 */

const inr = (n: number | null) =>
  n === null
    ? 'Not available'
    : n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const usd = (n: number | null) =>
  n === null ? '' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

const WORKING_LABEL: Record<ScheduleFaWorkingKind, string> = {
  INITIAL: 'Initial value',
  PEAK: 'Peak value',
  CLOSING: 'Closing balance',
  DIVIDEND: 'Dividend (gross)',
  PROCEEDS: 'Sale proceeds',
};

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded border border-border bg-surface p-4 shadow-xs">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">{label}</div>
      <div className="mt-2 text-[22px] font-semibold leading-none tracking-tight tabular-nums text-ink">{value}</div>
      {sub && <div className="mt-2 text-[12px] text-ink-tertiary">{sub}</div>}
    </div>
  );
}

export function ScheduleFaPanel() {
  const { toast } = useToast();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [report, setReport] = useState<ScheduleFaReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<'xlsx' | 'pdf' | null>(null);
  const [fx, setFx] = useState<FxTableStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [view, setView] = useState<'table' | 'workings'>('table');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const list = await clientsApi.list({ limit: 200, market: 'US' });
        setClients(list);
        setClientId(list.length ? list[0].id : null);
      } catch {
        toast({ tone: 'error', title: 'Could not load clients' });
        setClients([]);
      }
    })();
    reportsApi.fxStatus().then(setFx).catch(() => setFx(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let live = true;
    setLoading(true);
    reportsApi
      .scheduleFa(clientId, year ?? undefined)
      .then((data) => {
        if (!live) return;
        setReport(data);
        if (year === null) setYear(data.calendarYear);
      })
      .catch(() => {
        if (!live) return;
        setReport(null);
        toast({ tone: 'error', title: 'Could not build Schedule FA' });
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, year, reloadKey]);

  const sync = async () => {
    setSyncing(true);
    try {
      const res = await reportsApi.fxSync();
      toast({
        tone: 'success',
        title: res.added ? `${res.added} SBI card${res.added === 1 ? '' : 's'} added` : 'SBI rates already up to date',
        description: res.latestDate ? `Latest card ${fmtDay(res.latestDate)}` : undefined,
      });
      setFx(await reportsApi.fxStatus());
      setReloadKey((k) => k + 1);
    } catch {
      toast({ tone: 'error', title: 'Could not reach the SBI rate archive' });
    } finally {
      setSyncing(false);
    }
  };

  const exportAs = async (kind: 'xlsx' | 'pdf') => {
    if (!report) return;
    setExporting(kind);
    try {
      if (kind === 'xlsx') await downloadScheduleFaWorkbook(report);
      else await downloadScheduleFaPdf(report);
      toast({ tone: 'success', title: `Schedule FA downloaded (${kind === 'xlsx' ? 'Excel' : 'PDF'})` });
    } catch {
      toast({ tone: 'error', title: 'Export failed' });
    } finally {
      setExporting(null);
    }
  };

  const latestCard = fx?.latestDate ?? report?.fx.latestDate ?? null;
  const caveats = report ? scheduleFaCaveats(report) : [];

  return (
    <Card padding="none">
      <CardHeader
        className="flex-wrap gap-y-3 border-b border-border p-5"
        title="Schedule FA (Foreign Assets)"
        subtitle="Table A3 · US equity and ETFs held at any time in the calendar year · SBI TT buying rate"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={clientId ?? ''}
              onChange={(e) => {
                setClientId(e.target.value || null);
                setYear(null);
              }}
              className="min-w-[180px]"
              aria-label="Client"
            >
              {(clients ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              value={year ?? ''}
              onChange={(e) => setYear(e.target.value ? Number(e.target.value) : null)}
              disabled={!report?.availableYears.length}
              className="min-w-[250px]"
              aria-label="Calendar year"
            >
              {(report?.availableYears ?? []).map((y) => (
                <option key={y} value={y}>
                  CY {y}: 01 Jan {y} – 31 Dec {y}
                </option>
              ))}
            </Select>
            <Button
              variant="outline"
              leftIcon={<FileSpreadsheet className="h-4 w-4" />}
              onClick={() => exportAs('xlsx')}
              disabled={!report || report.rows.length === 0}
              loading={exporting === 'xlsx'}
            >
              Excel
            </Button>
            <Button
              leftIcon={<FileText className="h-4 w-4" />}
              onClick={() => exportAs('pdf')}
              disabled={!report || report.rows.length === 0}
              loading={exporting === 'pdf'}
            >
              PDF
            </Button>
          </div>
        }
      />

      <div className="space-y-5 bg-subtle p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-tertiary">
          <span>
            {latestCard
              ? `SBI TT buying rates on file through ${fmtDay(latestCard)}${fx ? ` · ${fx.count} cards` : ''}. A day without a card uses the last card before it.`
              : 'No SBI TT buying rates on file yet; they are fetched on first use.'}
          </span>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={sync}
            loading={syncing}
          >
            Sync SBI rates
          </Button>
        </div>

        {loading && <Skeleton className="h-64 w-full" />}

        {!loading && clients && clients.length === 0 && (
          <EmptyState
            icon={<Globe2 className="h-6 w-6" />}
            title="No US-book clients"
            description="Schedule FA reports foreign holdings; the US book has no clients yet."
          />
        )}

        {!loading && report && report.rows.length === 0 && (
          <EmptyState
            icon={<Globe2 className="h-6 w-6" />}
            title={`Nothing to report for CY ${report.calendarYear}`}
            description="This client held no US security at any point in the year."
          />
        )}

        {!loading && report && report.rows.length > 0 && (
          <>
            {caveats.length > 0 && (
              <div className="flex gap-3 rounded border border-warning/30 bg-warning-soft p-4">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" />
                <ul className="space-y-1 text-[13px] leading-relaxed text-ink-secondary">
                  {caveats.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi label="Entities" value={String(report.rows.length)} sub={`Held during CY ${report.calendarYear}`} />
              <Kpi label="Initial Value" value={inr(report.totals.initialValueInr)} sub="At each acquisition-date rate" />
              <Kpi
                label="Closing Balance"
                value={inr(report.totals.closingValueInr)}
                sub={report.provisional ? `As of ${fmtDay(report.periodEnd)} (year open)` : `31 Dec ${report.calendarYear}`}
              />
              <Kpi
                label="Dividends · Proceeds"
                value={inr(report.totals.dividendsInr + report.totals.proceedsInr)}
                sub={`${inr(report.totals.dividendsInr)} gross dividends`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Tabs
                tabs={[
                  { value: 'table', label: 'Table A3', count: report.rows.length },
                  { value: 'workings', label: 'Workings', count: report.workings.length },
                ]}
                value={view}
                onChange={(v) => setView(v as 'table' | 'workings')}
              />
              <span className="text-[12px] text-ink-tertiary">All amounts in ₹ (Indian Rupees)</span>
            </div>

            {view === 'table' && (
              <div className="overflow-x-auto rounded border border-border bg-surface">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="px-4 py-3 text-left">Country Name &amp; Code</th>
                      <th className="px-4 py-3 text-left">Name of Entity</th>
                      <th className="px-4 py-3 text-left">Date of Acquiring Interest</th>
                      <th className="px-4 py-3 text-right">Initial Value</th>
                      <th className="px-4 py-3 text-right">Peak Value during CY</th>
                      <th className="px-4 py-3 text-right">Closing Balance 31 Dec</th>
                      <th className="px-4 py-3 text-right">Gross Paid / Credited</th>
                      <th className="px-4 py-3 text-right">Gross Sale Proceeds</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {report.rows.map((r) => (
                      <tr key={r.ticker} className="hover:bg-surface-2">
                        <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">
                          {r.countryName} ({r.countryCode})
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-ink">{r.entityName}</div>
                          <div className="flex flex-wrap items-center gap-1 text-[11px] text-ink-tertiary">
                            {r.ticker}
                            {r.flags.syntheticAcquisition && <Badge tone="warning">Import date</Badge>}
                            {r.flags.missingFx && <Badge tone="danger">No SBI rate</Badge>}
                            {r.flags.missingPrices && <Badge tone="danger">No prices</Badge>}
                            {r.flags.staleFx && <Badge tone="warning">Old SBI card</Badge>}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">
                          {r.acquiredOn ? fmtDay(r.acquiredOn) : '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(r.initialValueInr)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums" title={r.peakDate ? `Peak on ${fmtDay(r.peakDate)}` : undefined}>
                          {inr(r.peakValueInr)}
                          {r.peakDate && <div className="text-[11px] text-ink-tertiary">{fmtDay(r.peakDate)}</div>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(r.closingValueInr)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(r.dividendsInr)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(r.proceedsInr)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border-strong bg-surface-2 font-semibold text-ink">
                      <td className="px-4 py-3" colSpan={3}>Total</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(report.totals.initialValueInr)}</td>
                      <td />
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(report.totals.closingValueInr)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(report.totals.dividendsInr)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{inr(report.totals.proceedsInr)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {view === 'workings' && (
              <div className="overflow-x-auto rounded border border-border bg-surface">
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="px-4 py-2.5 text-left">Symbol</th>
                      <th className="px-4 py-2.5 text-left">Figure</th>
                      <th className="px-4 py-2.5 text-left">Event Date</th>
                      <th className="px-4 py-2.5 text-right">Qty</th>
                      <th className="px-4 py-2.5 text-right">Price (USD)</th>
                      <th className="px-4 py-2.5 text-right">Amount (USD)</th>
                      <th className="px-4 py-2.5 text-right">SBI TT Rate</th>
                      <th className="px-4 py-2.5 text-left">Card Date</th>
                      <th className="px-4 py-2.5 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {report.workings.map((w, i) => (
                      <tr key={`${w.ticker}-${w.kind}-${w.date}-${i}`} className="hover:bg-surface-2">
                        <td className="px-4 py-2 font-medium text-ink">{w.ticker}</td>
                        <td className="px-4 py-2 text-ink-secondary">{WORKING_LABEL[w.kind]}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-ink-secondary">{fmtDay(w.date)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {w.quantity === null ? '' : w.quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })}
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">{usd(w.price)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{usd(w.usd)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{w.rate === null ? '—' : w.rate.toFixed(2)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-ink-secondary">{w.rateDate ? fmtDay(w.rateDate) : '—'}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{inr(w.inr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

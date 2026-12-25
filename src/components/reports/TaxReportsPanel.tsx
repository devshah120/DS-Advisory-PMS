'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, FileSpreadsheet, FileText, Gift, Landmark, ShieldAlert } from 'lucide-react';
import { reportsApi } from '@/lib/reports.api';
import { clientsApi } from '@/lib/clients.api';
import { downloadCapitalGainsWorkbook, rowNotes, termLabel } from '@/lib/capitalGainsExport';
import { downloadCapitalGainsPdf } from '@/lib/taxReportPdf';
import { fmtDay, periodRange, taxYearLabel } from '@/lib/taxExportStyle';
import { CapitalGainsReport, RealizedGainRow } from '@/types/reports';
import { Client } from '@/types';
import { useMarket } from '@/components/layout/MarketContext';
import { Badge, Button, Card, CardHeader, EmptyState, HoldingLabel, Select, Skeleton, Tabs, useToast } from '@/components/ui';
import { clampZero, cn } from '@/lib/utils';
import { isMutualFundSymbol } from '@/lib/asset-class';

/**
 * Tax Reports — the FIFO capital-gains statement and, for the Indian book,
 * ITR Schedule 112A and an estimate of the tax.
 *
 * Shaped like the files it exports: a reader checking the screen against the
 * workbook their CA received finds the same figures in the same order. Every
 * number is FIFO with intraday trades matched first — see the API's
 * analytics/calculators/tax-lots.ts.
 */

/** Money in the mandate's own currency, Indian grouping for INR. */
function useMoney(currency: string) {
  return useCallback(
    (n: number, dp = 2) =>
      clampZero(n, dp).toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US', {
        style: 'currency',
        currency: currency || 'USD',
        minimumFractionDigits: dp,
        maximumFractionDigits: dp,
      }),
    [currency],
  );
}

const price = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qty = (n: number) =>
  Number.isInteger(n) ? n.toLocaleString('en-IN') : n.toLocaleString('en-US', { maximumFractionDigits: 6 });

function Signed({ value, money }: { value: number; money: (n: number) => string }) {
  return (
    <span className={cn('tabular-nums font-semibold', value > 0 && 'text-success', value < 0 && 'text-danger')}>
      {money(value)}
    </span>
  );
}

function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded border border-border bg-surface p-4 shadow-xs">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">{label}</div>
      <div className="mt-2 text-[24px] font-semibold leading-none tracking-tight">{value}</div>
      {sub && <div className="mt-2 text-[12px] text-ink-tertiary">{sub}</div>}
    </div>
  );
}

const TERM_TONE: Record<RealizedGainRow['term'], 'warning' | 'info' | 'neutral'> = {
  SHORT: 'warning',
  LONG: 'info',
  INTRADAY: 'neutral',
};

/**
 * The 31-Jan-2018 FMV entry for one security. The figure is firm-wide: it is a
 * property of the share, so entering it once corrects every client who held
 * it. Asked for as quoted on that day; the engine adjusts it for later splits.
 */
function FmvEditor({
  ticker,
  name,
  onSaved,
  compact,
}: {
  ticker: string;
  name?: string;
  onSaved: () => void;
  compact?: boolean;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(!compact);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const fmv = Number(value);
    if (!Number.isFinite(fmv) || fmv <= 0) {
      toast({ tone: 'error', title: 'Enter the FMV as a positive price per share' });
      return;
    }
    setSaving(true);
    try {
      await reportsApi.setFmv2018(ticker, fmv);
      toast({ tone: 'success', title: `FMV saved for ${ticker}`, description: 'Applied to every client who held it.' });
      setValue('');
      if (compact) setOpen(false);
      onSaved();
    } catch {
      toast({ tone: 'error', title: 'Could not save the FMV' });
    } finally {
      setSaving(false);
    }
  };

  if (compact && !open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ml-1 rounded bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning ring-1 ring-warning/30 hover:bg-warning/15"
        title="Acquired before 1-Feb-2018: enter the 31-Jan-2018 FMV to apply s.112A grandfathering"
      >
        FMV needed
      </button>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-1.5', compact && 'ml-1')}>
      {!compact && (
        <span className="min-w-[160px] text-[13px] font-medium text-ink">
          {ticker}
          {name && <span className="ml-1.5 font-normal text-ink-tertiary">{name}</span>}
        </span>
      )}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={value}
        autoFocus={compact}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Escape' && compact) setOpen(false);
        }}
        placeholder="FMV / share"
        aria-label={`FMV on 31-01-2018 for ${ticker}`}
        className="h-7 w-28 rounded-[6px] border border-border bg-white px-2 text-right text-[12px] tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
      />
      <Button size="sm" onClick={save} loading={saving} className="h-7">
        Save
      </Button>
      {compact && (
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)} className="h-7">
          Cancel
        </Button>
      )}
    </span>
  );
}

type View = 'lots' | 'schedule112a' | 'open';

export function TaxReportsPanel() {
  const { toast } = useToast();
  const { market, ready: marketReady } = useMarket();

  const [clients, setClients] = useState<Client[] | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [report, setReport] = useState<CapitalGainsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<'xlsx' | 'pdf' | null>(null);
  const [view, setView] = useState<View>('lots');
  const [reloadKey, setReloadKey] = useState(0);

  const money = useMoney(report?.currency ?? (market === 'INDIA' ? 'INR' : 'USD'));
  const india = report?.market === 'INDIA';

  useEffect(() => {
    if (!marketReady) return;
    (async () => {
      try {
        const list = await clientsApi.list({ limit: 200, market });
        setClients(list);
        // The other book's client would render under the wrong currency and
        // the wrong fiscal calendar, so a book switch starts afresh.
        setClientId(list.length ? list[0].id : null);
        setYear(null);
        setView('lots');
        if (!list.length) setReport(null);
      } catch {
        toast({ tone: 'error', title: 'Could not load clients' });
        setClients([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, marketReady]);

  useEffect(() => {
    if (!clientId) return;
    let live = true;
    setLoading(true);
    (async () => {
      try {
        const data = await reportsApi.capitalGains(clientId, year ?? undefined);
        if (!live) return;
        setReport(data);
        if (year === null && data.fiscalYear !== null) setYear(data.fiscalYear);
      } catch {
        if (live) {
          toast({ tone: 'error', title: 'Could not load the tax report' });
          setReport(null);
        }
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, year, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const exportAs = async (kind: 'xlsx' | 'pdf') => {
    if (!report) return;
    setExporting(kind);
    try {
      if (kind === 'xlsx') await downloadCapitalGainsWorkbook(report);
      else await downloadCapitalGainsPdf(report);
      toast({ tone: 'success', title: `Tax report downloaded (${kind === 'xlsx' ? 'Excel' : 'PDF'})` });
    } catch {
      toast({ tone: 'error', title: 'Export failed' });
    } finally {
      setExporting(null);
    }
  };

  const summary = report?.summary ?? null;
  /** Funds on this year's report whose category leaves their tax treatment open. */
  const fundsToConfirm = [...new Set((summary?.rows ?? []).map((r) => r.ticker))]
    .filter((t) => isMutualFundSymbol(t) && report?.instruments[t] && !report.instruments[t].classified)
    .map((t) => report!.instruments[t]);
  const rows: RealizedGainRow[] = useMemo(() => summary?.rows ?? [], [summary]);
  const est = report?.taxEstimate ?? null;
  const s112 = report?.schedule112A ?? null;

  const views = [
    { value: 'lots', label: 'Realized Lots', count: rows.length },
    ...(india ? [{ value: 'schedule112a', label: 'Schedule 112A', count: s112?.rows.length ?? 0 }] : []),
    { value: 'open', label: 'Open Lots', count: report?.openLots.length ?? 0 },
  ];

  return (
    <Card padding="none">
      <CardHeader
        className="flex-wrap gap-y-3 border-b border-border p-5"
        title={market === 'INDIA' ? 'Capital Gains & Schedule 112A' : 'Capital Gains'}
        subtitle={
          market === 'INDIA'
            ? 'FIFO lots · intraday matched first · financial year April–March'
            : 'FIFO lots · 24-month long-term test for an Indian resident · calendar year'
        }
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
              className="min-w-[130px]"
              aria-label="Financial year"
            >
              {(report?.availableYears ?? []).map((y) => (
                <option key={y} value={y}>
                  {taxYearLabel(y, report?.market ?? market)}
                </option>
              ))}
            </Select>
            <Button
              variant="outline"
              leftIcon={<FileSpreadsheet className="h-4 w-4" />}
              onClick={() => exportAs('xlsx')}
              disabled={!summary}
              loading={exporting === 'xlsx'}
            >
              Excel
            </Button>
            <Button
              leftIcon={<FileText className="h-4 w-4" />}
              onClick={() => exportAs('pdf')}
              disabled={!summary}
              loading={exporting === 'pdf'}
            >
              PDF
            </Button>
          </div>
        }
      />

      <div className="space-y-5 bg-subtle p-5">
        {loading && <Skeleton className="h-64 w-full" />}

        {!loading && !summary && (
          <EmptyState
            icon={<Landmark className="h-6 w-6" />}
            title="No realized gains"
            description="This client has not sold any shares, so there is nothing to report yet."
          />
        )}

        {!loading && report && summary && (
          <>
            {/* Data caveats sit ABOVE the figures they affect. */}
            {fundsToConfirm.length > 0 && (
              <div className="flex gap-3 rounded border border-warning/30 bg-warning-soft p-4">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" />
                <div className="text-[13px] leading-relaxed text-ink-secondary">
                  <p className="mb-0.5 font-semibold text-ink">Confirm how these funds are taxed</p>
                  <p>
                    Their category does not fix how much equity they hold, so the usual treatment is applied.
                    Check the scheme document before filing:{' '}
                    {fundsToConfirm
                      .map((i) => `${i.name} (${i.taxCategory === 'EQUITY' ? 'equity' : i.taxCategory === 'SPECIFIED_MF' ? 'debt' : 'non-equity'})`)
                      .join('; ')}
                    .
                  </p>
                </div>
              </div>
            )}
            {report.hasSyntheticAcquisitionDates && (
              <div className="flex gap-3 rounded border border-warning/30 bg-warning-soft p-4">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" />
                <div className="text-[13px] leading-relaxed text-ink-secondary">
                  <p className="mb-0.5 font-semibold text-ink">Holding periods may be unreliable</p>
                  <p>
                    Some lots carry the 1-July-2026 bulk-import date rather than a contract-note date, so
                    their short / long-term split may overstate short-term gains. Verify against contract
                    notes before filing.
                  </p>
                </div>
              </div>
            )}

            {report.unmatchedSales.length > 0 && (
              <div className="flex gap-3 rounded border border-danger/30 bg-danger-soft p-4">
                <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-danger" />
                <div className="text-[13px] leading-relaxed text-ink-secondary">
                  <p className="mb-0.5 font-semibold text-ink">
                    {report.unmatchedSales.length} sale{report.unmatchedSales.length === 1 ? '' : 's'} without a
                    recorded purchase
                  </p>
                  <p>No cost basis can be defended for these, so they are excluded from the totals below.</p>
                </div>
              </div>
            )}

            {report.fmvRequired.length > 0 && (
              <div className="rounded border border-warning/30 bg-warning-soft p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" />
                  <div className="text-[13px] leading-relaxed text-ink-secondary">
                    <p className="mb-0.5 font-semibold text-ink">31-Jan-2018 FMV needed for grandfathering</p>
                    <p>
                      These lots were acquired before 1-Feb-2018, so s.112A lets their cost be raised to the
                      fair market value on 31-Jan-2018: the highest price quoted on the exchange that day. Until
                      it is entered they are costed at actual cost, which can only overstate the gain. Enter the
                      price as quoted in 2018; later splits are adjusted for automatically.
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-2 pl-7">
                  {report.fmvRequired.map((f) => (
                    <div key={f.ticker} className="flex flex-wrap items-center gap-3">
                      <FmvEditor ticker={f.ticker} name={f.name} onSaved={reload} />
                      <span className="text-[12px] text-ink-tertiary">
                        {f.isin ?? 'ISIN not found'} · {qty(f.quantity)} shares sold
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi
                label="Realized STCG"
                value={<Signed value={summary.shortTerm.net} money={(n) => money(n, 0)} />}
                sub={`${summary.shortTerm.transactions} lots · gains ${money(summary.shortTerm.gains, 0)}`}
              />
              <Kpi
                label="Realized LTCG"
                value={<Signed value={summary.longTerm.net} money={(n) => money(n, 0)} />}
                sub={`${summary.longTerm.transactions} lots · gains ${money(summary.longTerm.gains, 0)}`}
              />
              <Kpi
                label="Intraday P&L"
                value={<Signed value={summary.intraday.net} money={(n) => money(n, 0)} />}
                sub="Speculative income, taxed at slab"
              />
              {est ? (
                <Kpi
                  label="Estimated Tax Liability"
                  value={<span className="tabular-nums">{money(est.estimatedTax, 0)}</span>}
                  sub={`After ${money(est.exemptionUsed, 0)} s.112A exemption · before surcharge & cess`}
                />
              ) : (
                <Kpi
                  label="Estimated Tax Liability"
                  value={<span className="text-ink-tertiary">Slab rate</span>}
                  sub="Foreign shares: STCG at slab, LTCG 12.5% under s.112, computed in INR on the return"
                />
              )}
            </div>

            {est && est.lines.length > 0 && (
              <div className="overflow-x-auto rounded border border-border bg-surface">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="px-4 py-2.5 text-left">Head</th>
                      <th className="px-4 py-2.5 text-left">Section</th>
                      <th className="px-4 py-2.5 text-right">Rate</th>
                      <th className="px-4 py-2.5 text-right">Gains</th>
                      <th className="px-4 py-2.5 text-right">Set-off</th>
                      <th className="px-4 py-2.5 text-right">Exemption</th>
                      <th className="px-4 py-2.5 text-right">Taxable</th>
                      <th className="px-4 py-2.5 text-right">Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {est.lines.map((l) => (
                      <tr key={`${l.head}-${l.rate}`}>
                        <td className="px-4 py-2.5 text-ink">{l.label}</td>
                        <td className="px-4 py-2.5 text-ink-secondary">{l.section}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ink-secondary">
                          {l.rate === null ? 'Slab' : `${(l.rate * 100).toFixed(2)}%`}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{money(l.gains)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{money(-l.setOff)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{money(-l.exemption)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{money(l.taxable)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                          {l.tax === null ? 'Slab' : money(l.tax)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border-strong bg-surface-2 font-semibold text-ink">
                      <td className="px-4 py-2.5" colSpan={7}>
                        Estimated tax, before surcharge and cess
                        {est.slabIncome > 0 && (
                          <span className="ml-2 font-normal text-[12px] text-ink-tertiary">
                            plus slab-rate income of {money(est.slabIncome, 0)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{money(est.estimatedTax)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Tabs tabs={views} value={view} onChange={(v) => setView(v as View)} />
              <span className="text-[12px] text-ink-tertiary">
                {taxYearLabel(summary.fiscalYear, report.market)} · {periodRange(summary.periodStart, summary.periodEnd)}
              </span>
            </div>

            {view === 'lots' && (
              <div className="overflow-x-auto rounded border border-border bg-surface">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="whitespace-nowrap px-4 py-3 text-left">Holding</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left">ISIN</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left">Buy Date</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left">Sell Date</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Qty</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Buy Price</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Sell Price</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Holding Days</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left">Type</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Realized Gain</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={10} className="px-4 py-8 text-center text-ink-tertiary">
                          Nothing sold in {taxYearLabel(summary.fiscalYear, report.market)} so far.
                        </td>
                      </tr>
                    )}
                    {rows.map((r, i) => (
                      <tr key={`${r.ticker}-${r.acquiredOn}-${r.soldOn}-${i}`} className="hover:bg-surface-2">
                        <td className="px-4 py-3" title={rowNotes(r).join('; ') || undefined}>
                          <HoldingLabel
                            symbol={r.ticker}
                            name={report.instruments[r.ticker]?.name}
                            maxWidth={260}
                            suffix={r.fromBonus ? <Gift className="h-3.5 w-3.5 shrink-0 text-brand" aria-label="Bonus issue" /> : undefined}
                          />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">
                          {report.instruments[r.ticker]?.isin ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">{fmtDay(r.acquiredOn)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">{fmtDay(r.soldOn)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-ink">{qty(r.quantity)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink">
                          {price(r.costPerShare)}
                          {r.grandfathered && (
                            <span
                              className="ml-1 rounded bg-brand-soft px-1 py-0.5 text-[10px] font-medium text-brand"
                              title={`s.112A grandfathered at the 31-Jan-2018 FMV; actual cost ${price(r.originalCostPerShare)}`}
                            >
                              §112A
                            </span>
                          )}
                          {r.fmvRequired && (
                            <FmvEditor ticker={r.ticker} onSaved={reload} compact />
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink">
                          {price(r.proceedsPerShare)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-ink-secondary">{r.holdingDays}</td>
                        <td className="px-4 py-3">
                          <Badge tone={TERM_TONE[r.term]}>{termLabel(r)}</Badge>
                          {r.deemedShortTerm && (
                            <span className="ml-1 text-[10px] text-ink-tertiary" title="Debt ETF: deemed short-term (s.50AA)">
                              50AA
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Signed value={r.gain} money={money} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {rows.length > 0 && (
                    <tfoot>
                      <tr className="border-t border-border-strong bg-surface-2 font-semibold text-ink">
                        <td className="px-4 py-3" colSpan={9}>
                          Total · {summary.total.transactions} lot{summary.total.transactions === 1 ? '' : 's'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Signed value={summary.total.net} money={money} />
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}

            {view === 'schedule112a' && s112 && (
              <div className="overflow-x-auto rounded border border-border bg-surface">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-[10.5px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="px-3 py-2.5 text-left">ISIN Code</th>
                      <th className="px-3 py-2.5 text-left">Name of the Share / Unit</th>
                      <th className="px-3 py-2.5 text-right">No. of Shares</th>
                      <th className="px-3 py-2.5 text-right">Sale Price / Share</th>
                      <th className="px-3 py-2.5 text-right">Full Value of Consideration</th>
                      <th className="px-3 py-2.5 text-right">Cost without Indexation</th>
                      <th className="px-3 py-2.5 text-right">Cost (Actual)</th>
                      <th className="px-3 py-2.5 text-right">FMV / Share 31-01-2018</th>
                      <th className="px-3 py-2.5 text-right">Total FMV</th>
                      <th className="px-3 py-2.5 text-right">Transfer Expenditure</th>
                      <th className="px-3 py-2.5 text-right">Total Deductions</th>
                      <th className="px-3 py-2.5 text-right">Balance (LTCG)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {s112.rows.length === 0 && (
                      <tr>
                        <td colSpan={12} className="px-4 py-8 text-center text-ink-tertiary">
                          No long-term gains on listed equity in this year.
                        </td>
                      </tr>
                    )}
                    {s112.rows.map((r, i) => (
                      <tr key={`${r.ticker}-${r.acquiredOn}-${i}`} className="hover:bg-surface-2">
                        <td className="whitespace-nowrap px-3 py-2.5 text-ink-secondary">{r.isin ?? '—'}</td>
                        <td className="px-3 py-2.5 text-ink">{r.name}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{qty(r.quantity)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(r.salePricePerShare)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(r.fullValueOfConsideration)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(r.costWithoutIndexation)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(r.costOfAcquisition)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {r.fmvPerShare === null ? (r.fmvRequired ? <FmvEditor ticker={r.ticker} onSaved={reload} compact /> : '') : price(r.fmvPerShare)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.totalFmv === null ? '' : price(r.totalFmv)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(r.transferExpenditure)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(r.totalDeductions)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{price(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                  {s112.rows.length > 0 && (
                    <tfoot>
                      <tr className="border-t border-border-strong bg-surface-2 font-semibold text-ink">
                        <td className="px-3 py-2.5" colSpan={2}>Total</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{qty(s112.totals.quantity)}</td>
                        <td />
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.fullValueOfConsideration)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.costWithoutIndexation)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.costOfAcquisition)}</td>
                        <td />
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.totalFmv)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.transferExpenditure)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.totalDeductions)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{price(s112.totals.balance)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}

            {view === 'open' && (
              <div className="overflow-x-auto rounded border border-border bg-surface">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="px-4 py-3 text-left">Holding</th>
                      <th className="px-4 py-3 text-left">ISIN</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-left">Buy Date</th>
                      <th className="px-4 py-3 text-right">Buy Price</th>
                      <th className="px-4 py-3 text-right">Cost of Acquisition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {report.openLots.map((l, i) => (
                      <tr key={`${l.ticker}-${l.acquiredOn}-${i}`} className="hover:bg-surface-2">
                        <td className="px-4 py-3"><HoldingLabel symbol={l.ticker} name={report.instruments[l.ticker]?.name} maxWidth={260} /></td>
                        <td className="px-4 py-3 text-ink-secondary">{report.instruments[l.ticker]?.isin ?? '—'}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{qty(l.quantity)}</td>
                        <td className="px-4 py-3 text-ink-secondary">{fmtDay(l.acquiredOn)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{price(l.unitCost)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{money(l.unitCost * l.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-[12px] leading-relaxed text-ink-tertiary">
              One row per tax lot sold, oldest first. A sale on the day of a purchase squares that purchase off
              first as intraday; the rest draws on the oldest lots.
              {india && ' Transfer expenditure is nil because the ledger books trades at quantity × rate, excluding charges.'}
            </p>
          </>
        )}
      </div>
    </Card>
  );
}

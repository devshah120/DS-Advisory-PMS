'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  FileUp,
  Info,
  Layers,
  RefreshCw,
  Scale,
  Search,
  Wrench,
} from 'lucide-react';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { useSession } from '@/components/layout/SessionContext';
import { Badge, Button, Card, CardHeader, Input, Select, StatCard, Tabs, useToast } from '@/components/ui';
import { FixDiscrepancyModal } from '@/components/reconciliation/FixDiscrepancyModal';
import { clientsApi } from '@/lib/clients.api';
import { reconciliationApi } from '@/lib/reconciliation.api';
import { snapshotStatement, zerodhaApi, zerodhaError } from '@/lib/zerodha.api';
import { ACCEPTED_STATEMENT_TYPES, readStatementFile, type StatementFile } from '@/lib/statementFile';
import { downloadReconciliationPdf, downloadReconciliationWorkbook } from '@/lib/reconciliationExport';
import { cn, formatCurrency, formatSignedCurrency } from '@/lib/utils';
import {
  FIELD_LABEL,
  QTY_TOLERANCE,
  STATUS_LABEL,
  autoMapColumns,
  buildStatementHoldings,
  reconcile,
  type ColumnMapping,
  type ReconciliationReport,
  type ReconciliationRow,
  type ReconciliationStatus,
  type StatementField,
} from '@/services/reconciliationEngine';
import type { Client } from '@/types';

type Filter = 'all' | 'discrepancies' | ReconciliationStatus;

const STATUS_TONE: Record<ReconciliationStatus, 'success' | 'warning' | 'info' | 'danger'> = {
  MATCHED: 'success',
  QTY_MISMATCH: 'warning',
  MISSING_IN_GGC: 'info',
  MISSING_IN_DEMAT: 'danger',
};

const MATCH_CAPTION: Record<NonNullable<ReconciliationRow['matchedBy']>, string> = {
  ISIN: 'Matched by ISIN',
  ISIN_SYMBOL: 'ISIN resolved to symbol',
  TICKER: 'Matched by symbol',
};

const FIELDS: StatementField[] = ['isin', 'symbol', 'name', 'quantity', 'avgPrice', 'price'];

/** A column that may hold pledged, lock-in or earmarked balances. */
const ADDON_HEADER = /pledg|lock|earmark|margin|loan|blocked|remat|safekeep|lent/i;

/** Today in the viewer's own calendar, as the date input expects it. */
function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const fmtQty = (n: number, signed = false) => {
  if (Math.abs(n) < 1e-9) return '0';
  const abs = Math.abs(n);
  const body =
    Math.abs(abs - Math.round(abs)) < 1e-9
      ? Math.round(abs).toLocaleString('en-IN')
      : abs.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return n < 0 ? `-${body}` : signed ? `+${body}` : body;
};

export default function ReconciliationPage() {
  const { market, ready } = useMarket();
  const { role } = useSession();
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState(todayLocal);
  const [statement, setStatement] = useState<StatementFile | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [reading, setReading] = useState(false);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<ReconciliationReport | null>(null);
  const [filter, setFilter] = useState<Filter>('discrepancies');
  const [query, setQuery] = useState('');
  const [fixRow, setFixRow] = useState<ReconciliationRow | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);

  const canFix = role !== 'viewer';

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    clientsApi
      .list({ limit: 500, market })
      .then((list) => {
        if (cancelled) return;
        const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name));
        setClients(sorted);
        setClientId((cur) => (sorted.some((c) => c.id === cur) ? cur : ''));
      })
      .catch(() => toast({ tone: 'error', title: 'Could not load clients' }));
    return () => {
      cancelled = true;
    };
  }, [market, ready, toast]);

  // Opened from Broker API Sync: the last reading stands in for the uploaded file.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('client');
    if (!ready || !id || params.get('source') !== 'zerodha') return;
    let cancelled = false;
    zerodhaApi
      .detail(id)
      .then((d) => {
        const read = snapshotStatement(d);
        if (cancelled || !read) return;
        setClientId(id);
        setDate(d.snapshot!.asOf);
        setStatement(read);
        setMapping(autoMapColumns(read.table.headers));
      })
      .catch((err) => toast({ tone: 'error', title: 'Could not load the Zerodha holdings', description: zerodhaError(err) }));
    return () => {
      cancelled = true;
    };
  }, [ready, toast]);

  // A report belongs to one client, date, statement and mapping. Change any and it is stale.
  useEffect(() => {
    setReport(null);
  }, [clientId, date, statement, mapping, market]);

  const parsed = useMemo(
    () => (statement && mapping ? buildStatementHoldings(statement.table, mapping) : null),
    [statement, mapping],
  );

  const mappingProblem = useMemo(() => {
    if (!mapping) return null;
    if (mapping.quantity === null) return 'Choose the column that holds the quantity.';
    if (mapping.isin === null && mapping.symbol === null) return 'Choose an ISIN or a symbol column to match on.';
    if (parsed && parsed.holdings.length === 0) return 'No holdings could be read with this mapping.';
    return null;
  }, [mapping, parsed]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    try {
      const read = await readStatementFile(file);
      setStatement(read);
      setMapping(autoMapColumns(read.table.headers));
    } catch (err: any) {
      toast({ tone: 'error', title: 'Could not read the statement', description: String(err?.message ?? err) });
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  const run = useCallback(async () => {
    if (!clientId || !parsed || parsed.holdings.length === 0) return;
    setRunning(true);
    try {
      const isins = [...new Set(parsed.holdings.map((h) => h.isin).filter((x): x is string => !!x))];
      const symbols = [...new Set(parsed.holdings.map((h) => h.ticker).filter((x): x is string => !!x))];
      const ctx = await reconciliationApi.context(clientId, { date, isins, symbols });
      setReport(reconcile(ctx, parsed.holdings));
    } catch (err: any) {
      const raw = err?.response?.data?.message ?? err?.message ?? 'Reconciliation failed';
      toast({ tone: 'error', title: 'Reconciliation failed', description: Array.isArray(raw) ? raw.join(' ') : String(raw) });
    } finally {
      setRunning(false);
    }
  }, [clientId, parsed, date, toast]);

  async function exportAs(kind: 'pdf' | 'xlsx') {
    if (!report || !statement) return;
    setExporting(kind);
    const meta = { statementName: statement.fileName, sheetName: statement.sheetName };
    try {
      if (kind === 'pdf') await downloadReconciliationPdf(report, meta);
      else await downloadReconciliationWorkbook(report, meta);
    } catch (err: any) {
      toast({ tone: 'error', title: 'Export failed', description: String(err?.message ?? err) });
    } finally {
      setExporting(null);
    }
  }

  usePageHeading({
    title: 'Reconcile Holdings',
    subtitle: 'Orbit360 holdings against a broker or demat statement',
    actions: (
      <>
        <Button
          variant="outline"
          leftIcon={<FileDown className="h-4 w-4" />}
          disabled={!report}
          loading={exporting === 'pdf'}
          onClick={() => exportAs('pdf')}
        >
          PDF
        </Button>
        <Button
          variant="outline"
          leftIcon={<FileSpreadsheet className="h-4 w-4" />}
          disabled={!report}
          loading={exporting === 'xlsx'}
          onClick={() => exportAs('xlsx')}
        >
          Excel
        </Button>
      </>
    ),
  });

  const visibleRows = useMemo(() => {
    if (!report) return [];
    const q = query.trim().toLowerCase();
    return report.rows.filter((r) => {
      if (filter === 'discrepancies' && r.status === 'MATCHED') return false;
      if (filter !== 'all' && filter !== 'discrepancies' && r.status !== filter) return false;
      if (!q) return true;
      return [r.displaySymbol, r.isin ?? '', r.company, r.symbol ?? ''].some((s) => s.toLowerCase().includes(q));
    });
  }, [report, filter, query]);

  const isCurrent = report?.asOfDate === todayLocal();
  const drifted = useMemo(
    () =>
      report && isCurrent
        ? report.rows.filter((r) => r.symbol && Math.abs(r.storedQty - r.ggcQty) >= QTY_TOLERANCE)
        : [],
    [report, isCurrent],
  );

  const currency = report?.currency ?? (market === 'INDIA' ? 'INR' : 'USD');
  const s = report?.summary;
  const addonCandidates = statement
    ? statement.table.headers
        .map((h, i) => ({ h, i }))
        .filter(({ h, i }) => ADDON_HEADER.test(h) && i !== mapping?.quantity)
    : [];

  return (
    <div className="space-y-5">
      {/* ── Setup ─────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader
          title="Statement"
          subtitle="Holdings export from Zerodha, HDFC Sec, ICICI Direct, Angel One, an NSDL/CDSL eCAS, IBKR, Vested or Schwab. Read in your browser; only ISINs and symbols are sent."
        />
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1.2fr_0.8fr_1.4fr_auto] md:items-end">
          <Select label="Client" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
            <option value="">Select a client…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.accountNumber ? ` · ${c.broker} ${c.accountNumber}` : ''}
              </option>
            ))}
          </Select>
          <Input
            label="Reconciliation Date"
            type="date"
            value={date}
            max={todayLocal()}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-ink">Holdings File</span>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_STATEMENT_TYPES}
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFile(e.dataTransfer.files?.[0]);
              }}
              className="flex h-10 w-full items-center gap-2 rounded-[10px] border border-dashed border-border-strong bg-surface-2 px-3.5 text-left text-sm text-ink-secondary transition-colors hover:border-brand hover:text-ink"
            >
              <FileUp className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {reading ? 'Reading…' : statement ? statement.fileName : 'Choose or drop a .csv, .xlsx or .xls'}
              </span>
            </button>
          </div>
          <Button
            leftIcon={report ? <RefreshCw className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
            onClick={run}
            loading={running}
            disabled={!clientId || !parsed || !!mappingProblem || !date}
          >
            {report ? 'Re-run' : 'Reconcile'}
          </Button>
        </div>
      </Card>

      {/* ── Column mapping ────────────────────────────────────────────── */}
      {statement && mapping && (
        <Card>
          <CardHeader
            title="Column Mapping"
            subtitle={
              <>
                {statement.table.detected ? 'Detected' : 'Could not recognise'} the header on line{' '}
                {statement.table.headerLine}
                {statement.sheetName ? ` of sheet "${statement.sheetName}"` : ''}
                {statement.table.section ? ` (IBKR section "${statement.table.section}")` : ''}.{' '}
                {parsed ? `${parsed.holdings.length} holdings read` : ''}
                {parsed && parsed.skipped ? `, ${parsed.skipped} total/cash/zero lines skipped` : ''}.
              </>
            }
          />
          {!statement.table.detected && (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-warning">
              <AlertTriangle className="h-4 w-4" /> This format is not recognised. Map the columns below.
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {FIELDS.map((field) => (
              <Select
                key={field}
                label={FIELD_LABEL[field]}
                required={field === 'quantity'}
                value={mapping[field] === null ? '' : String(mapping[field])}
                onChange={(e) =>
                  setMapping({ ...mapping, [field]: e.target.value === '' ? null : Number(e.target.value) })
                }
              >
                <option value="">Not in file</option>
                {statement.table.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h}
                  </option>
                ))}
              </Select>
            ))}
          </div>

          {addonCandidates.length > 0 && (
            <div className="mt-4">
              <p className="text-[13px] font-medium text-ink">Also add to quantity</p>
              <p className="text-xs text-ink-secondary">
                Pledged, lock-in and earmarked shares are still in the demat. Tick these when the quantity column is
                a free balance only.
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {addonCandidates.map(({ h, i }) => (
                  <label key={i} className="flex items-center gap-1.5 text-[13px] text-ink">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#1B365D]"
                      checked={mapping.addQuantity.includes(i)}
                      onChange={(e) =>
                        setMapping({
                          ...mapping,
                          addQuantity: e.target.checked
                            ? [...mapping.addQuantity, i]
                            : mapping.addQuantity.filter((x) => x !== i),
                        })
                      }
                    />
                    {h}
                  </label>
                ))}
              </div>
            </div>
          )}

          {mappingProblem && (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-danger">
              <AlertTriangle className="h-4 w-4" /> {mappingProblem}
            </p>
          )}
          {parsed && parsed.unreadable.length > 0 && (
            <p className="mt-2 text-xs text-ink-secondary">
              No readable quantity on line{parsed.unreadable.length > 1 ? 's' : ''}{' '}
              {parsed.unreadable.slice(0, 12).join(', ')}
              {parsed.unreadable.length > 12 ? ` and ${parsed.unreadable.length - 12} more` : ''}. Those lines are
              left out.
            </p>
          )}

          {parsed && parsed.holdings.length > 0 && !report && (
            <div className="mt-4 overflow-x-auto rounded-[10px] border border-border">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                    <th className="px-3 py-2">ISIN</th>
                    <th className="px-3 py-2">Symbol</th>
                    <th className="px-3 py-2">Security</th>
                    <th className="px-3 py-2 text-right">Quantity</th>
                    <th className="px-3 py-2 text-right">Avg Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {parsed.holdings.slice(0, 5).map((h) => (
                    <tr key={h.key}>
                      <td className="px-3 py-2 font-mono text-xs">{h.isin ?? '—'}</td>
                      <td className="px-3 py-2">{h.ticker ?? '—'}</td>
                      <td className="max-w-[280px] truncate px-3 py-2 text-ink-secondary">{h.name ?? '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmtQty(h.quantity)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {h.avgPrice !== null ? formatCurrency(h.avgPrice, currency) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsed.holdings.length > 5 && (
                <p className="border-t border-border px-3 py-2 text-xs text-ink-tertiary">
                  Preview of the first 5 of {parsed.holdings.length}.
                </p>
              )}
            </div>
          )}
        </Card>
      )}

      {/* ── Results ───────────────────────────────────────────────────── */}
      {report && s && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              index={0}
              label="Total Securities Checked"
              value={s.total}
              format={(n) => Math.round(n).toLocaleString('en-IN')}
              icon={<Layers className="h-4 w-4" />}
              accent="neutral"
              sublabel={`As of ${report.asOfDate}`}
            />
            <StatCard
              index={1}
              label="Matched"
              value={s.matched}
              format={(n) => Math.round(n).toLocaleString('en-IN')}
              icon={<CheckCircle2 className="h-4 w-4" />}
              accent="brand"
              sublabel={s.total ? `${((s.matched / s.total) * 100).toFixed(2)}% of securities` : undefined}
            />
            <StatCard
              index={2}
              label="Discrepancies"
              value={s.discrepancies}
              format={(n) => Math.round(n).toLocaleString('en-IN')}
              icon={<AlertTriangle className="h-4 w-4" />}
              accent={s.discrepancies ? 'warning' : 'neutral'}
              sublabel={`${s.byStatus.QTY_MISMATCH} qty · ${s.byStatus.MISSING_IN_GGC} not in Orbit360 · ${s.byStatus.MISSING_IN_DEMAT} not in demat`}
            />
            <StatCard
              index={3}
              label="Net Unreconciled Value"
              value={s.netUnreconciledValue}
              format={(n) => formatCurrency(n, currency)}
              icon={<Scale className="h-4 w-4" />}
              accent="neutral"
              sublabel={`Gross ${formatCurrency(s.grossUnreconciledValue, currency)}${
                s.unpriced ? ` · ${s.unpriced} unpriced` : ''
              }`}
            />
          </div>

          {drifted.length > 0 && (
            <div className="flex gap-2 rounded-[12px] border border-warning/40 bg-warning-soft p-3 text-[13px] text-ink">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p>
                For {drifted.length} securit{drifted.length === 1 ? 'y' : 'ies'} the Holdings page shows a different
                quantity from the transaction ledger, which this reconciliation replays:{' '}
                {drifted
                  .slice(0, 6)
                  .map((r) => `${r.displaySymbol} (ledger ${fmtQty(r.ggcQty)}, Holdings ${fmtQty(r.storedQty)})`)
                  .join(', ')}
                {drifted.length > 6 ? '…' : ''}. A fix moves both by the same amount, so that gap remains after the fix.
              </p>
            </div>
          )}

          <Card padding="none" className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
              <Tabs
                value={filter}
                onChange={(v) => setFilter(v as Filter)}
                tabs={[
                  { value: 'discrepancies', label: 'Discrepancies', count: s.discrepancies },
                  { value: 'all', label: 'All', count: s.total },
                  { value: 'MATCHED', label: STATUS_LABEL.MATCHED, count: s.byStatus.MATCHED },
                  { value: 'QTY_MISMATCH', label: STATUS_LABEL.QTY_MISMATCH, count: s.byStatus.QTY_MISMATCH },
                  { value: 'MISSING_IN_GGC', label: STATUS_LABEL.MISSING_IN_GGC, count: s.byStatus.MISSING_IN_GGC },
                  {
                    value: 'MISSING_IN_DEMAT',
                    label: STATUS_LABEL.MISSING_IN_DEMAT,
                    count: s.byStatus.MISSING_IN_DEMAT,
                  },
                ]}
              />
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search symbol, ISIN or name"
                  className="h-9 w-full rounded-[10px] border border-border bg-surface-2 pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                    <th className="whitespace-nowrap px-4 py-3 text-left">Symbol / ISIN</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Orbit360 Qty</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Demat Qty</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Difference</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Market Value Impact</th>
                    <th className="whitespace-nowrap px-4 py-3 text-left">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[13px] text-ink-secondary">
                        {filter === 'discrepancies' && !query
                          ? 'No discrepancies. Every security agrees with the statement.'
                          : 'No securities match this filter.'}
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((r) => (
                      <ResultRow
                        key={r.id}
                        row={r}
                        currency={currency}
                        showDrift={isCurrent}
                        canFix={canFix}
                        onFix={() => setFixRow(r)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <p className="flex items-start gap-1.5 text-xs text-ink-tertiary">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Orbit360 quantities are the transaction ledger replayed to the close of {report.asOfDate}. Value impact is
            the difference times Orbit360&apos;s close for that date, or the live quote for a security Orbit360 does not
            hold. Matching is by ISIN first, then by symbol with .NS, .BO and -EQ style suffixes removed.
          </p>
        </>
      )}

      <FixDiscrepancyModal
        row={fixRow}
        clientId={clientId}
        currency={currency}
        asOfDate={report?.asOfDate ?? date}
        onClose={() => setFixRow(null)}
        onFixed={run}
      />
    </div>
  );
}

function ResultRow({
  row: r,
  currency,
  showDrift,
  canFix,
  onFix,
}: {
  row: ReconciliationRow;
  currency: string;
  showDrift: boolean;
  canFix: boolean;
  onFix: () => void;
}) {
  const drift = showDrift && r.symbol && Math.abs(r.storedQty - r.ggcQty) >= QTY_TOLERANCE;
  const priceTitle =
    r.price === null
      ? 'No price available'
      : `${formatCurrency(r.price, currency)} per share: ${
          r.priceSource === 'LIVE' ? 'live quote' : r.priceSource === 'STATEMENT' ? 'statement price' : 'Orbit360 close'
        }`;

  return (
    <tr className="text-[13px] transition-colors hover:bg-surface-2/60">
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-ink">{r.displaySymbol}</span>
          {r.isMutualFund && (
            <Badge tone="neutral" title="Mutual fund">
              MF
            </Badge>
          )}
          {drift && (
            <span title={`The Holdings page shows ${fmtQty(r.storedQty)}; the ledger replays to ${fmtQty(r.ggcQty)}`}>
              <AlertTriangle className="h-3.5 w-3.5 text-warning" />
            </span>
          )}
        </div>
        <div className="mt-0.5 max-w-[320px] truncate text-xs text-ink-secondary" title={r.company}>
          {r.isin && <span className="font-mono">{r.isin}</span>}
          {r.isin && r.company ? ' · ' : ''}
          {r.company}
        </div>
        {r.matchedBy && r.matchedBy !== 'ISIN' && (
          <div className="text-[11px] text-ink-tertiary">{MATCH_CAPTION[r.matchedBy]}</div>
        )}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{fmtQty(r.ggcQty)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{fmtQty(r.dematQty)}</td>
      <td
        className={cn(
          'px-4 py-3 text-right font-medium tabular-nums',
          r.status === 'MATCHED' ? 'text-ink-tertiary' : 'text-ink',
        )}
      >
        {r.status === 'MATCHED' ? '0' : fmtQty(r.diff, true)}
      </td>
      <td className="px-4 py-3 text-right tabular-nums" title={priceTitle}>
        {r.status === 'MATCHED' ? (
          <span className="text-ink-tertiary">—</span>
        ) : r.valueImpact === null ? (
          <span className="text-ink-tertiary">No price</span>
        ) : (
          formatSignedCurrency(r.valueImpact, currency)
        )}
      </td>
      <td className="px-4 py-3">
        <Badge tone={STATUS_TONE[r.status]} dot>
          {STATUS_LABEL[r.status]}
        </Badge>
      </td>
      <td className="px-4 py-3 text-right">
        {r.status !== 'MATCHED' && canFix && (
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Wrench className="h-3.5 w-3.5" />}
            onClick={onFix}
            disabled={r.isMutualFund}
            title={r.isMutualFund ? 'Book mutual funds with the statement import on the Holdings page' : undefined}
          >
            Fix
          </Button>
        )}
      </td>
    </tr>
  );
}

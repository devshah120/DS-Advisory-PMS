'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Info,
  MinusCircle,
  RefreshCw,
  Search,
  Upload,
  XCircle,
} from 'lucide-react';
import type { BulkImportSummary } from '@/lib/holdings.api';
import {
  mutualFundsApi,
  type ColumnMapping,
  type ImportMode,
  type MfField,
  type MfPreview,
  type MfPreviewRow,
  type SchemeOption,
} from '@/lib/mutual-funds.api';
import { Client } from '@/types';
import { Modal, Button, Input, Select, Badge, useToast } from '@/components/ui';
import { DEFAULT_INCEPTION_ISO } from '@/lib/custom-range';
import { formatCurrency, cn } from '@/lib/utils';

/** What the reviewer has decided about one statement row. */
interface RowChoice {
  include: boolean;
  isin: string | null;
  resolvedName: string | null;
  /** The reviewer picked the scheme by hand: the resolution issue is settled. */
  picked: boolean;
}

const PASSWORD_ERROR = /password/i;
/** The issues the server raises about scheme resolution, settled by a pick. */
const RESOLUTION_ISSUE = /confirm the scheme|pick the scheme/i;
const BOOKABLE = new Set<MfPreviewRow['side']>(['BUY', 'SELL', 'DIVIDEND', 'REINVEST']);

const SIDE_LABEL: Record<MfPreviewRow['side'], string> = {
  BUY: 'Purchase',
  SELL: 'Redemption',
  DIVIDEND: 'Dividend',
  REINVEST: 'Reinvest',
  CHARGE: 'Charge',
  REVERSAL: 'Reversal',
  IGNORE: 'Not booked',
};
const SIDE_TONE: Record<MfPreviewRow['side'], 'success' | 'danger' | 'brand' | 'neutral'> = {
  BUY: 'success',
  SELL: 'danger',
  DIVIDEND: 'brand',
  REINVEST: 'success',
  CHARGE: 'neutral',
  REVERSAL: 'neutral',
  IGNORE: 'neutral',
};
const TIER_LABEL: Record<MfPreview['tier'], string> = {
  cas: 'Consolidated Account Statement',
  'pdf-tables': 'PDF table',
  table: 'Spreadsheet',
};

function fmtDate(iso: string | null): string {
  return iso ? iso.split('-').reverse().join('-') : '—';
}

function fmtUnits(n: number | null): string {
  return n === null ? '—' : n.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

/**
 * Import mutual funds from any statement: a CAMS / KFintech / NSDL / CDSL CAS,
 * any other PDF with a holdings or transaction table, or a CSV / Excel export.
 *
 * Pick → review → done, like the contract-note import. The server reads the
 * file, resolves every row to an AMFI scheme and returns it; nothing is stored
 * between calls, so a remap or a mode change re-sends the same file. Only the
 * reviewed rows are posted back, and the server skips any already on the
 * ledger.
 */
export function MutualFundImportModal({
  isOpen,
  onClose,
  clients,
  onImported,
}: {
  isOpen: boolean;
  onClose: () => void;
  clients: Pick<Client, 'id' | 'name' | 'market' | 'broker' | 'accountNumber'>[];
  onImported: () => void | Promise<void>;
}) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [clientId, setClientId] = useState('');
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState<MfPreview | null>(null);
  const [choices, setChoices] = useState<Map<number, RowChoice>>(new Map());
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [asOf, setAsOf] = useState('');
  const [includeCharges, setIncludeCharges] = useState(true);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<BulkImportSummary | null>(null);

  // Mutual funds here are Indian schemes priced off AMFI; only an India book holds them.
  const indianClients = useMemo(
    () => clients.filter((c) => c.market === 'INDIA').sort((a, b) => a.name.localeCompare(b.name)),
    [clients],
  );

  function reset() {
    setFile(null);
    setPassword('');
    setNeedsPassword(false);
    setPreview(null);
    setChoices(new Map());
    setMapping(null);
    setAsOf('');
    setIncludeCharges(true);
    setResult(null);
  }

  function close() {
    if (reading || importing) return;
    reset();
    setClientId('');
    onClose();
  }

  async function read(opts: { mapping?: ColumnMapping; mode?: ImportMode; clientId?: string } = {}) {
    if (!file) return;
    setReading(true);
    try {
      const p = await mutualFundsApi.preview(file, {
        password: password || undefined,
        mapping: opts.mapping,
        mode: opts.mode,
        clientId: (opts.clientId ?? clientId) || undefined,
      });
      // Schemes picked by hand survive a re-read (a client chosen, a mode
      // switched, a remap): they are keyed by the name the statement uses.
      const picks = new Map<string, { isin: string; resolvedName: string | null }>();
      for (const r of preview?.rows ?? []) {
        const c = choices.get(r.line);
        if (c?.picked && c.isin) picks.set(r.schemeName, { isin: c.isin, resolvedName: c.resolvedName });
      }
      setPreview(p);
      setChoices(
        new Map(
          p.rows.map((r): [number, RowChoice] => {
            const pick = picks.get(r.schemeName);
            if (pick && BOOKABLE.has(r.side)) {
              const settled = r.issues.filter((i) => !RESOLUTION_ISSUE.test(i));
              return [r.line, { ...pick, picked: true, include: settled.length === 0 && !r.duplicate }];
            }
            return [
              r.line,
              { include: r.include && BOOKABLE.has(r.side), isin: r.isin, resolvedName: r.resolvedName, picked: false },
            ];
          }),
        ),
      );
      setMapping(p.table?.mapping ?? null);
      setAsOf((cur) => cur || p.suggestedAsOfDate || '');
      setNeedsPassword(false);
    } catch (err: any) {
      const message = String(err?.response?.data?.message ?? err?.message ?? 'Could not read the statement');
      if (PASSWORD_ERROR.test(message)) setNeedsPassword(true);
      toast({ tone: 'error', title: 'Could not read the statement', description: message });
    } finally {
      setReading(false);
    }
  }

  const rows = preview?.rows ?? [];
  const mode: ImportMode = preview?.mode ?? 'transactions';

  /** The issues still open on a row once the reviewer's pick is applied. */
  function openIssues(r: MfPreviewRow): string[] {
    const c = choices.get(r.line);
    return c?.picked ? r.issues.filter((i) => !RESOLUTION_ISSUE.test(i)) : r.issues;
  }

  /** The date a row books on: its own, or the statement's as-of date for a snapshot. */
  function bookingDate(r: MfPreviewRow): string | null {
    return r.date ?? (mode === 'holdings' && asOf ? asOf : null);
  }

  function bookable(r: MfPreviewRow): boolean {
    const c = choices.get(r.line);
    if (!c?.isin || !BOOKABLE.has(r.side) || r.duplicate) return false;
    if (openIssues(r).some((i) => !/^No date$/.test(i))) return false;
    if (!bookingDate(r)) return false;
    if (r.side === 'DIVIDEND') return (r.amount ?? 0) > 0;
    return (r.units ?? 0) > 0 && r.amount !== null && r.amount >= 0;
  }

  const selected = rows.filter((r) => choices.get(r.line)?.include && bookable(r));
  const readyCount = rows.filter(bookable).length;
  const unresolved = rows.filter(
    (r) => BOOKABLE.has(r.side) && !r.duplicate && !choices.get(r.line)?.isin,
  ).length;
  const missingAsOf = mode === 'holdings' && !asOf && rows.some((r) => !r.date);
  // A snapshot books each fund at its original cost. Dated after the 30-June
  // baseline, everything the fund earned since it was bought would be measured
  // as performance from that day on; dated on the baseline, the book opens on
  // the fund's 30-June NAV instead.
  const lateSnapshot = mode === 'holdings' && asOf > DEFAULT_INCEPTION_ISO && rows.some((r) => !r.date);
  const futureAsOf = !!asOf && asOf > new Date().toISOString().slice(0, 10);

  const totals = useMemo(() => {
    let invest = 0;
    let redeem = 0;
    let dividends = 0;
    for (const r of selected) {
      const amt = r.amount ?? 0;
      if (r.side === 'SELL') redeem += amt;
      else if (r.side === 'DIVIDEND') dividends += amt;
      else invest += amt;
    }
    return { invest, redeem, dividends };
  }, [selected]);

  function setInclude(line: number, include: boolean) {
    setChoices((m) => {
      const next = new Map(m);
      const c = next.get(line);
      if (c) next.set(line, { ...c, include });
      return next;
    });
  }

  /**
   * Resolve a scheme by hand. A statement repeats one fund across many rows
   * (every SIP instalment), so the pick applies to every row read under the
   * same scheme name.
   */
  function pickScheme(row: MfPreviewRow, scheme: SchemeOption) {
    setChoices((m) => {
      const next = new Map(m);
      for (const r of rows) {
        if (r.schemeName !== row.schemeName) continue;
        const c = next.get(r.line);
        if (!c) continue;
        const settled = r.issues.filter((i) => !RESOLUTION_ISSUE.test(i));
        next.set(r.line, {
          isin: scheme.isin,
          resolvedName: scheme.name,
          picked: true,
          include: settled.length === 0 && BOOKABLE.has(r.side) && !r.duplicate,
        });
      }
      return next;
    });
  }

  async function commit() {
    if (!clientId || selected.length === 0 || missingAsOf || futureAsOf) return;
    setImporting(true);
    try {
      const summary = await mutualFundsApi.commit({
        clientId,
        mode,
        includeCharges,
        rows: selected.map((r) => ({
          line: r.line,
          side: r.side as 'BUY' | 'SELL' | 'DIVIDEND' | 'REINVEST',
          isin: choices.get(r.line)!.isin!,
          date: bookingDate(r)!,
          units: r.units ?? 0,
          amount: r.amount ?? 0,
          charges: r.charges,
          folio: r.folio,
          seq: r.seq,
        })),
      });
      setResult(summary);
      await onImported();
      const skipped = summary.skipped ?? 0;
      if (summary.failed === 0) {
        toast({
          tone: 'success',
          title: 'Mutual funds imported',
          description:
            `${summary.imported} row${summary.imported === 1 ? '' : 's'} booked` +
            (skipped ? ` · ${skipped} already on the ledger` : ''),
        });
      } else {
        toast({
          tone: summary.imported > 0 ? 'warning' : 'error',
          title: 'Import finished with issues',
          description: `${summary.imported} booked · ${summary.failed} failed · ${skipped} skipped`,
        });
      }
    } catch (err: any) {
      const message = err?.response?.data?.message ?? err?.message ?? 'Import failed';
      toast({
        tone: 'error',
        title: 'Import failed',
        description: Array.isArray(message) ? message.join(', ') : String(message),
      });
    } finally {
      setImporting(false);
    }
  }

  const currency = 'INR';
  const step: 'pick' | 'review' | 'done' = result ? 'done' : preview ? 'review' : 'pick';
  const sheetLike = file && /\.(csv|txt|xlsx|xls|xlsm|ods)$/i.test(file.name);

  const footer =
    step === 'pick' ? (
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" onClick={close} disabled={reading}>
          Cancel
        </Button>
        <Button
          leftIcon={<FileText className="h-4 w-4" />}
          onClick={() => read()}
          disabled={!file || reading}
          loading={reading}
        >
          {reading ? 'Reading…' : 'Read statement'}
        </Button>
      </div>
    ) : step === 'review' ? (
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={reset} disabled={importing || reading}>
          Choose another file
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={close} disabled={importing || reading}>
            Cancel
          </Button>
          <Button
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={commit}
            disabled={!clientId || selected.length === 0 || missingAsOf || futureAsOf || importing || reading}
            loading={importing}
          >
            {importing ? 'Importing…' : `Import ${selected.length} row${selected.length === 1 ? '' : 's'}`}
          </Button>
        </div>
      </div>
    ) : (
      <div className="flex items-center justify-end">
        <Button onClick={close}>Close</Button>
      </div>
    );

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Import Mutual Funds"
      description="Upload a CAS from CAMS, KFintech, NSDL or CDSL, any PDF with a fund table, or a CSV / Excel export. Every scheme is matched to AMFI and shown for review before anything is booked. The file is read in memory and never stored."
      size={step === 'pick' ? 'lg' : '2xl'}
      footer={footer}
    >
      {step === 'pick' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-[12px] border border-dashed border-border bg-surface-2 px-4 py-5 text-left transition-colors hover:border-brand hover:bg-surface-3"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-surface-3 text-ink-secondary">
              {sheetLike ? <FileSpreadsheet className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{file ? file.name : 'Choose a statement'}</p>
              <p className="text-xs text-ink-tertiary">
                {file
                  ? `${(file.size / 1024).toFixed(1)} KB · click to replace`
                  : 'PDF (CAS or any fund statement), CSV or Excel'}
              </p>
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.csv,.txt,.xlsx,.xls,.xlsm,.ods,application/pdf,text/csv"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setNeedsPassword(false);
              setPassword('');
              e.target.value = '';
            }}
          />
          <Select
            label="Client"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            helper="Optional now — choosing the client first flags rows already on their ledger."
          >
            <option value="">Choose later…</option>
            {indianClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.broker} · {c.accountNumber}
              </option>
            ))}
          </Select>
          {needsPassword && (
            <Input
              label="PDF password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helper="A CAS is locked with the investor's PAN (in capitals); RTA statements sometimes use the PAN or date of birth."
            />
          )}
        </div>
      )}

      {step === 'review' && preview && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
            <Badge tone="brand">{preview.source ?? TIER_LABEL[preview.tier]}</Badge>
            {preview.investorName && <Badge>{preview.investorName}</Badge>}
            {preview.statementPeriod?.from && (
              <Badge>
                {fmtDate(preview.statementPeriod.from)}
                {preview.statementPeriod.to ? ` → ${fmtDate(preview.statementPeriod.to)}` : ''}
              </Badge>
            )}
            <span>
              {rows.length} row{rows.length === 1 ? '' : 's'} read · {readyCount} ready to book
              {unresolved > 0 && <> · {unresolved} need a scheme</>}
            </span>
          </div>

          {preview.warnings.length > 0 && (
            <div className="rounded-[12px] border border-warning/30 bg-warning/5 px-3 py-2.5 text-xs text-ink-secondary">
              <ul className="space-y-1">
                {preview.warnings.map((w) => (
                  <li key={w} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" /> {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.table && mapping && (
            <MappingPanel
              table={preview.table}
              mapping={mapping}
              onChange={setMapping}
              busy={reading}
              onApply={() => read({ mapping, mode })}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label="Client"
              required
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value);
                // Re-read so rows already on this client's ledger are flagged.
                if (e.target.value) read({ mapping: mapping ?? undefined, mode, clientId: e.target.value });
              }}
              disabled={reading}
            >
              <option value="">Select a client…</option>
              {indianClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.accountNumber}
                </option>
              ))}
            </Select>
            <Select
              label="Statement holds"
              value={mode}
              onChange={(e) => read({ mapping: mapping ?? undefined, mode: e.target.value as ImportMode })}
              disabled={reading}
              helper={
                mode === 'holdings'
                  ? 'Each fund is booked as one purchase at its invested cost.'
                  : 'Every purchase, redemption and dividend is booked.'
              }
            >
              <option value="transactions">Transactions</option>
              <option value="holdings">Holdings snapshot</option>
            </Select>
            {mode === 'holdings' ? (
              <Input
                label="As-of date"
                type="date"
                value={asOf}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setAsOf(e.target.value)}
                required={rows.some((r) => !r.date)}
                error={futureAsOf ? 'Cannot be in the future' : undefined}
                helper={
                  preview.needsAsOfDate
                    ? preview.suggestedAsOfDate
                      ? asOf === preview.suggestedAsOfDate
                        ? 'Read from the statement — confirm it.'
                        : `The statement is dated ${fmtDate(preview.suggestedAsOfDate)}.`
                      : 'The statement has no date: the day these holdings were valued.'
                    : 'Rows carry their own dates.'
                }
              />
            ) : (
              <label className="flex cursor-pointer items-start gap-3 self-end rounded-[10px] border border-border p-3 transition-colors hover:bg-surface-2">
                <input
                  type="checkbox"
                  checked={includeCharges}
                  onChange={(e) => setIncludeCharges(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-brand focus:ring-brand/25"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-ink">Add stamp duty &amp; STT to cost</span>
                  <span className="block text-xs text-ink-tertiary">Folded into the same-day transaction.</span>
                </span>
              </label>
            )}
          </div>

          {lateSnapshot && !futureAsOf && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-warning/30 bg-warning/5 px-3 py-2.5 text-xs text-ink-secondary">
              <span className="flex min-w-0 flex-1 items-start gap-1.5">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                <span>
                  These funds will be booked as bought on {fmtDate(asOf)} at their original cost, so all the gain since
                  purchase will count as return from that day. If they were already held on{' '}
                  {fmtDate(DEFAULT_INCEPTION_ISO)}, date them then and performance starts from that day&apos;s NAV.
                </span>
              </span>
              <Button size="sm" variant="outline" onClick={() => setAsOf(DEFAULT_INCEPTION_ISO)}>
                Use {fmtDate(DEFAULT_INCEPTION_ISO)}
              </Button>
            </div>
          )}

          <div className={cn('max-h-[24rem] overflow-auto rounded-[12px] border border-border', reading && 'opacity-60')}>
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-surface-2 text-xs text-ink-tertiary">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">
                    <input
                      type="checkbox"
                      aria-label="Select all ready rows"
                      checked={readyCount > 0 && selected.length === readyCount}
                      onChange={(e) =>
                        setChoices((m) => {
                          const next = new Map(m);
                          for (const r of rows) {
                            const c = next.get(r.line);
                            if (c && bookable(r)) next.set(r.line, { ...c, include: e.target.checked });
                          }
                          return next;
                        })
                      }
                      className="h-4 w-4 rounded border-border text-brand focus:ring-brand/25"
                    />
                  </th>
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                  <th className="px-3 py-2 text-left font-medium">Scheme</th>
                  <th className="px-3 py-2 text-left font-medium">Type</th>
                  <th className="px-3 py-2 text-right font-medium">Units</th>
                  <th className="px-3 py-2 text-right font-medium">{mode === 'holdings' ? 'Avg NAV' : 'NAV'}</th>
                  <th className="px-3 py-2 text-right font-medium">{mode === 'holdings' ? 'Invested' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const c = choices.get(r.line);
                  const ok = bookable(r);
                  const issues = openIssues(r);
                  const date = bookingDate(r);
                  return (
                    <tr
                      key={r.line}
                      className={cn(
                        'border-t border-border align-top',
                        // A row waiting on a scheme is work to do, not a row set aside.
                        !(c?.include && ok) && (c?.isin || r.duplicate || !BOOKABLE.has(r.side)) && 'opacity-55',
                      )}
                    >
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Import line ${r.line}`}
                          checked={!!c?.include && ok}
                          disabled={!ok}
                          onChange={(e) => setInclude(r.line, e.target.checked)}
                          className="h-4 w-4 rounded border-border text-brand focus:ring-brand/25 disabled:opacity-40"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums text-ink-secondary">
                        {fmtDate(date)}
                        {!r.date && date && <span className="block text-[11px] text-ink-tertiary">as of</span>}
                      </td>
                      <td className="min-w-[18rem] px-3 py-2">
                        <span className="block font-medium text-ink">{c?.resolvedName ?? r.schemeName}</span>
                        {c?.resolvedName && c.resolvedName !== r.schemeName && r.schemeName && (
                          <span className="block text-[11px] text-ink-tertiary">Statement: {r.schemeName}</span>
                        )}
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-tertiary">
                          {c?.isin && <span className="tabular-nums">{c.isin}</span>}
                          {r.folio && <span>{c?.isin ? '· ' : ''}Folio {r.folio}</span>}
                          <ResolutionBadge row={r} picked={!!c?.picked} />
                          {r.duplicate && (
                            <Badge>
                              {r.duplicate === 'held'
                                ? 'Already held'
                                : r.duplicate === 'manual'
                                  ? 'Entered manually'
                                  : 'Already imported'}
                            </Badge>
                          )}
                        </span>
                        {BOOKABLE.has(r.side) && !r.duplicate && r.resolution === 'ambiguous' && !c?.picked && (
                          <PlanChoices row={r} onPick={(s) => pickScheme(r, s)} />
                        )}
                        {BOOKABLE.has(r.side) &&
                          !r.duplicate &&
                          (r.resolution === 'ambiguous' || r.resolution === 'unresolved' || r.resolution === 'nav' || c?.picked) && (
                          <SchemePicker
                            row={r}
                            current={c?.isin ?? null}
                            onPick={(s) => pickScheme(r, s)}
                          />
                        )}
                        {issues.map((w) => (
                          <span key={w} className="mt-0.5 flex items-center gap-1 text-[11px] text-warning">
                            <AlertTriangle className="h-3 w-3 shrink-0" /> {w}
                          </span>
                        ))}
                        {r.notes.map((n) => (
                          <span key={n} className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-tertiary">
                            <Info className="h-3 w-3 shrink-0" /> {n}
                          </span>
                        ))}
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={SIDE_TONE[r.side]}>{SIDE_LABEL[r.side]}</Badge>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmtUnits(r.units)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.nav === null ? '—' : r.nav.toFixed(4)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.amount === null ? '—' : formatCurrency(r.amount, currency)}
                        {r.charges > 0 && (
                          <span className="block text-[11px] text-ink-tertiary">
                            + {formatCurrency(r.charges, currency)} charges
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span>
              {missingAsOf
                ? 'Set the as-of date: the statement does not date its holdings.'
                : unresolved > 0
                  ? 'Pick a scheme for rows that could not be matched to AMFI; a pick applies to every row of that fund.'
                  : mode === 'holdings'
                    ? 'Funds this client already holds are skipped, so an import never doubles a position.'
                    : 'Rows already on this client’s ledger — from an earlier upload or entered by hand — are skipped.'}
            </span>
            <span className="tabular-nums">
              {mode === 'holdings' ? 'Invested' : 'Purchases'} {formatCurrency(totals.invest, currency)}
              {totals.redeem > 0 && <> · Redemptions {formatCurrency(totals.redeem, currency)}</>}
              {totals.dividends > 0 && <> · Dividends {formatCurrency(totals.dividends, currency)}</>}
            </span>
          </div>
        </div>
      )}

      {step === 'done' && result && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Tile label="Booked" value={result.imported} tone="text-success" />
            <Tile label="Already on ledger" value={result.skipped ?? 0} />
            <Tile label="Failed" value={result.failed} tone={result.failed ? 'text-danger' : undefined} />
          </div>
          <div className="max-h-72 overflow-auto rounded-[12px] border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface-2 text-xs text-ink-tertiary">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Line</th>
                  <th className="px-3 py-2 text-left font-medium">Scheme</th>
                  <th className="px-3 py-2 text-left font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((r, i) => (
                  <tr key={`${r.row}-${i}`} className="border-t border-border">
                    <td className="px-3 py-2 tabular-nums text-ink-secondary">{r.row}</td>
                    <td className="px-3 py-2 text-ink">
                      {choices.get(r.row)?.resolvedName ?? r.ticker ?? '—'}
                    </td>
                    <td className="px-3 py-2">
                      {r.status === 'imported' ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Booked
                        </span>
                      ) : r.status === 'skipped' ? (
                        <span className="inline-flex items-center gap-1 text-ink-secondary">
                          <MinusCircle className="h-3.5 w-3.5" /> {r.error ?? 'Skipped'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-danger">
                          <XCircle className="h-3.5 w-3.5" /> {r.error ?? 'Failed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ResolutionBadge({ row, picked }: { row: MfPreviewRow; picked: boolean }) {
  if (!BOOKABLE.has(row.side)) return null;
  if (picked) return <Badge tone="brand">Picked</Badge>;
  switch (row.resolution) {
    case 'isin':
      return <Badge tone="success">ISIN</Badge>;
    case 'amfi-code':
      return <Badge tone="success">AMFI code</Badge>;
    case 'name':
      return (
        <Badge tone="success">
          Name match{row.matchScore !== null ? ` ${Math.round(row.matchScore * 100)}%` : ''}
        </Badge>
      );
    case 'nav':
      return <Badge tone="success">Plan from value</Badge>;
    case 'ambiguous':
      return <Badge tone="warning">Confirm plan / option</Badge>;
    default:
      return <Badge tone="danger">Not matched</Badge>;
  }
}

/** "Direct · Growth" for a plan's full AMFI name; null when it states neither. */
function shortPlanLabel(name: string): string | null {
  const plan = /\b(direct|regular)\b/i.exec(name)?.[1];
  const option = /\b(growth|idcw|dividend|bonus|cumulative)\b/i.exec(name)?.[1];
  const parts = [plan, option].filter(Boolean).map((w) => w![0].toUpperCase() + w!.slice(1).toLowerCase());
  return parts.length ? parts.join(' · ') : null;
}

/**
 * One click to settle a row whose name left the plan open: each candidate plan
 * with its NAV, beside what the statement values a unit at, so the reviewer
 * can see which one the statement holds.
 */
function PlanChoices({ row, onPick }: { row: MfPreviewRow; onPick: (scheme: SchemeOption) => void }) {
  if (row.alternatives.length < 2) return null;
  const labels = row.alternatives.map((s) => shortPlanLabel(s.name));
  const unique = new Set(labels).size === labels.length && labels.every(Boolean);
  const implied = row.units && row.currentValue ? row.currentValue / row.units : null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="text-ink-secondary">
        Which plan?
        {implied !== null && <> The statement values a unit at {implied.toFixed(2)}.</>}
      </span>
      {row.alternatives.map((s, i) => (
        <button
          key={s.isin}
          type="button"
          onClick={() => onPick(s)}
          title={`${s.name} · ${s.isin}`}
          className="rounded-[6px] border border-border bg-surface px-2 py-0.5 font-medium text-ink hover:border-brand hover:text-brand"
        >
          {unique ? labels[i] : s.name}
          {s.nav !== null && <span className="ml-1 font-normal text-ink-tertiary">NAV {s.nav.toFixed(2)}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * Choose the AMFI scheme for a row: the matcher's alternatives first, then a
 * search over the whole AMFI list by name, ISIN or scheme code.
 */
function SchemePicker({
  row,
  current,
  onPick,
}: {
  row: MfPreviewRow;
  current: string | null;
  onPick: (scheme: SchemeOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SchemeOption[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(() => {
      mutualFundsApi
        .searchSchemes(q)
        .then((r) => !cancelled && setResults(r))
        .catch(() => !cancelled && setResults([]))
        .finally(() => !cancelled && setSearching(false));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open, query]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          // The closest AMFI plans first; the statement's name only when
          // there are none to offer, as a starting search.
          setQuery(row.alternatives.length ? '' : row.schemeName.slice(0, 60));
        }}
        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline"
      >
        <Search className="h-3 w-3" /> {current ? 'Change scheme' : 'Pick scheme'}
      </button>
    );
  }

  const options = query.trim().length >= 3 ? results : row.alternatives;
  return (
    <div className="mt-1.5 rounded-[10px] border border-border bg-surface p-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-tertiary" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Scheme name, ISIN or AMFI code"
          aria-label="Search AMFI schemes"
          className="w-full rounded-[8px] border border-border bg-surface py-1 pl-7 pr-2 text-xs text-ink outline-none focus:ring-2 focus:ring-brand/25"
        />
      </div>
      {row.alternatives.length > 0 && query.trim().length < 3 && (
        <p className="mt-1.5 text-[11px] text-ink-tertiary">Closest AMFI matches:</p>
      )}
      <ul className="mt-1 max-h-40 overflow-auto">
        {searching && options.length === 0 && (
          <li className="flex items-center gap-1 px-2 py-1 text-[11px] text-ink-tertiary">
            <RefreshCw className="h-3 w-3 animate-spin" /> Searching…
          </li>
        )}
        {!searching && options.length === 0 && (
          <li className="px-2 py-1 text-[11px] text-ink-tertiary">
            {query.trim().length < 3 ? 'Type at least three characters.' : 'No AMFI scheme matches.'}
          </li>
        )}
        {options.map((s) => (
          <li key={s.isin}>
            <button
              type="button"
              onClick={() => {
                onPick(s);
                setOpen(false);
              }}
              className={cn(
                'w-full rounded-[6px] px-2 py-1 text-left text-[12px] hover:bg-surface-2',
                s.isin === current && 'bg-surface-2',
              )}
            >
              <span className="block text-ink">{s.name}</span>
              <span className="block text-[11px] text-ink-tertiary">
                {s.isin} · {s.category}
                {s.nav !== null && ` · NAV ${s.nav.toFixed(4)}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex justify-end">
        <button type="button" onClick={() => setOpen(false)} className="text-[11px] text-ink-secondary hover:underline">
          Close
        </button>
      </div>
    </div>
  );
}

/**
 * How the file's columns map to the fields an import needs. Shown for any
 * table the server read generically; a change re-reads the same file with the
 * reviewer's mapping, which replaces the detected one entirely.
 */
function MappingPanel({
  table,
  mapping,
  onChange,
  onApply,
  busy,
}: {
  table: NonNullable<MfPreview['table']>;
  mapping: ColumnMapping;
  onChange: (m: ColumnMapping) => void;
  onApply: () => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(!table.recognised);
  const used = table.fields.filter((f) => mapping[f.key] !== null && mapping[f.key] !== undefined).length;

  return (
    <div className="rounded-[12px] border border-border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
      >
        <span className="text-sm font-medium text-ink">
          Column mapping
          <span className="ml-2 text-xs font-normal text-ink-tertiary">
            {table.label} · {used} of {table.fields.length} fields mapped
          </span>
        </span>
        {!table.recognised && <Badge tone="warning">Check the columns</Badge>}
      </button>
      {open && (
        <div className="space-y-3 border-t border-border px-3 py-3">
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {table.fields.map((f) => (
              <Select
                key={f.key}
                label={f.label}
                value={mapping[f.key as MfField] === null || mapping[f.key as MfField] === undefined ? '' : String(mapping[f.key as MfField])}
                onChange={(e) =>
                  onChange({ ...mapping, [f.key]: e.target.value === '' ? null : Number(e.target.value) })
                }
              >
                <option value="">— Not in file —</option>
                {table.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </Select>
            ))}
          </div>
          {table.sample.length > 0 && (
            <div className="max-h-40 overflow-auto rounded-[8px] border border-border">
              <table className="w-full text-[11px]">
                <thead className="sticky top-0 bg-surface-2 text-ink-tertiary">
                  <tr>
                    {table.headers.map((h, i) => (
                      <th key={i} className="whitespace-nowrap px-2 py-1 text-left font-medium">
                        {h || `Column ${i + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.sample.map((cells, r) => (
                    <tr key={r} className="border-t border-border">
                      {table.headers.map((_, i) => (
                        <td key={i} className="whitespace-nowrap px-2 py-1 text-ink-secondary">
                          {cells[i] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={onApply}
              loading={busy}
              disabled={busy}
            >
              Re-read with this mapping
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-[12px] border border-border bg-surface-2 px-3 py-2.5">
      <p className="text-xs text-ink-secondary">{label}</p>
      <p className={cn('value-display text-xl font-semibold', tone ?? 'text-ink')}>{value}</p>
    </div>
  );
}

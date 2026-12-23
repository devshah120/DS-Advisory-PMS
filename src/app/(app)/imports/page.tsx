'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Bookmark, CheckCircle2, FileUp, History, Loader2 } from 'lucide-react';
import { CatchUpModal } from '@/components/corporate-actions/CatchUpModal';
import { useMarket } from '@/components/layout/MarketContext';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { Button, Card, CardHeader, Input, Select, useToast } from '@/components/ui';
import { RowList } from '@/components/imports/HealthCheck';
import { HoldingsPreview, edited, type LineEdit } from '@/components/imports/HoldingsPreview';
import { MappingStep, type SavePresetChoice } from '@/components/imports/MappingStep';
import { PresetDrawer } from '@/components/imports/PresetDrawer';
import { AccountsPanel, SecuritiesPanel } from '@/components/imports/PreviewSetup';
import { SplitPrompt } from '@/components/imports/SplitPrompt';
import { TransactionsPreview } from '@/components/imports/TransactionsPreview';
import { Notice, todayLocal } from '@/components/imports/shared';
import { caHubApi, type CatchUpResult, type ImportedSplit } from '@/lib/ca-hub.api';
import { clientsApi } from '@/lib/clients.api';
import { headerFingerprint } from '@/lib/import/headers';
import { amountWithCharges, initialConfig, parseTable } from '@/lib/import/parse';
import { fromPreset, openFile, toPreset, type ImportPreset } from '@/lib/import/presets';
import { ACCEPTED_IMPORT_TYPES, readImportFile } from '@/lib/import/readFile';
import { tableFromRow, tableScore, tablesIn } from '@/lib/import/sections';
import { OPENING_DATE, compareSnapshot, lineProblem, type SnapshotComparison } from '@/lib/import/snapshot';
import type { ImportConfig, ImportTable, ReadFile, UploadMode } from '@/lib/import/types';
import { reconciliationApi } from '@/lib/reconciliation.api';
import { importError, universalImportApi, type CommitResult, type CommitRow, type ImportPreview, type PreviewRow } from '@/lib/universal-import.api';
import { cn } from '@/lib/utils';
import type { Client } from '@/types';

type Step = 'upload' | 'map' | 'preview' | 'done';

interface Opened {
  file: ReadFile;
  sheet: number;
  tables: ImportTable[];
  index: number;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;

export default function ImportsPage() {
  const { market, meta, ready } = useMarket();
  const { toast } = useToast();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  /** The latest preview request. A slower earlier answer must not replace it. */
  const run = useRef(0);

  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState('');
  const [presets, setPresets] = useState<ImportPreset[]>([]);
  const [managing, setManaging] = useState(false);

  const [step, setStep] = useState<Step>('upload');
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [config, setConfig] = useState<ImportConfig | null>(null);
  const [preset, setPreset] = useState<ImportPreset | null>(null);
  const [savePreset, setSavePreset] = useState<SavePresetChoice>({ save: false, name: '' });

  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [accountMap, setAccountMap] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [includeCharges, setIncludeCharges] = useState(false);
  const [asOf, setAsOf] = useState(todayLocal);
  const [snapshots, setSnapshots] = useState<SnapshotComparison[]>([]);
  const [edits, setEdits] = useState<Record<string, LineEdit>>({});
  const [showLeftOut, setShowLeftOut] = useState(false);

  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<CommitResult | null>(null);
  /** Splits other clients already have, for securities in the file. */
  const [splits, setSplits] = useState<ImportedSplit[]>([]);
  const [splitTicks, setSplitTicks] = useState<Record<string, boolean>>({});
  const [applied, setApplied] = useState<Array<CatchUpResult & { clientName: string }>>([]);
  const [checkingActions, setCheckingActions] = useState(false);

  /* ── Setup ───────────────────────────────────────────────────────────── */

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

  useEffect(() => {
    universalImportApi
      .presets()
      .then(setPresets)
      .catch((err) => toast({ tone: 'error', title: 'Could not load presets', description: importError(err) }));
  }, [toast]);

  // A preview belongs to one book. Switching books goes back to the mapping.
  useEffect(() => {
    run.current += 1;
    setPreview(null);
    setPreviewing(false);
    setAccountMap({});
    setOverrides({});
    setStep((s) => (s === 'preview' ? 'map' : s));
  }, [market]);

  // Leaving mid-import would stop it part-way through the file.
  useEffect(() => {
    if (!progress) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [progress]);

  usePageHeading({
    title: 'File Import',
    subtitle: 'Holdings and transactions from any broker or fund statement',
    actions: (
      <>
        <Button variant="outline" leftIcon={<History className="h-4 w-4" />} disabled={!!progress} onClick={() => router.push('/imports/history')}>
          Upload History
        </Button>
        <Button variant="outline" leftIcon={<Bookmark className="h-4 w-4" />} onClick={() => setManaging(true)}>
          Manage Presets
        </Button>
      </>
    ),
  });

  const table = opened ? opened.tables[opened.index] : null;
  const parsed = useMemo(() => (table && config ? parseTable(table, config) : null), [table, config]);
  const parsedByKey = useMemo(() => new Map((parsed?.rows ?? []).map((r) => [r.key, r])), [parsed]);
  const accounts = useMemo(() => new Set((parsed?.rows ?? []).map((r) => r.account).filter(Boolean)).size, [parsed]);

  const blocked = useMemo(() => {
    if (!parsed) return null;
    if (parsed.rows.length && !parsed.rows.some((r) => r.currency === meta.currency)) {
      const found = [...new Set(parsed.rows.map((r) => r.currency))].join(', ');
      return `This file is in ${found}, and the ${meta.label} book (${meta.currency}) is open. Switch books at the top of the page, or correct the fallback currency.`;
    }
    if (!clientId && accounts === 0) return 'Choose the client this file belongs to, or map an Account column.';
    if (savePreset.save && !savePreset.name.trim()) return 'Give the preset a name, or untick it.';
    return null;
  }, [parsed, clientId, accounts, savePreset, meta]);

  /* ── File and mapping ────────────────────────────────────────────────── */

  function show(next: Opened, known?: ImportPreset | null) {
    const t = next.tables[next.index];
    const print = headerFingerprint(t.headers);
    const match = known ?? presets.find((p) => p.headerFingerprint === print) ?? null;
    setOpened(next);
    setPreset(match);
    setConfig(match ? fromPreset(match, t) : initialConfig(t));
    setSavePreset({ save: false, name: match?.name ?? '' });
    setPreview(null);
    setAccountMap({});
    setOverrides({});
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    try {
      const read = await readImportFile(file);
      const o = openFile(read, presets);
      show({ file: read, sheet: o.sheet, tables: o.tables, index: o.table }, o.preset);
      setStep('map');
    } catch (err: any) {
      toast({ tone: 'error', title: 'Could not read the file', description: String(err?.message ?? err) });
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  function onSheet(sheet: number) {
    const tables = tablesIn(opened!.file.sheets[sheet]);
    const scores = tables.map(tableScore);
    show({ ...opened!, sheet, tables, index: Math.max(0, scores.indexOf(Math.max(...scores))) });
  }

  function onMode(mode: UploadMode) {
    // The other mode names different columns, so it is guessed afresh. What
    // the user said about dates, currency and wording still holds.
    const { dateFormat, defaultCurrency, actionMap, currencyMap } = config!;
    setConfig({ ...initialConfig(table!, mode), dateFormat, defaultCurrency, actionMap, currencyMap });
    setPreset(null);
  }

  /* ── Preview ─────────────────────────────────────────────────────────── */

  const compare = useCallback(
    async (p: ImportPreview, date: string) =>
      Promise.all(
        p.clients.map(async (c) => {
          const rows = p.rows.flatMap((seen) => (seen.clientId === c.id && parsedByKey.has(seen.key) ? [{ row: parsedByKey.get(seen.key)!, seen }] : []));
          const usable = rows.filter(({ seen }) => seen.bookable || seen.status === 'CHECK');
          const uniq = (xs: Array<string | null>) => [...new Set(xs.filter((x): x is string => !!x))];
          const ctx = await reconciliationApi.context(c.id, {
            date,
            isins: uniq(usable.map(({ seen }) => seen.isin)).filter((i) => i.length <= 16),
            symbols: uniq(usable.map(({ seen }) => seen.symbol)),
          });
          return compareSnapshot(ctx, rows, { emptyBook: c.emptyBook, asOf: date });
        }),
      ),
    [parsedByKey],
  );

  async function runPreview(next: { accountMap?: Record<string, string>; overrides?: Record<string, string>; asOf?: string } = {}) {
    if (!parsed || !config) return false;
    const mine = ++run.current;
    setPreviewing(true);
    try {
      const p = await universalImportApi.preview({
        mode: config.mode,
        market,
        clientId: clientId || null,
        accountMap: next.accountMap ?? accountMap,
        symbolOverrides: next.overrides ?? overrides,
        rows: parsed.rows,
      });
      const compared = config.mode === 'holdings' ? await compare(p, next.asOf ?? asOf) : [];
      if (mine !== run.current) return false;
      setPreview(p);
      setSnapshots(compared);
      return true;
    } catch (err) {
      if (mine === run.current) toast({ tone: 'error', title: 'Could not build the preview', description: importError(err) });
      return false;
    } finally {
      if (mine === run.current) setPreviewing(false);
    }
  }

  async function onProceed() {
    if (savePreset.save && savePreset.name.trim()) {
      try {
        const saved = await universalImportApi.savePreset(toPreset(savePreset.name, table!, opened!.file.sheets.length > 1 ? opened!.file.sheets[opened!.sheet].name : null, config!));
        setPresets((list) => [...list.filter((p) => p.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));
        setPreset(saved);
        setSavePreset({ save: false, name: saved.name });
        toast({ tone: 'success', title: `Preset "${saved.name}" saved` });
      } catch (err) {
        // The mapping still works for this file, so the import goes on.
        toast({ tone: 'error', title: 'The preset was not saved', description: importError(err) });
      }
    }
    setTicks({});
    setEdits({});
    setSplitTicks({});
    setIncludeCharges(false);
    setResult(null);
    if (await runPreview()) {
      setStep('preview');
      window.scrollTo({ top: 0 });
    }
  }

  const holdings = config?.mode === 'holdings';
  const ticked = useCallback((r: PreviewRow) => r.bookable && (ticks[r.key] ?? r.include), [ticks]);
  const lines = useMemo(() => snapshots.flatMap((s) => s.lines), [snapshots]);
  const emptyBook = useMemo(() => new Map((preview?.clients ?? []).map((c) => [c.id, c.emptyBook])), [preview]);

  const chosen = useMemo(() => {
    if (!preview) return { count: 0, flagged: 0, invalid: 0, sells: 0 };
    if (holdings) {
      const on = lines.map((l) => ({ was: l.include, l: edited(l, edits[l.id]) })).filter(({ l }) => l.include);
      return {
        count: on.length,
        flagged: on.filter(({ was }) => !was).length,
        invalid: on.filter(({ l }) => lineProblem(l, !!emptyBook.get(l.clientId), todayLocal())).length,
        sells: on.filter(({ l }) => l.side === 'SELL').length,
      };
    }
    const on = preview.rows.filter(ticked);
    return { count: on.length, flagged: on.filter((r) => !r.include).length, invalid: 0, sells: 0 };
  }, [preview, holdings, lines, edits, ticked, emptyBook]);

  /* ── Splits already applied to other clients ─────────────────────────── */

  const symbolsInFile = useMemo(() => [...new Set(lines.map((l) => l.symbol).filter(Boolean))].sort().join(' '), [lines]);
  useEffect(() => {
    if (!holdings || !symbolsInFile) return setSplits([]);
    let live = true;
    caHubApi
      .importCheck(symbolsInFile.split(' '), asOf)
      .then((s) => live && setSplits(s))
      // The import does not depend on it, and a client can be checked afterwards.
      .catch(() => live && setSplits([]));
    return () => {
      live = false;
    };
  }, [holdings, symbolsInFile, asOf]);

  /** Those whose holding is being imported, with the clients it is for. */
  const splitsHere = useMemo(() => {
    const on = lines.map((l) => edited(l, edits[l.id])).filter((l) => l.include && l.side === 'BUY');
    return splits.map((split) => ({ split, clientIds: [...new Set(on.filter((l) => l.symbol === split.symbol).map((l) => l.clientId))] })).filter((s) => s.clientIds.length > 0);
  }, [splits, lines, edits]);
  const splitTicked = (s: ImportedSplit) => s.included !== true && (splitTicks[s.id] ?? s.included === false);

  async function applySplits(clients: ImportPreview['clients']) {
    const out: Array<CatchUpResult & { clientName: string }> = [];
    for (const client of clients) {
      const mine = splitsHere.filter((s) => splitTicked(s.split) && s.clientIds.includes(client.id)).map((s) => s.split);
      if (mine.length === 0) continue;
      try {
        out.push(...(await caHubApi.applyCatchUp(client.id, mine.map((s) => s.id))).results.map((r) => ({ ...r, clientName: client.name })));
      } catch (err) {
        out.push(...mine.map((s) => ({ id: s.id, label: s.label, applied: false, error: importError(err), clientName: client.name })));
      }
    }
    return out;
  }

  /* ── Commit ──────────────────────────────────────────────────────────── */

  function commitRows(): CommitRow[] {
    if (holdings) {
      return lines
        .map((l) => edited(l, edits[l.id]))
        .filter((l) => l.include)
        .map((l, i) => ({
          key: `s${i}`,
          line: l.lines[0] ?? 0,
          clientId: l.clientId,
          action: l.side!,
          symbol: l.symbol,
          isin: l.isin && l.isin.length <= 12 ? l.isin : null,
          quantity: l.quantity,
          amount: Number((l.quantity * l.price!).toFixed(4)),
          date: l.date,
          currency: preview!.currency,
          fxRateToUsd: null,
          reference: null,
          note: null,
          confirmed: true,
        }));
    }
    return preview!.rows.filter(ticked).map((r) => {
      const p = parsedByKey.get(r.key)!;
      const quantity = p.action === 'DIVIDEND' || p.action === 'FEE' ? p.quantity || null : p.quantity;
      return {
        key: r.key,
        line: p.line,
        clientId: r.clientId!,
        action: p.action,
        symbol: r.symbol,
        isin: r.isin,
        quantity,
        amount: amountWithCharges(p, includeCharges),
        date: p.date!,
        currency: p.currency,
        fxRateToUsd: r.fxRateToUsd,
        reference: r.reference,
        note: p.notes?.slice(0, 300) ?? null,
        confirmed: !r.include,
      };
    });
  }

  async function onConfirm() {
    const rows = commitRows();
    if (rows.length === 0) return;
    setProgress({ done: 0, total: rows.length });
    const r = await universalImportApi.commit(
      { mode: config!.mode, market, fileName: opened!.file.fileName, presetName: preset?.name ?? null, previewedAt: preview!.previewedAt, asOf: holdings ? asOf : null },
      rows,
      (done) => setProgress({ done, total: rows.length }),
    );
    // A file that stopped part-way may be missing the holding a split belongs to.
    setApplied(r.stopped ? [] : await applySplits(preview!.clients));
    setProgress(null);
    setResult(r);
    setStep('done');
    window.scrollTo({ top: 0 });
  }

  /** Reads the book again, so what was booked now shows as duplicate. */
  async function recheck() {
    setTicks({});
    setEdits({});
    if (await runPreview()) setStep('preview');
  }

  function restart() {
    setStep('upload');
    setOpened(null);
    setConfig(null);
    setPreset(null);
    setPreview(null);
    setResult(null);
  }

  /* ── Screen ──────────────────────────────────────────────────────────── */

  const scope = (
    <Card>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Select
          label="Client and Broker Account"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          helper={!clientId && accounts > 0 ? 'Each row goes to the client whose account number it carries.' : undefined}
        >
          <option value="">{accounts > 0 ? 'Match by the file\'s account column' : 'Select a client…'}</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.accountNumber ? ` · ${c.broker} ${c.accountNumber}` : ''}
            </option>
          ))}
        </Select>
        {holdings && step === 'map' && (
          <Input label="Holdings As Of" type="date" min={OPENING_DATE} max={todayLocal()} value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} helper="The date the statement was taken. The book is compared at this date." />
        )}
      </div>
    </Card>
  );

  const notCompared = snapshots.flatMap((s) => s.notCompared);
  const leftOut = parsed
    ? [
        ...parsed.problems,
        ...(holdings ? notCompared.map(({ row, reason }) => ({ line: row.line, reason, cells: table!.rows.find((r) => r.line === row.line)?.cells ?? [] })) : []),
        ...(holdings && preview ? preview.rows.filter((r) => !r.clientId).map((r) => ({ line: parsedByKey.get(r.key)!.line, reason: r.reason ?? 'No client', cells: table!.rows.find((t) => t.line === parsedByKey.get(r.key)!.line)?.cells ?? [] })) : []),
      ]
    : [];
  const hiddenFunds = snapshots.reduce((n, s) => n + s.hiddenFunds, 0);
  const hiddenShares = snapshots.reduce((n, s) => n + s.hiddenShares, 0);
  const newToEmpty = holdings && lines.some((l) => l.status === 'NEW' && emptyBook.get(l.clientId));

  return (
    <div className="space-y-4">
      {(step === 'upload' || step === 'map') && scope}

      {step === 'upload' && (
        <Card>
          <input ref={fileInput} type="file" accept={ACCEPTED_IMPORT_TYPES} className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <button
            type="button"
            disabled={reading}
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              onFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex w-full flex-col items-center justify-center rounded-[12px] border border-dashed px-6 py-14 text-center transition-colors',
              dragging ? 'border-brand bg-brand-soft' : 'border-border-strong bg-surface-2 hover:border-brand',
            )}
          >
            {reading ? <Loader2 className="h-6 w-6 animate-spin text-brand" /> : <FileUp className="h-6 w-6 text-brand" />}
            <span className="mt-3 text-[15px] font-semibold text-ink">{reading ? 'Reading the file…' : 'Choose a file or drop it here'}</span>
            <span className="mt-1 text-[13px] text-ink-secondary">.csv, .tsv, .xlsx or .xls, up to 15 MB. Holdings, tradebooks, contract summaries and fund statements from any broker.</span>
          </button>
          <p className="mt-3 text-xs text-ink-secondary">
            The file is read in your browser.{' '}
            {presets.length > 0 ? `${plural(presets.length, 'saved preset')} will be matched automatically.` : 'Save its mapping as a preset and the next one maps itself.'}
          </p>
        </Card>
      )}

      {step === 'map' && opened && config && parsed && (
        <MappingStep
          file={opened.file}
          sheet={opened.sheet}
          tables={opened.tables}
          tableIndex={opened.index}
          config={config}
          parsed={parsed}
          preset={preset}
          savePreset={savePreset}
          accounts={accounts}
          hasClient={!!clientId}
          blocked={blocked}
          loading={previewing}
          onSheet={onSheet}
          onTable={(index) => show({ ...opened, index })}
          onHeaderRow={(r) => show({ ...opened, tables: [tableFromRow(opened.file.sheets[opened.sheet], r)], index: 0 })}
          onMode={onMode}
          onConfig={setConfig}
          onSavePreset={setSavePreset}
          onByAccount={() => setClientId('')}
          onReplace={restart}
          onProceed={onProceed}
        />
      )}

      {step === 'preview' && preview && parsed && table && (
        <>
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{opened!.file.fileName}</p>
                <p className="mt-0.5 text-[13px] text-ink-secondary">
                  {holdings ? 'Holdings Snapshot' : 'Transaction History'} · {plural(parsed.rows.length, 'row')} ·{' '}
                  {preview.clients.length === 1 ? `${preview.clients[0].name}, ${preview.clients[0].broker} ${preview.clients[0].accountNumber}` : plural(preview.clients.length, 'client')}
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                {holdings && (
                  <Input
                    label="Holdings As Of"
                    type="date"
                    min={OPENING_DATE}
                    max={todayLocal()}
                    value={asOf}
                    disabled={previewing || !!progress}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setAsOf(e.target.value);
                      runPreview({ asOf: e.target.value });
                    }}
                  />
                )}
                <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />} disabled={!!progress} onClick={() => setStep('map')}>Back to Mapping</Button>
              </div>
            </div>
          </Card>

          <AccountsPanel
            accounts={preview.accounts}
            clients={clients}
            loading={previewing || !!progress}
            onAssign={(identifier, id) => {
              const next = { ...accountMap, [identifier]: id };
              setAccountMap(next);
              runPreview({ accountMap: next });
            }}
          />
          <SecuritiesPanel
            securities={preview.securities}
            overrides={overrides}
            loading={previewing || !!progress}
            onCheck={(next) => {
              setOverrides(next);
              runPreview({ overrides: next });
            }}
          />

          {leftOut.length > 0 && (
            <div className="space-y-2">
              <Notice tone="warning" action={<Button size="sm" variant="outline" onClick={() => setShowLeftOut(!showLeftOut)}>{showLeftOut ? 'Hide Rows' : 'Show Rows'}</Button>}>
                {plural(leftOut.length, 'row')} of the file {leftOut.length === 1 ? 'is' : 'are'} not in this preview.
              </Notice>
              {showLeftOut && <RowList rows={leftOut} table={table} />}
            </div>
          )}
          {newToEmpty && (
            <Notice>New holdings of an empty book are dated 30 June 2026, the opening date of every Orbit360 book. Returns count from there. Change the date for anything bought later.</Notice>
          )}
          {(hiddenFunds > 0 || hiddenShares > 0) && (
            <Notice>
              {hiddenFunds > 0
                ? `The file holds no mutual funds, so the book's ${plural(hiddenFunds, 'fund')} ${hiddenFunds === 1 ? 'is' : 'are'} not listed as missing.`
                : `The file holds only mutual funds, so the book's ${plural(hiddenShares, 'share holding')} ${hiddenShares === 1 ? 'is' : 'are'} not listed as missing.`}
            </Notice>
          )}

          <SplitPrompt splits={splitsHere.map((s) => s.split)} ticked={splitTicked} disabled={previewing || !!progress} onTick={(id, on) => setSplitTicks((cur) => ({ ...cur, [id]: on }))} />

          <div className={cn(previewing && 'pointer-events-none opacity-60')} aria-busy={previewing}>
            {holdings ? (
              <HoldingsPreview
                lines={lines}
                edits={edits}
                clients={preview.clients}
                onEdit={(ids, edit) => setEdits((cur) => ({ ...cur, ...Object.fromEntries(ids.map((id) => [id, { ...cur[id], ...edit }])) }))}
              />
            ) : (
              <TransactionsPreview
                rows={preview.rows}
                parsed={parsedByKey}
                clients={preview.clients}
                ticked={ticked}
                onTick={(keys, on) => setTicks((cur) => ({ ...cur, ...Object.fromEntries(keys.map((k) => [k, on])) }))}
                includeCharges={includeCharges}
                onIncludeCharges={setIncludeCharges}
              />
            )}
          </div>

          <div className="sticky bottom-3 z-10">
            <Card className="shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 text-[13px]">
                  {progress ? (
                    <div className="w-72 max-w-full">
                      <p className="font-medium text-ink">Booking {progress.done} of {progress.total}. Keep this page open.</p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
                        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="font-medium text-ink">{chosen.count ? `${plural(chosen.count, holdings ? 'holding' : 'transaction')} selected` : 'Nothing selected'}</p>
                      <p className="text-ink-secondary">
                        {chosen.invalid
                          ? `${plural(chosen.invalid, 'selected holding')} ${chosen.invalid === 1 ? 'needs' : 'need'} a valid price and date.`
                          : [
                              chosen.sells ? `${plural(chosen.sells, 'sale')} included.` : '',
                              chosen.flagged ? `${plural(chosen.flagged, 'row')} you ticked yourself ${chosen.flagged === 1 ? 'was' : 'were'} left out by the check.` : '',
                            ].filter(Boolean).join(' ') || 'Nothing is saved until you confirm.'}
                      </p>
                    </>
                  )}
                </div>
                <Button loading={!!progress} disabled={chosen.count === 0 || chosen.invalid > 0 || previewing} onClick={onConfirm}>
                  Confirm & Import{chosen.count ? ` ${chosen.count.toLocaleString('en-IN')}` : ''}
                </Button>
              </div>
            </Card>
          </div>
        </>
      )}

      {step === 'done' && result && (
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                {!result.stopped && !result.failed && <CheckCircle2 className="h-5 w-5 text-success" />}
                {plural(result.imported, 'row')} imported
              </span>
            }
            subtitle={`${opened?.file.fileName}. ${result.skipped} already in the book, ${result.failed} not booked.`}
          />
          {result.stopped && (
            <Notice tone="warning" className="mt-4">
              The import stopped early: {result.stopped} Check the file again before retrying. Rows already booked will show as duplicates.
            </Notice>
          )}
          {applied.map((a) => (
            <Notice key={`${a.clientName} ${a.id}`} tone={a.error ? 'warning' : 'success'} className="mt-3">
              <span className="font-medium">{a.clientName}, {a.label}:</span> {a.error ? `not applied. ${a.error}` : a.applied ? 'applied.' : 'already in the book.'}
            </Notice>
          ))}
          {result.outcomes.some((o) => o.status !== 'imported') && (
            <ul className="mt-4 max-h-[340px] divide-y divide-border overflow-y-auto rounded-[10px] border border-border text-[13px]">
              {result.outcomes
                .filter((o) => o.status !== 'imported')
                .sort((a, b) => a.status.localeCompare(b.status))
                .map((o) => (
                  <li key={o.key} className="flex gap-3 px-3 py-2">
                    <span className="w-16 shrink-0 tabular-nums text-ink-secondary">{o.line ? `Row ${o.line}` : '—'}</span>
                    <span className={cn('w-16 shrink-0 font-medium', o.status === 'failed' ? 'text-danger' : 'text-ink-secondary')}>{o.status === 'failed' ? 'Failed' : 'Skipped'}</span>
                    <span className="min-w-0 text-ink">{o.error}</span>
                  </li>
                ))}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {(result.stopped || result.failed > 0) && (
              <Button loading={previewing} onClick={recheck}>Check the File Again</Button>
            )}
            <Button variant={result.stopped || result.failed > 0 ? 'outline' : 'primary'} onClick={restart}>Import Another File</Button>
            <Button variant="outline" onClick={() => router.push('/holdings')}>View Holdings</Button>
            <Button variant="outline" onClick={() => router.push('/transactions')}>View Transactions</Button>
            {result.imported > 0 && <Button variant="outline" onClick={() => setCheckingActions(true)}>Check for Missed Corporate Actions</Button>}
            {result.imported > 0 && <Button variant="outline" onClick={() => router.push('/imports/history')}>Upload History</Button>}
          </div>
        </Card>
      )}

      {checkingActions && preview && (
        <CatchUpModal clients={preview.clients.map((c) => ({ id: c.id, name: c.name, detail: `${c.broker} ${c.accountNumber}` }))} onClose={() => setCheckingActions(false)} />
      )}
      <PresetDrawer isOpen={managing} onClose={() => setManaging(false)} presets={presets} onChange={setPresets} />
    </div>
  );
}

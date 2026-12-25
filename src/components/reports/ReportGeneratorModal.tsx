'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, FileWarning, Info, RefreshCw, Sparkles } from 'lucide-react';
import { useMarket } from '@/components/layout/MarketContext';
import { useSession } from '@/components/layout/SessionContext';
import { AssetScopeSelect, useAssetScope } from '@/components/layout/AssetScopeContext';
import { Badge, Button, EmptyState, HoldingLabel, Input, Modal, Select, Skeleton, Textarea, useToast } from '@/components/ui';
import { clampZero, cn } from '@/lib/utils';
import { signedPct } from '@/lib/returnBasis';
import { parseApiError } from '@/lib/clients.api';
import { isUsableRange, rangeHint, todayIso } from '@/lib/custom-range';
import { defaultReviewPeriod, reviewPeriods } from '@/lib/reviewPeriods';
import { within } from '@/lib/within';
import { formatWeight } from '@/lib/allocation';
import {
  decodeSubject,
  loadSubject,
  loadSubjectOptions,
  scopeSubject,
  type SubjectData,
  type SubjectOption,
  type SubjectValue,
} from '@/lib/reportSubject';
import { analyseRisk, downloadRiskReportPdf, type RiskAnalysis } from '@/lib/riskReportPdf';
import {
  downloadClientHoldingsWorkbook,
  downloadFamilyHoldingsWorkbook,
  equityMarketCapAllocation,
  fetchMarketCaps,
  type HoldingsExportRow,
} from '@/lib/holdingsExport';
import type { MarketCapQuote } from '@/lib/market.api';
import { useExportHygiene } from '@/components/holdings/ExportHygieneGate';
import { portfolioHistoryApi, type PeriodOption, type PeriodReturn } from '@/lib/portfolio-history.api';
import { familyPerformanceApi } from '@/lib/family-performance.api';
import { reviewPackApi, type MacroEdit, type MacroPreview, type PackSelection, type ReviewPack } from '@/lib/review-pack.api';
import { normaliseMacro, sameMacro } from '@/lib/macroCommentary';
import { MacroCommentaryEditor } from './MacroCommentaryEditor';

/**
 * The generate dialog behind the Holdings Statement, Client Review Pack and
 * Risk & Exposure Report cards.
 *
 * One component for three reports rather than three dialogs, because the three
 * ask the same questions — which subject, and (for the review pack) which
 * period — and show the same kind of answer: what the file will contain, before
 * it is written. The preview is the point. These documents go to clients, and
 * a Generate button that writes a file straight to disk gives an adviser no
 * moment in which to notice that the subject is wrong or the book is empty.
 *
 * What varies per report is declared in `REPORTS` below; everything else here
 * is shared.
 */

export type ReportId = 'holdings-statement' | 'client-review' | 'risk-report';

interface ReportSpec {
  title: string;
  /** Sub-line under the dialog title. */
  subtitle: string;
  format: 'PDF' | 'XLSX';
  /** Whether the report is measured over a period and needs the period picker. */
  needsPeriod: boolean;
  /** Whether the report carries adviser commentary. */
  needsCommentary: boolean;
}

const REPORTS: Record<ReportId, ReportSpec> = {
  'holdings-statement': {
    title: 'Holdings Statement',
    subtitle: 'Full position-level breakdown with cost basis, market value and sector allocation.',
    format: 'XLSX',
    needsPeriod: false,
    needsCommentary: false,
  },
  'client-review': {
    title: 'Client Review Pack',
    subtitle: 'The quarterly review document — return, allocation, holdings and your commentary.',
    format: 'PDF',
    needsPeriod: true,
    needsCommentary: true,
  },
  'risk-report': {
    title: 'Risk & Exposure Report',
    subtitle: 'Concentration limits, sector exposure and a composition score.',
    format: 'PDF',
    needsPeriod: false,
    needsCommentary: false,
  },
};

/** Money in the subject's own currency, with Indian grouping for INR. */
function useMoney(currency: string) {
  return useMemo(
    () => (n: number) =>
      clampZero(n, 0).toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US', {
        style: 'currency',
        currency: currency || 'USD',
        maximumFractionDigits: 0,
      }),
    [currency],
  );
}

/** Long enough for a book whose prices have to be fetched, short of forever. */
const PORTFOLIO_WAIT_MS = 60_000;

/** The server's own words when it gave any, else what the browser saw. */
function failureText(err: unknown): string {
  return err instanceof Error && !('isAxiosError' in err) ? err.message : parseApiError(err).message;
}

/** Something this dialog could not load: what, why, and a way to try again. */
function LoadFailure({ title, detail, onRetry }: { title: string; detail: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[10px] border border-warning/30 bg-warning-soft p-3">
      <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
      <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-secondary">
        <span className="font-semibold text-ink">{title}</span> {detail}
      </p>
      <Button variant="outline" size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

/** A small labelled figure in the preview's summary strip. */
function Stat({ label, value, tone }: { label: string; value: string; tone?: 'danger' | 'warning' }) {
  return (
    <div className="rounded-[10px] border border-border bg-surface px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-tertiary">{label}</p>
      <p
        className={cn(
          'mt-1 text-[16px] font-semibold tabular-nums text-ink',
          tone === 'danger' && 'text-danger',
          tone === 'warning' && 'text-warning',
        )}
      >
        {value}
      </p>
    </div>
  );
}

/** Below zero as printed, so -0.001% is not coloured as a loss. */
const isLoss = (v: number | null | undefined) => v != null && clampZero(v, 4) < 0;

/** One read-only commentary paragraph in the AI preview — spec §103. */
function CommentarySection({ title, text }: { title: string; text?: string | null }) {
  if (!text) return null;
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">{title}</p>
      <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink-secondary">{text}</p>
    </div>
  );
}

/**
 * The positions as holdings-statement rows. The workbook is built from these,
 * and the pre-export check reads them for every report — the PDFs print the
 * same names, sectors and prices.
 */
function statementRows(analysis: RiskAnalysis, data: SubjectData): HoldingsExportRow[] {
  return analysis.positions.map((p, i) => ({
    srNo: i + 1,
    symbol: p.symbol,
    ticker: p.ticker,
    name: p.name,
    sector: p.sector,
    quantity: p.quantity,
    averageCostBasis: p.quantity ? p.costBasis / p.quantity : 0,
    costBasisTotal: p.costBasis,
    lastPrice: p.quantity ? p.currentValue / p.quantity : 0,
    currentValue: p.currentValue,
    pl: p.pl,
    plPercent: p.plPercent,
    // The whole-book weight, cash included — the same denominator the
    // workbook's % of Total divides by, so a whole book is never mistaken for
    // a selection. The sheet works % of Sleeve out for itself.
    allocPercent: p.portfolioWeight * 100,
    priceFetchFailed: p.priceFetchFailed,
    // Only a class the loader read off the security master; otherwise the
    // workbook classifies from the market-cap quote, which carries it too.
    assetClass: data.positions.find((x) => x.symbol === p.symbol)?.assetClass,
    ...(data.kind === 'family' ? { accounts: data.accountsBySymbol[p.symbol] ?? 1 } : {}),
  }));
}

export function ReportGeneratorModal({
  reportId,
  onClose,
}: {
  /** Null closes the dialog. */
  reportId: ReportId | null;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const { market, ready: marketReady } = useMarket();
  // An RM drafts and edits a review pack; signing it off is the Advisor's. A
  // client login downloads reports and writes nothing, commentary included.
  const { role, can } = useSession();
  const canApprove = can('approvals');
  const isClientLogin = role === 'viewer';

  /** Null while the subjects are loading, or when `optionsError` says they could not be. */
  const [options, setOptions] = useState<SubjectOption[] | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [householdsMissing, setHouseholdsMissing] = useState(false);
  const [optionsKey, setOptionsKey] = useState(0);
  const [subjectValue, setSubjectValue] = useState<SubjectValue>('');
  const [bookData, setData] = useState<SubjectData | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /** The subject's own periods; null until they arrive, or if they never do. */
  const [ownPeriods, setOwnPeriods] = useState<PeriodOption[] | null>(null);
  const [periodsFailed, setPeriodsFailed] = useState(false);
  const [periodsKey, setPeriodsKey] = useState(0);
  /** What the user picked. Until they do, the period is the default for the subject. */
  const [pickedPeriod, setPickedPeriod] = useState<string | null>(null);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState(todayIso);
  const [periodReturn, setPeriodReturn] = useState<PeriodReturn | null>(null);
  const [periodLoading, setPeriodLoading] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);
  const [returnKey, setReturnKey] = useState(0);

  const periods = useMemo(() => reviewPeriods(market, ownPeriods), [market, ownPeriods]);
  const period = pickedPeriod ?? defaultReviewPeriod(market, ownPeriods);
  const inceptionIso = periods[0].inceptionIso;
  const isCustom = period === 'CUSTOM';
  /** A window that can be measured: any named one, or a custom range once both ends are in. */
  const periodReady = !isCustom || isUsableRange(customFrom, customTo, inceptionIso);
  const customHint = isCustom ? rangeHint(customFrom, customTo, inceptionIso) : null;

  const [generating, setGenerating] = useState(false);
  /** Bumped after a security is edited from the pre-export check, to reload the subject. */
  const [reloadKey, setReloadKey] = useState(0);

  // AI Portfolio Commentary — client-review only. `stage` drives the progress
  // copy from spec §73; `pack` is the persisted ReviewPack once generated.
  const [pack, setPack] = useState<ReviewPack | null>(null);
  const [stage, setStage] = useState<'idle' | 'analyzing' | 'macro' | 'writing' | 'ready'>('idle');
  const [aiBusy, setAiBusy] = useState(false);
  const [editingCommentary, setEditingCommentary] = useState(false);
  const [draftEdits, setDraftEdits] = useState({ portfolioCommentary: '', positioningCommentary: '' });

  /** The Market & Macro section: what it opened on, and what it says now. */
  const [macroPreview, setMacroPreview] = useState<MacroPreview | null>(null);
  const [macro, setMacro] = useState<MacroEdit | null>(null);
  const [macroLoading, setMacroLoading] = useState(false);
  const [macroError, setMacroError] = useState<string | null>(null);
  const [macroKey, setMacroKey] = useState(0);
  const [saveMacroForAll, setSaveMacroForAll] = useState(false);
  /** Differs from what the pack holds or, before there is one, from what the editor opened on. */
  const macroEdited = macro !== null && !sameMacro(macro, pack?.macro ?? macroPreview);

  const spec = reportId ? REPORTS[reportId] : null;
  const isOpen = reportId !== null;

  // The Asset View narrows the holdings statement and the risk report. The
  // review pack is written, approved and stored server-side about the whole
  // mandate, so it always covers every asset.
  const { scope: assetScope } = useAssetScope();
  const scope = reportId === 'client-review' ? 'ALL' : assetScope;
  const data = useMemo(() => (bookData ? scopeSubject(bookData, scope) : null), [bookData, scope]);

  const money = useMoney(data?.currency ?? (market === 'INDIA' ? 'INR' : 'USD'));

  // The subject roster, loaded once per book while the dialog is open.
  useEffect(() => {
    if (!isOpen || !marketReady) return;
    let live = true;
    setOptions(null);
    setOptionsError(null);
    setHouseholdsMissing(false);
    loadSubjectOptions(market)
      .then(({ options: rows, householdsMissing: missing }) => {
        if (!live) return;
        setOptions(rows);
        setHouseholdsMissing(missing);
        // Open on the first subject so the dialog shows a real report rather
        // than an empty frame the user has to populate before seeing anything.
        setSubjectValue(rows.length ? rows[0].value : '');
      })
      .catch((err) => {
        if (live) setOptionsError(failureText(err));
      });
    return () => {
      live = false;
    };
  }, [isOpen, market, marketReady, optionsKey]);

  // The selected subject's positions.
  useEffect(() => {
    const subject = subjectValue ? decodeSubject(subjectValue) : null;
    if (!subject) {
      setData(null);
      return;
    }
    let live = true;
    setLoading(true);
    setDataError(null);
    within(PORTFOLIO_WAIT_MS, loadSubject(subject, market))
      .then((d) => live && setData(d))
      .catch((err) => {
        if (!live) return;
        setData(null);
        setDataError(failureText(err));
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [subjectValue, market, reloadKey]);

  const hygiene = useExportHygiene({
    currency: data?.currency ?? (market === 'INDIA' ? 'INR' : 'USD'),
    onSecurityUpdated: () => setReloadKey((k) => k + 1),
  });

  /**
   * The subject's own periods, for the review pack only: its older quarters,
   * closed years and inception date, on its own market's calendar. The standard
   * periods are offered with or without them (see reviewPeriods).
   */
  useEffect(() => {
    const subject = subjectValue ? decodeSubject(subjectValue) : null;
    setOwnPeriods(null);
    setPeriodsFailed(false);
    if (!spec?.needsPeriod || !subject) return;
    let live = true;
    const fetcher =
      subject.kind === 'family'
        ? familyPerformanceApi.periods(subject.id)
        : portfolioHistoryApi.periods(subject.id);

    within(PORTFOLIO_WAIT_MS, fetcher)
      .then((rows) => live && setOwnPeriods(rows))
      .catch(() => live && setPeriodsFailed(true));
    return () => {
      live = false;
    };
  }, [subjectValue, spec?.needsPeriod, periodsKey]);

  // The selected period's return.
  useEffect(() => {
    const subject = subjectValue ? decodeSubject(subjectValue) : null;
    // Never the last window's figures under this one's name.
    setPeriodReturn(null);
    setReturnError(null);
    setPeriodLoading(false);
    if (!spec?.needsPeriod || !subject || !periodReady) return;
    let live = true;
    setPeriodLoading(true);
    const api = subject.kind === 'family' ? familyPerformanceApi : portfolioHistoryApi;
    const fetcher: Promise<unknown> = isCustom
      ? api.customReturn(subject.id, new Date(customFrom), new Date(customTo))
      : api.periodReturn(subject.id, period);

    within(PORTFOLIO_WAIT_MS, fetcher)
      .then((pr) => live && setPeriodReturn(pr as PeriodReturn))
      // A missing return is not a failed dialog: the pack still prints, and
      // says the return was unavailable rather than inventing one.
      .catch((err) => live && setReturnError(failureText(err)))
      .finally(() => live && setPeriodLoading(false));
    return () => {
      live = false;
    };
  }, [subjectValue, period, isCustom, periodReady, customFrom, customTo, spec?.needsPeriod, returnKey]);

  // A subject chosen in one book must not survive a switch to the other — its
  // report would be denominated in the wrong currency.
  useEffect(() => {
    setSubjectValue('');
    setData(null);
    setDataError(null);
  }, [market]);

  // Each subject opens on its own default window: a quarter one account can
  // measure may be older than the next one.
  useEffect(() => setPickedPeriod(null), [subjectValue]);

  // Commentary is per-report-run, not per-subject: carrying one client's
  // paragraph over to the next client's pack is the worst possible bug here.
  useEffect(() => {
    setPack(null);
    setStage('idle');
    setEditingCommentary(false);
  }, [subjectValue, reportId, period, customFrom, customTo]);

  /** The pack the dialog is set to, or null while something is still to be chosen. */
  const selection = useMemo<PackSelection | null>(() => {
    const subject = subjectValue ? decodeSubject(subjectValue) : null;
    if (reportId !== 'client-review' || !subject || !periodReady) return null;
    return {
      kind: subject.kind,
      subjectId: subject.id,
      periodCode: period,
      range: isCustom ? { from: customFrom, to: customTo } : undefined,
    };
  }, [reportId, subjectValue, period, periodReady, isCustom, customFrom, customTo]);

  // The period's market commentary. Cleared first: one period's figures must
  // never sit under another's name while the new ones load.
  useEffect(() => {
    setMacroPreview(null);
    setMacro(null);
    setMacroError(null);
    setSaveMacroForAll(false);
    setMacroLoading(false);
    if (!selection || isClientLogin) return;
    let live = true;
    setMacroLoading(true);
    within(PORTFOLIO_WAIT_MS, reviewPackApi.getMacro(selection))
      .then((preview) => {
        if (!live) return;
        setMacroPreview(preview);
        // A pack may already be open by the time this arrives; its text wins.
        setMacro((current) => current ?? { format: preview.format, highlights: preview.highlights });
      })
      .catch((err) => live && setMacroError(failureText(err)))
      .finally(() => live && setMacroLoading(false));
    return () => {
      live = false;
    };
  }, [selection, isClientLogin, macroKey]);

  /** Shows a pack the server returned, with the editor on that pack's own market section. */
  const showPack = (next: ReviewPack) => {
    setPack(next);
    if (next.macro) setMacro({ format: next.macro.format, highlights: next.macro.highlights });
  };

  /** Files the market section for the whole period when the box is ticked. True when it did. */
  const saveMacroNote = async (): Promise<boolean> => {
    if (!saveMacroForAll || !macro || !selection || normaliseMacro(macro).highlights.length === 0) return false;
    setMacroPreview(await reviewPackApi.saveMacro(selection, normaliseMacro(macro)));
    setSaveMacroForAll(false);
    return true;
  };

  /** What a toast adds when the text was also saved for the period. */
  const savedFor = (saved: boolean) =>
    saved ? `Market commentary saved for all clients in ${macroPreview?.periodLabel ?? 'this period'}.` : undefined;

  /**
   * Runs the Automated Review Pack workflow — spec §66/§73. The progress
   * copy is cosmetic (the backend call is one round trip), but a manager
   * clicking Generate on a client-facing document should see it's actually
   * doing something rather than staring at a spinner for a few seconds.
   */
  const handleGenerateCommentary = async () => {
    if (!selection) return;

    setAiBusy(true);
    setStage('analyzing');
    try {
      await new Promise((r) => setTimeout(r, 350));
      setStage('macro');
      await new Promise((r) => setTimeout(r, 250));
      setStage('writing');

      const saved = await saveMacroNote();
      const sent = macro ? normaliseMacro(macro) : undefined;
      let result = await reviewPackApi.generate(selection, sent);
      // A pack that was already stored comes back as it was. Text the advisor
      // changed before opening it still has to reach it.
      if (sent && macroEdited && !sameMacro(result.macro, sent)) {
        result = await reviewPackApi.editCommentary(result.id, { macro: sent });
      }
      showPack(result);
      setStage('ready');
      if (saved) toast({ tone: 'success', title: 'Review pack ready', description: savedFor(saved) });
    } catch (err) {
      toast({ tone: 'error', title: 'Could not generate commentary', description: failureText(err) });
      setStage('idle');
    } finally {
      setAiBusy(false);
    }
  };

  const handleRegenerateCommentary = async () => {
    if (!pack) return;
    setAiBusy(true);
    setStage('writing');
    try {
      const saved = await saveMacroNote();
      showPack(await reviewPackApi.regenerate(pack.id, macro ? normaliseMacro(macro) : undefined));
      setEditingCommentary(false);
      toast({ tone: 'success', title: 'Commentary regenerated', description: savedFor(saved) });
    } catch (err) {
      toast({ tone: 'error', title: 'Could not regenerate commentary', description: failureText(err) });
    } finally {
      // Back to the pack either way: a failure leaves the old one in place.
      setStage('ready');
      setAiBusy(false);
    }
  };

  const startEditingCommentary = () => {
    if (!pack) return;
    setDraftEdits({
      portfolioCommentary: pack.portfolioCommentary ?? '',
      positioningCommentary: pack.positioningCommentary ?? '',
    });
    setEditingCommentary(true);
  };

  /** Writes the market section into the open pack, and for the period when the box is ticked. */
  const updateMacro = async () => {
    if (!pack || !macro) return;
    setAiBusy(true);
    try {
      const saved = await saveMacroNote();
      if (macroEdited) showPack(await reviewPackApi.editCommentary(pack.id, { macro: normaliseMacro(macro) }));
      toast({ tone: 'success', title: 'Market commentary updated', description: savedFor(saved) });
    } catch (err) {
      toast({ tone: 'error', title: 'Could not save the market commentary', description: failureText(err) });
    } finally {
      setAiBusy(false);
    }
  };

  const saveCommentaryEdits = async () => {
    if (!pack) return;
    setAiBusy(true);
    try {
      // Not showPack: the market editor may hold changes of its own, still unsaved.
      setPack(await reviewPackApi.editCommentary(pack.id, draftEdits));
      setEditingCommentary(false);
      toast({ tone: 'success', title: 'Commentary updated' });
    } catch {
      toast({ tone: 'error', title: 'Could not save your edits' });
    } finally {
      setAiBusy(false);
    }
  };

  const handleApproveAndDownload = async () => {
    if (!pack || !data || !analysis) return;
    await hygiene.guard(statementRows(analysis, data), approveAndDownload);
  };

  const approveAndDownload = async () => {
    if (!pack || !data) return;
    setAiBusy(true);
    try {
      // What is on screen is what gets approved, unsaved market edits included.
      await saveMacroNote();
      if (macro && macroEdited) await reviewPackApi.editCommentary(pack.id, { macro: normaliseMacro(macro) });
      const approved = await reviewPackApi.approve(pack.id);
      showPack(approved);
      await reviewPackApi.downloadPdf(approved.id, `${data.name.replace(/[^\w]+/g, '_')}-review-${approved.periodCode.replace(/[^\w]+/g, '-')}.pdf`);
      toast({ tone: 'success', title: 'Review pack approved', description: `${data.name} · PDF downloaded` });
      onClose();
    } catch {
      toast({ tone: 'error', title: 'Could not approve or download the review pack' });
    } finally {
      setAiBusy(false);
    }
  };

  const analysis: RiskAnalysis | null = useMemo(() => {
    if (!data) return null;
    return analyseRisk({
      subject: data.name,
      subjectKind: data.kind,
      currency: data.currency,
      asOf: new Date(),
      positions: data.positions,
      cashBalance: data.cashBalance,
      memberCount: data.memberCount,
    });
  }, [data]);

  const handleGenerate = async () => {
    if (!data || !reportId || !analysis) return;
    const rows = statementRows(analysis, data);
    setGenerating(true);
    try {
      await hygiene.guard(rows, (marketCaps) => generate(rows, marketCaps));
    } finally {
      setGenerating(false);
    }
  };

  const generate = async (rows: HoldingsExportRow[], marketCaps?: Record<string, MarketCapQuote>) => {
    if (!data || !reportId) return;
    setGenerating(true);
    const asOf = new Date();

    try {
      if (reportId === 'holdings-statement') {
        if (data.kind === 'family') {
          await downloadFamilyHoldingsWorkbook(data.name, rows, data.cashBalance, { marketCaps });
        } else {
          await downloadClientHoldingsWorkbook(data.name, rows, data.cashBalance, { marketCaps });
        }
      } else {
        // A client login skips the pre-export check, which is what normally
        // reads the caps; without them the cap table would be left out.
        const caps = marketCaps ?? (await fetchMarketCaps(rows));
        await downloadRiskReportPdf({
          subject: data.name,
          subjectKind: data.kind,
          currency: data.currency,
          asOf,
          positions: data.positions,
          cashBalance: data.cashBalance,
          memberCount: data.memberCount,
          // The same equity cap table the holdings workbook prints, from the
          // same rows and market caps the pre-export check just read.
          capAllocation: caps ? equityMarketCapAllocation(rows, caps) : undefined,
        });
      }

      toast({
        tone: 'success',
        title: `${spec?.title} generated`,
        description: `${data.name} · ${spec?.format} downloaded`,
      });
      onClose();
    } catch {
      toast({ tone: 'error', title: `Could not generate the ${spec?.title.toLowerCase()}` });
    } finally {
      setGenerating(false);
    }
  };

  if (!spec) return null;

  const breaches = analysis?.findings.filter((f) => f.severity === 'breach') ?? [];
  const empty = !loading && data !== null && data.positions.length === 0;

  return (
    <>
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" title={spec.title} description={spec.subtitle}>
      <div className="space-y-5">
        {/* Controls */}
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
              Subject
            </span>
            <Select
              value={subjectValue}
              onChange={(e) => setSubjectValue(e.target.value)}
              disabled={!options || options.length === 0}
              className="w-full"
            >
              {options === null && <option value="">{optionsError ? 'Not loaded' : 'Loading…'}</option>}
              {options?.length === 0 && <option value="">No clients in this book</option>}
              {options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>

          {spec.needsPeriod && (
            <label className="min-w-[200px]">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                Period
              </span>
              <Select value={period} onChange={(e) => setPickedPeriod(e.target.value)} className="w-full">
                {periods.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </label>
          )}

          {spec.needsPeriod && isCustom && (
            <>
              <Input
                type="date"
                label="From"
                value={customFrom}
                min={inceptionIso}
                max={customTo || todayIso()}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
              <Input
                type="date"
                label="To"
                value={customTo}
                min={customFrom || inceptionIso}
                max={todayIso()}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </>
          )}

          {reportId !== 'client-review' && (
            <label className="min-w-[210px]">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                Asset view
              </span>
              <AssetScopeSelect />
            </label>
          )}

          <Badge tone={spec.format === 'PDF' ? 'danger' : 'success'}>{spec.format}</Badge>
        </div>

        {reportId === 'client-review' && assetScope !== 'ALL' && (
          <p className="flex items-center gap-2 text-[12px] text-ink-tertiary">
            <Info className="h-3.5 w-3.5 shrink-0" />
            The review pack always covers the whole mandate, whatever the Asset View.
          </p>
        )}

        {spec.needsPeriod && customHint && <p className="text-[12px] leading-relaxed text-ink-tertiary">{customHint}</p>}

        {optionsError && (
          <LoadFailure
            title="The clients could not be loaded."
            detail={optionsError}
            onRetry={() => setOptionsKey((k) => k + 1)}
          />
        )}
        {householdsMissing && (
          <LoadFailure
            title="The households could not be loaded."
            detail="Only individual accounts are listed."
            onRetry={() => setOptionsKey((k) => k + 1)}
          />
        )}
        {dataError && !loading && (
          <LoadFailure
            title="The portfolio could not be loaded."
            detail={dataError}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}
        {spec.needsPeriod && periodsFailed && (
          <LoadFailure
            title="This account's older quarters could not be loaded."
            detail="The standard periods are still available."
            onRetry={() => setPeriodsKey((k) => k + 1)}
          />
        )}

        {/* Preview */}
        {(loading || (options === null && !optionsError)) && <Skeleton className="h-52 w-full" />}

        {!loading && !data && options?.length === 0 && (
          <EmptyState
            icon={<FileWarning className="h-6 w-6" />}
            title="No clients in this book"
            description="Add a client to the selected market before generating a report."
          />
        )}

        {!loading && data && analysis && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Portfolio value" value={money(analysis.portfolioValue)} />
              <Stat label="Positions" value={String(analysis.positionCount)} />
              <Stat label="Sectors" value={String(analysis.sectorCount)} />
              <Stat label="Cash & equivalents" value={formatWeight(analysis.cashWeight * 100)} />
            </div>

            {empty && (
              <div className="flex gap-3 rounded-[10px] border border-warning/30 bg-warning-soft p-4">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" />
                <div className="text-[13px] leading-relaxed text-ink-secondary">
                  <p className="mb-0.5 font-semibold text-ink">This portfolio holds no open positions</p>
                  <p>
                    The report will generate, but every exposure figure in it will read zero because
                    there is nothing held — not because the portfolio is diversified.
                  </p>
                </div>
              </div>
            )}

            {/* The risk report leads with its limits; the others lead with the book. */}
            {reportId === 'risk-report' && !empty && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Stat
                    label="Composition score"
                    value={`${analysis.score} / 100 · ${analysis.scoreBand}`}
                    tone={analysis.score < 35 ? 'danger' : analysis.score < 55 ? 'warning' : undefined}
                  />
                  <Stat label="Effective holdings" value={analysis.effectiveHoldings.toFixed(1)} />
                  <Stat
                    label="Limit checks"
                    value={breaches.length ? `${breaches.length} over limit` : 'All within limit'}
                    tone={breaches.length ? 'danger' : undefined}
                  />
                </div>

                <div className="overflow-x-auto rounded-[10px] border border-border">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                        <th className="px-3 py-2">Measure</th>
                        <th className="px-3 py-2 text-right">Reading</th>
                        <th className="px-3 py-2 text-right">Limit</th>
                        <th className="px-3 py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {analysis.findings.map((f) => (
                        <tr key={f.label}>
                          <td className="px-3 py-2 text-[13px] text-ink">{f.label}</td>
                          <td className="px-3 py-2 text-right text-[13px] font-semibold tabular-nums text-ink">
                            {f.value}
                          </td>
                          <td className="px-3 py-2 text-right text-[13px] tabular-nums text-ink-tertiary">
                            {f.limit}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Badge
                              tone={
                                f.severity === 'breach'
                                  ? 'danger'
                                  : f.severity === 'watch'
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {f.severity === 'breach'
                                ? 'Over limit'
                                : f.severity === 'watch'
                                  ? 'Approaching'
                                  : 'Within limit'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {reportId === 'client-review' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Stat
                    label="Return"
                    value={
                      periodLoading
                        ? '…'
                        : periodReturn?.returnPct == null
                          ? 'Not available'
                          : signedPct(periodReturn.returnPct)
                    }
                    tone={isLoss(periodReturn?.returnPct) ? 'danger' : undefined}
                  />
                  <Stat
                    label="Benchmark"
                    value={
                      periodReturn?.benchmark?.interim == null ? '—' : signedPct(periodReturn.benchmark.interim)
                    }
                  />
                  <Stat
                    label="Difference"
                    value={
                      periodReturn?.alpha == null ? '—' : signedPct(periodReturn.alpha)
                    }
                    tone={isLoss(periodReturn?.alpha) ? 'danger' : undefined}
                  />
                </div>

                {returnError && (
                  <LoadFailure
                    title="The return for this period could not be measured."
                    detail={returnError}
                    onRetry={() => setReturnKey((k) => k + 1)}
                  />
                )}
                {!periodLoading && !returnError && periodReady && periodReturn?.returnPct == null && (
                  <div className="flex gap-3 rounded-[10px] border border-border bg-surface-2 p-3">
                    <Info className="h-4 w-4 shrink-0 text-ink-tertiary" />
                    <p className="text-[12px] leading-relaxed text-ink-secondary">
                      {periodReturn?.returnReason ??
                        'No return could be measured for this window. The pack will say so rather than printing a zero.'}
                    </p>
                  </div>
                )}

                {!isClientLogin && selection && (
                  <MacroCommentaryEditor
                    value={macro}
                    preview={macroPreview}
                    loading={macroLoading}
                    error={macroError}
                    onRetry={() => setMacroKey((k) => k + 1)}
                    onChange={setMacro}
                    edited={macroEdited}
                    saveForAll={saveMacroForAll}
                    onSaveForAll={setSaveMacroForAll}
                    disabled={aiBusy}
                  />
                )}

                <div className="rounded-[10px] border border-border bg-surface-2 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Portfolio Commentary
                    </span>
                    {pack && (
                      <Badge tone={pack.status === 'APPROVED' ? 'success' : 'warning'}>
                        {pack.status === 'APPROVED' ? 'Approved' : pack.status}
                      </Badge>
                    )}
                  </div>

                  {stage === 'idle' && (
                    <div className="space-y-3">
                      <p className="text-[12px] leading-relaxed text-ink-secondary">
                        Generates a professional commentary from this portfolio's verified return, benchmark,
                        contributors and allocation — no numbers are invented, only written up.
                      </p>
                      {isClientLogin ? (
                        <p className="text-[12px] text-ink-tertiary">Your advisor prepares and approves the commentary.</p>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={handleGenerateCommentary}
                          disabled={aiBusy || !periodReady}
                          leftIcon={<Sparkles className="h-4 w-4" />}
                        >
                          Generate Commentary
                        </Button>
                      )}
                    </div>
                  )}

                  {(stage === 'analyzing' || stage === 'macro' || stage === 'writing') && (
                    <div className="flex items-center gap-2 py-2 text-[13px] text-ink-secondary">
                      <Skeleton className="h-4 w-4 rounded-full" />
                      {stage === 'analyzing' && 'Analyzing portfolio…'}
                      {stage === 'macro' && 'Preparing market data…'}
                      {stage === 'writing' && 'Generating commentary…'}
                    </div>
                  )}

                  {stage === 'ready' && pack && !editingCommentary && (
                    <div className="space-y-3">
                      {pack.outdated && (
                        <div className="flex gap-3 rounded-[10px] border border-warning/30 bg-warning-soft p-3">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
                          <p className="text-[12px] leading-relaxed text-ink-secondary">
                            <span className="font-semibold text-ink">This pack needs regenerating.</span> It was written
                            before its figures were matched to the Performance page, so its contributions and trades
                            may be wrong. If a client already has it, check their copy.
                          </p>
                        </div>
                      )}
                      {(macroEdited || saveMacroForAll) && (
                        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-border bg-surface p-3">
                          <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-secondary">
                            {macroEdited
                              ? 'Your market commentary changes are not in this pack yet.'
                              : `The market commentary will be saved for all clients in ${macroPreview?.periodLabel}.`}
                          </p>
                          <Button variant="outline" size="sm" onClick={updateMacro} loading={aiBusy}>
                            {macroEdited ? 'Update pack' : 'Save'}
                          </Button>
                        </div>
                      )}
                      {pack.headline && <p className="text-[13px] font-semibold text-ink">{pack.headline}</p>}

                      <CommentarySection title="Portfolio Commentary" text={pack.portfolioCommentary} />
                      <CommentarySection title="Market & Macro" text={pack.macroCommentary} />
                      <CommentarySection title="Portfolio Positioning" text={pack.positioningCommentary} />

                      {pack.keyPoints.length > 0 && (
                        <div>
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                            Key Points
                          </p>
                          <ul className="list-inside list-disc space-y-0.5 text-[13px] text-ink-secondary">
                            {pack.keyPoints.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                        <Button variant="outline" size="sm" onClick={startEditingCommentary} disabled={aiBusy}>
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" onClick={handleRegenerateCommentary} loading={aiBusy}>
                          Regenerate
                        </Button>
                        {canApprove ? (
                          <Button
                            size="sm"
                            onClick={handleApproveAndDownload}
                            loading={aiBusy}
                            leftIcon={<Download className="h-4 w-4" />}
                          >
                            Approve &amp; Download PDF
                          </Button>
                        ) : (
                          <Button size="sm" disabled title="Only an Advisor / Principal can approve a review pack">
                            Awaiting Advisor approval
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  {stage === 'ready' && pack && editingCommentary && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                          Portfolio Commentary
                        </span>
                        <Textarea
                          rows={4}
                          value={draftEdits.portfolioCommentary}
                          onChange={(e) => setDraftEdits((d) => ({ ...d, portfolioCommentary: e.target.value }))}
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                          Portfolio Positioning
                        </span>
                        <Textarea
                          rows={3}
                          value={draftEdits.positioningCommentary}
                          onChange={(e) => setDraftEdits((d) => ({ ...d, positioningCommentary: e.target.value }))}
                        />
                      </label>
                      <div className="flex items-center gap-2 border-t border-border pt-3">
                        <Button variant="outline" size="sm" onClick={() => setEditingCommentary(false)} disabled={aiBusy}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={saveCommentaryEdits} loading={aiBusy}>
                          Save
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {reportId === 'holdings-statement' && !empty && (
              <div className="overflow-x-auto rounded-[10px] border border-border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                      <th className="px-3 py-2">Holding</th>
                      <th className="px-3 py-2">Sector</th>
                      <th className="px-3 py-2 text-right">Value</th>
                      <th className="px-3 py-2 text-right">% of Sleeve</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {analysis.positions.slice(0, 8).map((p) => (
                      <tr key={p.symbol}>
                        <td className="px-3 py-2 text-[13px]">
                          <HoldingLabel symbol={p.symbol} name={p.name} maxWidth={280} />
                        </td>
                        <td className="px-3 py-2 text-[13px] text-ink-tertiary">{p.sector}</td>
                        <td className="px-3 py-2 text-right text-[13px] tabular-nums text-ink">
                          {money(p.currentValue)}
                        </td>
                        <td className="px-3 py-2 text-right text-[13px] font-semibold tabular-nums text-ink">
                          {formatWeight(p.weight * 100)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {analysis.positions.length > 8 && (
                  <p className="border-t border-border bg-surface-2 px-3 py-2 text-[12px] text-ink-tertiary">
                    Showing 8 of {analysis.positions.length} positions. The workbook contains every
                    position by asset class, the asset class summary and the equity allocation tables.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Actions — the review pack's Approve & Download button lives inline
            above instead, since that action also approves the commentary. */}
        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {reportId !== 'client-review' && (
            <Button
              onClick={handleGenerate}
              disabled={!data || generating || loading}
              loading={generating}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Download {spec.format}
            </Button>
          )}
        </div>
      </div>
    </Modal>
    {hygiene.element}
    </>
  );
}

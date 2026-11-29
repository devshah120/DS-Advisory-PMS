'use client';

/**
 * The Event Center's demerger desk: every scheme of arrangement on record for
 * the selected book, what it did to each client's lots, and (for admins) the
 * form that books a new one, amends one, or rolls one back.
 *
 * The form is preview-first. Execute stays disabled until the exact terms on
 * screen have been previewed, because a demerger rewrites cost basis across
 * every client in the firm and a typo in a percentage is invisible in two
 * number boxes. The preview shows each client's lots, with their acquisition
 * dates, before anything is written.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, GitBranch, Pencil, Plus, RotateCcw } from 'lucide-react';
import {
  demergersApi,
  type DemergerClientLine,
  type DemergerFinding,
  type DemergerInput,
  type DemergerPreview,
  type DemergerRecord,
} from '@/lib/demergers.api';
import { displayTicker, type Market } from '@/lib/market-scope';
import { cn, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { Badge, Button, Card, CardHeader, Input, Modal, Textarea, useToast } from '@/components/ui';

const STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  PROCESSED: 'success',
  APPLIED: 'success',
  READY: 'info',
  FAILED: 'danger',
  BLOCKED: 'danger',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  REVERSED: 'neutral',
};

const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

function apiError(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message : fallback;
}

// ── Form state ──────────────────────────────────────────────────────────────

interface FormState {
  parentTicker: string;
  parentCompany: string;
  renamedParentTicker: string;
  renamedParentCompany: string;
  resultingTicker: string;
  resultingCompany: string;
  recordDate: string;
  listingDate: string;
  entitlementRatio: string;
  parentCostPct: string;
  resultingCostPct: string;
  fractionCashPerShare: string;
  fractionPaymentDate: string;
  sourceUrl: string;
  notes: string;
}

const EMPTY: FormState = {
  parentTicker: '',
  parentCompany: '',
  renamedParentTicker: '',
  renamedParentCompany: '',
  resultingTicker: '',
  resultingCompany: '',
  recordDate: '',
  listingDate: '',
  entitlementRatio: '1',
  parentCostPct: '',
  resultingCostPct: '',
  fractionCashPerShare: '',
  fractionPaymentDate: '',
  sourceUrl: '',
  notes: '',
};

function fromRecord(d: DemergerRecord): FormState {
  return {
    parentTicker: displayTicker(d.parentSymbol),
    parentCompany: d.parentCompany ?? '',
    renamedParentTicker: d.renamedParentSymbol ? displayTicker(d.renamedParentSymbol) : '',
    renamedParentCompany: d.renamedParentCompany ?? '',
    resultingTicker: displayTicker(d.resultingSymbol),
    resultingCompany: d.resultingCompany ?? '',
    recordDate: d.recordDate,
    listingDate: d.listingDate ?? '',
    entitlementRatio: String(d.entitlementRatio),
    parentCostPct: String(d.parentCostPct),
    resultingCostPct: String(d.resultingCostPct),
    fractionCashPerShare: d.fractionCashPerShare != null ? String(d.fractionCashPerShare) : '',
    fractionPaymentDate: d.fractionPaymentDate ?? '',
    sourceUrl: d.sourceUrl ?? '',
    notes: '',
  };
}

function toInput(f: FormState, market: Market): DemergerInput {
  const opt = (s: string) => (s.trim() ? s.trim() : undefined);
  return {
    market,
    parentTicker: f.parentTicker.trim(),
    parentCompany: opt(f.parentCompany),
    renamedParentTicker: opt(f.renamedParentTicker),
    renamedParentCompany: opt(f.renamedParentCompany),
    resultingTicker: f.resultingTicker.trim(),
    resultingCompany: opt(f.resultingCompany),
    recordDate: f.recordDate,
    listingDate: opt(f.listingDate),
    entitlementRatio: Number(f.entitlementRatio),
    parentCostPct: Number(f.parentCostPct),
    resultingCostPct: Number(f.resultingCostPct),
    fractionCashPerShare: f.fractionCashPerShare.trim() ? Number(f.fractionCashPerShare) : undefined,
    fractionPaymentDate: opt(f.fractionPaymentDate),
    sourceUrl: opt(f.sourceUrl),
    notes: opt(f.notes),
  };
}

/** Client-side checks that only save a round trip; the API validates the same rules. */
function localErrors(f: FormState): Partial<Record<keyof FormState, string>> {
  const e: Partial<Record<keyof FormState, string>> = {};
  if (!f.parentTicker.trim()) e.parentTicker = 'Required';
  if (!f.resultingTicker.trim()) e.resultingTicker = 'Required';
  if (!f.recordDate) e.recordDate = 'Required';
  const ratio = Number(f.entitlementRatio);
  if (!(ratio > 0)) e.entitlementRatio = 'Must be greater than 0';
  const p = Number(f.parentCostPct);
  const r = Number(f.resultingCostPct);
  if (f.parentCostPct === '' || Number.isNaN(p)) e.parentCostPct = 'Required';
  if (f.resultingCostPct === '' || Number.isNaN(r)) e.resultingCostPct = 'Required';
  if (!e.parentCostPct && !e.resultingCostPct && Math.abs(p + r - 100) > 1e-6) {
    e.resultingCostPct = `Must total 100% (now ${formatNumber(p + r, 4)}%)`;
  }
  if (f.listingDate && f.recordDate && f.listingDate < f.recordDate) e.listingDate = 'Cannot precede the record date';
  if (f.fractionCashPerShare.trim() && !(Number(f.fractionCashPerShare) >= 0)) {
    e.fractionCashPerShare = 'Must be zero or more';
  }
  const paid = f.fractionPaymentDate || f.listingDate || f.recordDate;
  if (f.fractionCashPerShare.trim() && paid && paid > new Date().toISOString().slice(0, 10)) {
    e.fractionPaymentDate = 'Book fractional cash once it has been paid';
  }
  return e;
}

// ── Shared pieces ───────────────────────────────────────────────────────────

function Findings({ findings }: { findings: DemergerFinding[] }) {
  if (findings.length === 0) return null;
  return (
    <ul className="space-y-1.5">
      {findings.map((f) => (
        <li
          key={f.code}
          className={cn(
            'rounded-[8px] px-3 py-2 text-[13px]',
            f.severity === 'ERROR' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-[#b45309]',
          )}
        >
          {f.message}
        </li>
      ))}
    </ul>
  );
}

function ClientLines({
  clients,
  parentAfter,
  resulting,
  currency,
}: {
  clients: DemergerClientLine[];
  parentAfter: string;
  resulting: string;
  currency: string;
}) {
  if (clients.length === 0) {
    return <p className="text-[13px] text-ink-tertiary">No client held the parent on the record date.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13px]">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-ink-tertiary">
            <th className="py-2 pr-3">Client</th>
            <th className="py-2 pr-3 text-right">{displayTicker(parentAfter)} avg cost</th>
            <th className="py-2 pr-3 text-right">{displayTicker(resulting)} allotted</th>
            <th className="py-2 pr-3">Lots (acquired)</th>
            <th className="py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => (
            <tr key={c.clientId} className="border-b border-border/60 align-top last:border-0">
              <td className="py-2 pr-3">
                <p className="font-medium text-ink">{c.clientName}</p>
                <p className="text-xs text-ink-tertiary">{formatNumber(c.parentShares, 4)} sh on the record date</p>
              </td>
              <td className="py-2 pr-3 text-right tabular-nums">
                <span className="text-ink-tertiary">{formatCurrency(c.parentAverageCostBefore, currency)} → </span>
                <span className="text-ink">{formatCurrency(c.parentAverageCostAfter, currency)}</span>
              </td>
              <td className="py-2 pr-3 text-right tabular-nums">
                {formatNumber(c.resultingShares, 4)} sh
                <span className="block text-xs text-ink-tertiary">
                  @ {formatCurrency(c.resultingAverageCost, currency)}
                </span>
              </td>
              <td className="py-2 pr-3 text-xs text-ink-secondary">
                {c.lots.map((l, i) => (
                  <span key={i} className="block tabular-nums">
                    {displayTicker(l.ticker)} {formatNumber(l.quantity, 4)} · {formatCurrency(l.costBasis, currency)}
                    {l.acquisitionDate ? ` · ${formatDate(l.acquisitionDate)}` : ''}
                  </span>
                ))}
              </td>
              <td className="py-2">
                <Badge tone={STATUS_TONE[c.status] ?? 'neutral'} title={c.note ?? undefined}>
                  {label(c.status)}
                </Badge>
                {c.status === 'BLOCKED' && c.note && <p className="mt-1 max-w-[260px] text-xs text-danger">{c.note}</p>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── The form ────────────────────────────────────────────────────────────────

function DemergerFormModal({
  open,
  onClose,
  market,
  currency,
  editing,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  market: Market;
  currency: string;
  editing: DemergerRecord | null;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [preview, setPreview] = useState<DemergerPreview | null>(null);
  const [previewedKey, setPreviewedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<'preview' | 'execute' | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(editing ? fromRecord(editing) : EMPTY);
    setPreview(null);
    setPreviewedKey(null);
    setTouched(false);
  }, [open, editing]);

  const errors = useMemo(() => localErrors(form), [form]);
  const input = useMemo(() => toInput(form, market), [form, market]);
  const key = JSON.stringify(input);
  const canExecute = !!preview && previewedKey === key && preview.valid && !preview.blocked;

  const set = (field: keyof FormState) => (value: string) => {
    setForm((f) => {
      const next = { ...f, [field]: value };
      // The two percentages are complements; typing one fills the other.
      const n = Number(value);
      if (value !== '' && !Number.isNaN(n) && n >= 0 && n <= 100) {
        if (field === 'parentCostPct') next.resultingCostPct = String(+(100 - n).toFixed(6));
        if (field === 'resultingCostPct') next.parentCostPct = String(+(100 - n).toFixed(6));
      }
      return next;
    });
  };

  const runPreview = async () => {
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    setBusy('preview');
    try {
      const result = await demergersApi.preview(input);
      if (editing) {
        // An amendment's duplicate findings are about this very action. Its
        // client lots cannot be previewed against a ledger that already holds
        // the booking, so only the terms are checked here; the lots are
        // recomputed from the record date when it re-runs.
        const findings = result.findings.filter(
          (f) => f.code !== 'DEMERGER_EXISTS' && f.code !== 'POSSIBLE_DUPLICATE',
        );
        setPreview({
          valid: !findings.some((f) => f.severity === 'ERROR'),
          blocked: false,
          existingId: editing.id,
          findings,
          clients: [],
        });
      } else {
        setPreview(result);
      }
      setPreviewedKey(key);
    } catch (err) {
      toast({ tone: 'error', title: 'Preview failed', description: apiError(err, 'The API rejected these terms.') });
    } finally {
      setBusy(null);
    }
  };

  const execute = async () => {
    setBusy('execute');
    try {
      const result = editing ? await demergersApi.amend(editing.id, input) : await demergersApi.execute(input);
      if (result.error || result.demerger.status !== 'PROCESSED') {
        toast({
          tone: 'error',
          title: `Not booked — ${label(result.demerger.status)}`,
          description: result.error ?? result.demerger.notes ?? 'See the findings on the demerger.',
        });
      } else {
        toast({
          tone: 'success',
          title: `Demerger booked across ${result.processing?.clientsProcessed ?? 0} client(s)`,
          description: `${result.processing?.transactionsCreated ?? 0} lot rows written; holdings and cost basis updated.`,
        });
      }
      onDone();
      onClose();
    } catch (err) {
      toast({ tone: 'error', title: 'Booking failed', description: apiError(err, 'Nothing was changed.') });
    } finally {
      setBusy(null);
    }
  };

  const err = (f: keyof FormState) => (touched ? errors[f] : undefined);
  const parent = form.parentTicker.trim().toUpperCase() || 'the parent';
  const parentAfter = form.renamedParentTicker.trim().toUpperCase() || parent;
  const resulting = form.resultingTicker.trim().toUpperCase() || 'the resulting company';

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      size="2xl"
      title={editing ? `Amend demerger — ${displayTicker(editing.parentSymbol)}` : 'New demerger'}
      description={
        editing
          ? 'The booking is rolled back and re-run on the corrected terms, for every client.'
          : 'Booked for every client who held the parent at the close before the record date.'
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy !== null}>
            Cancel
          </Button>
          <Button variant="outline" onClick={runPreview} loading={busy === 'preview'} disabled={busy === 'execute'}>
            Preview
          </Button>
          <Button onClick={execute} loading={busy === 'execute'} disabled={!canExecute || busy !== null}>
            {editing ? 'Re-run with these terms' : 'Execute demerger'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Parent ticker" required placeholder="HEG" value={form.parentTicker} error={err('parentTicker')} onChange={(e) => set('parentTicker')(e.target.value)} />
          <Input label="Parent company" placeholder="HEG Limited" value={form.parentCompany} onChange={(e) => set('parentCompany')(e.target.value)} />
          <Input label="Renamed parent ticker" helper="Only if the parent changed its symbol" placeholder="HEGAM" value={form.renamedParentTicker} onChange={(e) => set('renamedParentTicker')(e.target.value)} />
          <Input label="Renamed parent company" placeholder="HEG Advanced Materials Limited" value={form.renamedParentCompany} onChange={(e) => set('renamedParentCompany')(e.target.value)} />
          <Input label="Resulting ticker" required placeholder="HEGRAPHITE" value={form.resultingTicker} error={err('resultingTicker')} onChange={(e) => set('resultingTicker')(e.target.value)} />
          <Input label="Resulting company" placeholder="HEG Limited" value={form.resultingCompany} onChange={(e) => set('resultingCompany')(e.target.value)} />
          <Input label="Record date" required type="date" value={form.recordDate} error={err('recordDate')} onChange={(e) => set('recordDate')(e.target.value)} />
          <Input label="Listing date" type="date" helper="Valued at apportioned cost until this day" value={form.listingDate} error={err('listingDate')} onChange={(e) => set('listingDate')(e.target.value)} />
          <Input label="Entitlement ratio" required type="number" step="any" min="0" rightAddon=": 1" helper="Resulting shares per parent share" value={form.entitlementRatio} error={err('entitlementRatio')} onChange={(e) => set('entitlementRatio')(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Parent cost %" required type="number" step="any" min="0" max="100" rightAddon="%" value={form.parentCostPct} error={err('parentCostPct')} onChange={(e) => set('parentCostPct')(e.target.value)} />
            <Input label="Resulting cost %" required type="number" step="any" min="0" max="100" rightAddon="%" value={form.resultingCostPct} error={err('resultingCostPct')} onChange={(e) => set('resultingCostPct')(e.target.value)} />
          </div>
          <Input
            label="Cash per fractional share"
            type="number"
            step="any"
            min="0"
            helper="Paid by the scheme trustee; leave blank until it is. Booked as a sale of each fraction."
            value={form.fractionCashPerShare}
            error={err('fractionCashPerShare')}
            onChange={(e) => set('fractionCashPerShare')(e.target.value)}
          />
          <Input
            label="Fractional cash paid on"
            type="date"
            helper="Defaults to the listing date"
            value={form.fractionPaymentDate}
            error={err('fractionPaymentDate')}
            onChange={(e) => set('fractionPaymentDate')(e.target.value)}
          />
          <Input label="Source URL" placeholder="Exchange circular or NCLT order" containerClassName="sm:col-span-2" value={form.sourceUrl} onChange={(e) => set('sourceUrl')(e.target.value)} />
          <Textarea label="Notes" rows={2} value={form.notes} onChange={(e) => set('notes')(e.target.value)} />
        </div>

        {/* Plain-English read-back: the check that catches a transposed percentage. */}
        <p className="rounded-[10px] bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-ink-secondary">
          Every client holding <b className="text-ink">{parent}</b>
          {form.recordDate ? ` at the close before ${formatDate(form.recordDate)}` : ' on the record date'} receives{' '}
          <b className="text-ink">{form.entitlementRatio || '?'}</b> {resulting} per share.{' '}
          <b className="text-ink">{form.parentCostPct || '?'}%</b> of each lot&apos;s cost stays with {parentAfter}
          {parentAfter !== parent ? ` (renamed from ${parent})` : ''}, and{' '}
          <b className="text-ink">{form.resultingCostPct || '?'}%</b> moves to {resulting}. Every lot keeps its original
          purchase date. No cash moves, so returns are unaffected.
        </p>

        {preview && (
          <div className="space-y-3">
            <Findings findings={preview.findings} />
            {previewedKey !== key && (
              <p className="text-[13px] text-[#b45309]">The terms changed since this preview. Preview again to execute.</p>
            )}
            {editing ? (
              preview.valid && (
                <p className="text-[13px] text-ink-secondary">
                  Terms check out. Re-running rolls back the current booking and rebuilds every client&apos;s lots
                  from the record date on these terms.
                </p>
              )
            ) : (
              <ClientLines
                clients={preview.clients}
                parentAfter={form.renamedParentTicker || form.parentTicker}
                resulting={form.resultingTicker}
                currency={currency}
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

// ── The panel ───────────────────────────────────────────────────────────────

export function DemergerPanel({ market, currency, canManage }: { market: Market; currency: string; canManage: boolean }) {
  const { toast } = useToast();
  const [items, setItems] = useState<DemergerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DemergerRecord | null>(null);
  const [rollingBack, setRollingBack] = useState<DemergerRecord | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await demergersApi.list(market));
    } catch {
      toast({ tone: 'error', title: 'Failed to load demergers' });
    } finally {
      setLoading(false);
    }
  }, [market, toast]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const confirmRollback = async () => {
    if (!rollingBack) return;
    setBusy(true);
    try {
      const r = await demergersApi.rollback(rollingBack.id, reason || undefined);
      toast({
        tone: 'success',
        title: 'Demerger rolled back',
        description: `${r.clientsReversed} client(s) restored; ${r.transactionsDeleted} lot rows removed.`,
      });
      setRollingBack(null);
      setReason('');
      await load();
    } catch (err) {
      toast({ tone: 'error', title: 'Rollback refused', description: apiError(err, 'Nothing was changed.') });
    } finally {
      setBusy(false);
    }
  };

  // Hidden for a non-admin when there is nothing to show: the calendar below is the page.
  if (!loading && items.length === 0 && !canManage) return null;

  return (
    <Card padding="md">
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-ink-tertiary" />
            Demergers
          </span>
        }
        subtitle="Schemes of arrangement: cost apportionment, parent renames and resulting-company lots, booked firm-wide"
        action={
          canManage ? (
            <Button
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              New demerger
            </Button>
          ) : undefined
        }
      />

      <div className="mt-4 divide-y divide-border">
        {loading && <p className="py-3 text-[13px] text-ink-tertiary">Loading…</p>}
        {!loading && items.length === 0 && (
          <p className="py-3 text-[13px] text-ink-tertiary">No demergers recorded for this book.</p>
        )}
        {items.map((d) => {
          const open = expanded === d.id;
          const booked = d.status === 'PROCESSED';
          return (
            <div key={d.id} className="py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  className="inline-flex min-w-0 items-center gap-2 text-left"
                  onClick={() => setExpanded(open ? null : d.id)}
                >
                  {open ? <ChevronDown className="h-4 w-4 shrink-0 text-ink-tertiary" /> : <ChevronRight className="h-4 w-4 shrink-0 text-ink-tertiary" />}
                  <span className="font-semibold text-ink">
                    {displayTicker(d.parentSymbol)} → {displayTicker(d.parentSymbolAfter)} + {displayTicker(d.resultingSymbol)}
                  </span>
                </button>
                <Badge tone={STATUS_TONE[d.status] ?? 'warning'} dot>
                  {label(d.status)}
                </Badge>
                <span className="text-[13px] text-ink-secondary tabular-nums">
                  Record {formatDate(d.recordDate)} · Listed {d.listingDate ? formatDate(d.listingDate) : 'not yet'} ·{' '}
                  {formatNumber(d.parentCostPct, 2)}% / {formatNumber(d.resultingCostPct, 2)}% · {formatNumber(d.entitlementRatio, 4)}:1 ·{' '}
                  {d.clients.filter((c) => c.status === 'APPLIED').length} client(s)
                </span>
                {canManage && (
                  <span className="ml-auto inline-flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setEditing(d);
                        setFormOpen(true);
                      }}
                    >
                      Amend
                    </Button>
                    {booked && (
                      <Button size="sm" variant="ghost" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => setRollingBack(d)}>
                        Roll back
                      </Button>
                    )}
                  </span>
                )}
              </div>

              {d.status === 'FAILED' && d.notes && <p className="mt-2 text-[13px] text-danger">{d.notes}</p>}

              {open && (
                <div className="mt-3 space-y-3 pl-6">
                  {(d.renamedParentCompany || d.resultingCompany) && (
                    <p className="text-[13px] text-ink-secondary">
                      {d.parentCompany ?? displayTicker(d.parentSymbol)}
                      {d.renamedParentCompany ? ` continues as ${d.renamedParentCompany}` : ''}
                      {d.resultingCompany ? `; resulting company ${d.resultingCompany}` : ''}.
                    </p>
                  )}
                  <ClientLines clients={d.clients} parentAfter={d.parentSymbolAfter} resulting={d.resultingSymbol} currency={currency} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <DemergerFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        market={market}
        currency={currency}
        editing={editing}
        onDone={load}
      />

      <Modal
        isOpen={!!rollingBack}
        onClose={() => setRollingBack(null)}
        title="Roll back this demerger?"
        description="Removes every lot row it wrote and restores each client's parent holding and cost. The record is kept, marked cancelled."
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setRollingBack(null)} disabled={busy}>
              Keep it
            </Button>
            <Button variant="danger" onClick={confirmRollback} loading={busy}>
              Roll back
            </Button>
          </div>
        }
      >
        <Input label="Reason" placeholder="e.g. wrong cost split" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </Card>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Badge, Input } from '@/components/ui';
import type { ActionType, Confidence, HubEvent, SourceOutcome } from '@/lib/ca-hub.api';
import { addsShares, fieldsFor, isSwap, ratioInWords, typeLabel, type TermsForm } from '@/lib/ca-terms';
import type { Market } from '@/lib/market-scope';
import { importError } from '@/lib/universal-import.api';
import { formatCurrency } from '@/lib/utils';

const SOURCES: Record<string, string> = {
  massive: 'Massive',
  eodhd: 'EODHD',
  alphavantage: 'Alpha Vantage',
  sec: 'SEC',
  sec_edgar: 'SEC EDGAR',
  nse_csv: 'NSE file',
  bse_csv: 'BSE file',
  yahoo: 'Yahoo',
  fmp: 'FMP',
  finnhub: 'Finnhub',
  manual: 'Entered by hand',
};
export const sourceName = (s: string) => SOURCES[s] ?? s;

const FIELDS: Record<string, string> = {
  newRatio: 'Ratio',
  oldRatio: 'Ratio',
  exDate: 'Ex-date',
  effectiveDate: 'Effective date',
  recordDate: 'Record date',
  paymentDate: 'Payment date',
  cashAmount: 'Amount',
  newSymbol: 'New symbol',
  currency: 'Currency',
};
export const fieldName = (f: string) => FIELDS[f] ?? f;

const LOCALE: Record<Market, string> = { INDIA: 'en-IN', US: 'en-US' };
export const shares = (n: number, market: Market) => n.toLocaleString(LOCALE[market], { maximumFractionDigits: 4 });

/** Per-share figures run to a tenth of a cent, which two decimals would hide. */
export function perShare(n: number, currency: string, decimals = 6): string {
  if (Number(n.toFixed(2)) === n) return formatCurrency(n, currency);
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: decimals }).format(n);
}
export const averageCost = (n: number, currency: string) => perShare(n, currency, 4);

/** A source's figure as it reported it. Dates arrive as ISO strings. */
export const figure = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? v.slice(0, 10) : String(v));

/** The terms in one line, for a table cell. */
export function termsInShort(e: HubEvent): string {
  const { details: d, currency } = e;
  const money = currency ?? (e.market === 'INDIA' ? 'INR' : 'USD');
  if (e.ratioLabel) return e.ratioLabel;
  if (e.actionType === 'DEMERGER' || e.actionType === 'SPIN_OFF') {
    if (d.entitlementRatio === undefined || d.resultingCostPct === undefined) return 'Terms missing';
    return `${d.entitlementRatio}:1, ${d.resultingCostPct}% of cost`;
  }
  if (isSwap(e.actionType)) {
    const parts = [d.exchangeRatio ? `${d.exchangeRatio} shares` : '', d.cashPerShare ? perShare(d.cashPerShare, money) : ''].filter(Boolean);
    return parts.length ? `${parts.join(' + ')} per share` : 'Terms missing';
  }
  if (e.actionType === 'RIGHTS_ISSUE') {
    if (!d.subscriptionRatio) return 'Terms missing';
    return `${Number(d.subscriptionRatio.toFixed(4))} per share${d.subscriptionPrice ? ` at ${perShare(d.subscriptionPrice, money)}` : ''}`;
  }
  if (e.cashAmount) return `${perShare(e.cashAmount, money)} a share`;
  return e.actionType === 'TICKER_CHANGE' ? '' : 'Terms missing';
}

export const TypeBadge = ({ type }: { type: ActionType }) => <Badge tone="brand" className="whitespace-nowrap">{typeLabel(type)}</Badge>;

export function SourceBadges({ event }: { event: Pick<HubEvent, 'sources'> }) {
  return (
    <div className="flex flex-wrap gap-1">
      {event.sources.map((s) =>
        s.url ? (
          <a key={s.source} href={s.url} target="_blank" rel="noopener noreferrer" title="Open the source">
            <Badge className="whitespace-nowrap">
              {sourceName(s.source)}
              <ExternalLink className="h-3 w-3" />
            </Badge>
          </a>
        ) : (
          <Badge key={s.source} className="whitespace-nowrap">{sourceName(s.source)}</Badge>
        ),
      )}
    </div>
  );
}

const CONFIDENCE: Record<Confidence, { label: string; tone: 'success' | 'info' | 'warning' }> = {
  high: { label: 'High', tone: 'success' },
  medium: { label: 'Medium', tone: 'info' },
  needs_review: { label: 'Needs review', tone: 'warning' },
};
export function ConfidenceBadge({ event }: { event: Pick<HubEvent, 'confidence' | 'confidenceScore' | 'hasConflict'> }) {
  if (event.hasConflict) return <Badge tone="danger" className="whitespace-nowrap">Sources disagree</Badge>;
  const c = CONFIDENCE[event.confidence];
  return <Badge tone={c.tone} className="whitespace-nowrap" title={`Score ${event.confidenceScore} of 100`}>{c.label}</Badge>;
}

/** What each source did, in a sentence each. */
export const outcomeLine = (o: SourceOutcome) =>
  `${sourceName(o.source)}: ${o.note && o.checked === 0 ? o.note : `${o.checked} checked, ${o.found} new${o.note ? `. ${o.note}` : ''}`}`;

/** The message after one ticker was synced. With no source switched on, nothing was looked up. */
export const syncToast = (outcomes: SourceOutcome[]) => ({
  ...(outcomes.some((o) => o.checked > 0) ? { tone: 'success' as const, title: 'Ticker checked' } : { tone: 'warning' as const, title: 'Nothing was checked' }),
  description: outcomes.map(outcomeLine).join(' · '),
});

/* ── Terms ───────────────────────────────────────────────────────────────── */

const LABELS: Record<keyof TermsForm, string> = {
  exDate: 'Ex-Date',
  recordDate: 'Record Date',
  paymentDate: 'Payment Date',
  newRatio: 'New Shares',
  oldRatio: 'For Every',
  cashAmount: 'Amount per Share',
  newSymbol: 'New Symbol',
  newCompany: 'New Company',
  entitlementRatio: 'New Shares per Share Held',
  resultingCostPct: 'Cost Moved to New Company',
  exchangeRatio: 'New Shares per Share Held',
  cashPerShare: 'Cash per Share Held',
  cashCostPct: 'Cost Covered by the Cash',
  subscriptionRatio: 'Rights per Share Held',
  subscriptionPrice: 'Subscription Price',
};
const REQUIRED: Array<keyof TermsForm> = ['exDate', 'newRatio', 'oldRatio', 'cashAmount', 'entitlementRatio', 'resultingCostPct', 'subscriptionRatio', 'subscriptionPrice'];

function helperFor(field: keyof TermsForm, type: ActionType): string | undefined {
  switch (field) {
    case 'oldRatio':
      return addsShares(type) ? 'shares held' : 'old shares';
    case 'newRatio':
      return addsShares(type) ? 'added to the holding' : 'replacing the old ones';
    case 'resultingCostPct':
      return 'From the company’s cost apportionment or Form 8937';
    case 'cashCostPct':
      return 'Only when shares are received as well';
    case 'subscriptionRatio':
      return '1 for every 10 held is 0.1';
    case 'cashAmount':
      return type === 'BUYBACK' ? 'The buyback price' : 'Before tax';
    default:
      return undefined;
  }
}

/** The figures one kind of action has. The same fields correct an event and add one. */
export function TermsFields({
  type,
  form,
  errors,
  disabled,
  onChange,
  className,
}: {
  type: ActionType;
  form: TermsForm;
  /** Shown as given, so pass none until the user has tried to continue. */
  errors: Partial<Record<keyof TermsForm, string>>;
  disabled?: boolean;
  onChange: (form: TermsForm) => void;
  className?: string;
}) {
  const words = ratioInWords(type, form);
  return (
    <div className={className}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fieldsFor(type).map((f) => {
          const date = f.endsWith('Date');
          const word = f === 'newSymbol' || f === 'newCompany';
          return (
            <Input
              key={f}
              label={LABELS[f]}
              type={date ? 'date' : word ? 'text' : 'number'}
              {...(date || word ? {} : { inputMode: 'decimal' as const, min: 0, step: 'any' })}
              rightAddon={f.endsWith('Pct') ? '%' : undefined}
              maxLength={f === 'newSymbol' ? 20 : word ? 200 : undefined}
              required={REQUIRED.includes(f) || (f === 'newSymbol' && !isSwap(type))}
              helper={helperFor(f, type)}
              error={errors[f]}
              disabled={disabled}
              value={form[f]}
              onChange={(e) => onChange({ ...form, [f]: e.target.value })}
            />
          );
        })}
      </div>
      {words && <p className="mt-2 text-[13px] text-ink-secondary">{words} Total cost stays the same.</p>}
    </div>
  );
}

/* ── Loading ─────────────────────────────────────────────────────────────── */

/** Loads `read()` and reloads on demand. A slower earlier answer never replaces a later one. */
export function useLoad<T>(read: () => Promise<T>, enabled = true) {
  const run = useRef(0);
  const latest = useRef(read);
  latest.current = read;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);

  const reload = useCallback(async () => {
    const mine = ++run.current;
    setLoading(true);
    try {
      const d = await latest.current();
      if (mine !== run.current) return;
      setData(d);
      setError(null);
    } catch (err) {
      if (mine === run.current) setError(importError(err));
    } finally {
      if (mine === run.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) reload();
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      run.current += 1;
    };
  }, [enabled, reload]);

  return { data, error, loading, reload };
}

/** Before → after, or the one figure when it does not change. */
export function Change({ before, after, show }: { before: number; after: number; show: (n: number) => string }) {
  const same = show(before) === show(after);
  return (
    <span className="whitespace-nowrap tabular-nums">
      {same ? <span className="text-ink-secondary">{show(before)}</span> : (
        <>
          <span className="text-ink-tertiary">{show(before)}</span>
          <span className="mx-1 text-ink-tertiary">→</span>
          <span className="font-semibold text-ink">{show(after)}</span>
        </>
      )}
    </span>
  );
}

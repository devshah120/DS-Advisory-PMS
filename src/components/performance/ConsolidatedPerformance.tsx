'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Globe2, Info, RefreshCw } from 'lucide-react';
import { Button, Card, CardHeader, Input, Select, Skeleton } from '@/components/ui';
import { FlagIcon } from '@/components/ui/FlagIcon';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { AssetScopeSelect, useAssetScope } from '@/components/layout/AssetScopeContext';
import { SubjectSelect } from '@/components/holdings/ConsolidatedHoldings';
import { CapitalReconciliation, ReturnHeadline, returnBasis, signedPct } from '@/components/performance/ReturnBasis';
import { cn, formatCurrency, formatSignedCurrency, formatSignedPct } from '@/lib/utils';
import { MARKET_BENCHMARKS, MARKET_META, baseMarketFor } from '@/lib/market-scope';
import { DEFAULT_INCEPTION_ISO, isUsableRange, rangeHint, todayIso } from '@/lib/custom-range';
import type { PeriodOption } from '@/lib/portfolio-history.api';
import {
  consolidatedApi,
  type ConsolidatedPeriodReturn,
  type ConsolidatedSubject,
  type WindowReturn,
} from '@/lib/consolidated.api';
import { familiesApi } from '@/lib/families.api';
import { clientsApi } from '@/lib/clients.api';
import type { Client, Family } from '@/types';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

const tone = (v: number | null | undefined) =>
  v == null ? 'text-ink-tertiary' : v >= 0 ? 'text-emerald-600' : 'text-rose-600';

/**
 * Performance in the Global Consolidated view: the whole book, a household
 * (which may hold an NRI's US and Indian accounts) or one account, measured
 * as ONE account in the base currency.
 *
 * Same engine and same rules as the household sheet: one XIRR over the
 * merged flows, every flow converted at the USD/INR rate on its own day, the
 * benchmark priced on those same base-currency flows. What this sheet adds is
 * the split the reader asked for: how much of the return the assets earned in
 * their own currencies, and how much the currency added or took away.
 *
 * Matrix, attribution and the growth curve are single-book views and are not
 * repeated here; each book's own sheet has them.
 */
export function ConsolidatedPerformancePage() {
  const { baseCurrency: base, ready } = useMarket();
  const { scope } = useAssetScope();
  const baseMarket = baseMarketFor(base);
  const benchmarks = MARKET_BENCHMARKS[baseMarket];

  const [subject, setSubject] = useState<ConsolidatedSubject>('book');
  const [families, setFamilies] = useState<Family[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [period, setPeriod] = useState<string>('FYTD');
  const [options, setOptions] = useState<PeriodOption[]>([]);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState<string>(todayIso);
  const [compare, setCompare] = useState<string | null>(null);

  const [r, setR] = useState<ConsolidatedPeriodReturn | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!ready) return;
    Promise.all([
      familiesApi.list().catch(() => [] as Family[]),
      clientsApi.list({ limit: 500 }).catch(() => [] as Client[]),
    ]).then(([f, c]) => {
      setFamilies(f);
      setClients(c);
    });
  }, [ready]);

  // A different base currency means a different calendar and index set.
  useEffect(() => setCompare(null), [base]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    consolidatedApi
      .periods(base, subject)
      .then((p) => {
        if (cancelled) return;
        setOptions(p);
        if (p.length && !p.some((o) => o.code === period)) setPeriod(p[0].code);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, subject, ready]);

  const inceptionIso = options[0]?.inceptionIso ?? DEFAULT_INCEPTION_ISO;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    // Wait for a complete custom range rather than measuring a half-typed year.
    if (period === 'CUSTOM' && !isUsableRange(customFrom, customTo, inceptionIso)) {
      setR(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const window =
      period === 'CUSTOM' ? { from: new Date(customFrom), to: new Date(customTo) } : { period };
    consolidatedApi
      .periodReturn(base, subject, window, compare ?? undefined, scope)
      .then((data) => !cancelled && setR(data))
      .catch((e: any) => {
        if (cancelled) return;
        setR(null);
        setError(e?.response?.data?.message || 'Could not load consolidated performance');
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, subject, period, customFrom, customTo, compare, scope, reload, ready]);

  usePageHeading({
    title: 'Performance',
    subtitle: `Global Consolidated · one money-weighted return in ${base}, split into asset return and FX effect`,
    actions: (
      <>
        <SubjectSelect value={subject} onChange={setSubject} families={families} clients={clients} />
        <AssetScopeSelect />
        <Button
          size="md"
          leftIcon={<RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />}
          disabled={loading}
          onClick={() => setReload((t) => t + 1)}
        >
          Refresh
        </Button>
      </>
    ),
  });

  const grouped = useMemo(() => {
    const out: Array<{ group: string; items: PeriodOption[] }> = [];
    for (const o of options) {
      const last = out[out.length - 1];
      if (last && last.group === o.group) last.items.push(o);
      else out.push({ group: o.group, items: [o] });
    }
    return out;
  }, [options]);

  const benchmarkLabel = (code: string | null | undefined) =>
    benchmarks.find((b) => b.code === code)?.label ?? code ?? 'Benchmark';
  const customHint = period === 'CUSTOM' ? rangeHint(customFrom, customTo, inceptionIso) : null;

  const selector = (
    <div className="flex flex-wrap items-end gap-3">
      <Select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
        {grouped.length === 0 ? (
          <option value="FYTD">Year to date</option>
        ) : (
          grouped.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.items.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          ))
        )}
      </Select>
      <Select
        aria-label="Compare against"
        value={compare ?? r?.assignedBenchmarkCode ?? ''}
        onChange={(e) => setCompare(e.target.value && e.target.value !== r?.assignedBenchmarkCode ? e.target.value : null)}
      >
        {!r?.assignedBenchmarkCode && !compare && <option value="">{base} benchmark</option>}
        {benchmarks.map((b) => (
          <option key={b.code} value={b.code}>
            vs {b.label}
            {b.code === r?.assignedBenchmarkCode ? ` (${base} default)` : ''}
          </option>
        ))}
      </Select>
      {period === 'CUSTOM' && (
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
      {customHint && <p className="w-full text-[12px] text-ink-tertiary">{customHint}</p>}
    </div>
  );

  if (loading && !r) {
    return (
      <div className="space-y-6">
        <div className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <Skeleton className="h-9 w-56" />
            {selector}
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
        <div className="card p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <CardHeader
            title={r ? `${r.familyName} · ${r.label}` : 'Consolidated performance'}
            subtitle={
              r ? (
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <Globe2 className="h-3.5 w-3.5" />
                  {r.memberCount} {r.memberCount === 1 ? 'account' : 'accounts'} · in {r.baseCurrency}
                  <span className="text-ink-tertiary">·</span>
                  {fmtDate(r.from)} → {fmtDate(r.to)}
                  <span className="text-ink-tertiary">·</span>
                  {r.periodDays} days
                </span>
              ) : (
                'Select a period'
              )
            }
          />
          {selector}
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            <p className="text-[13px] text-ink-secondary">{error}</p>
          </div>
        )}

        {r && (
          <>
            <Notes r={r} />
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ReturnHeadline r={r} unavailable={r.returnReason} />
              <Tile
                label={r.benchmark ? `${benchmarkLabel(r.benchmark.code)} return` : 'Benchmark'}
                value={
                  returnBasis(r).benchmark !== null
                    ? `${signedPct(returnBasis(r).benchmark!)}${returnBasis(r).suffix}`
                    : r.benchmark
                      ? 'Not available'
                      : 'None set'
                }
                valueTone={tone(returnBasis(r).benchmark)}
                hint={r.benchmark ? `Cash-flow matched, in ${r.baseCurrency}` : undefined}
              />
              <Tile
                label="Alpha"
                value={returnBasis(r).alpha !== null ? `${signedPct(returnBasis(r).alpha!)}${returnBasis(r).suffix}` : 'Not available'}
                valueTone={tone(returnBasis(r).alpha)}
                hint={returnBasis(r).alpha !== null ? 'Total return in base currency over benchmark' : undefined}
              />
              <Tile
                label="Net worth (securities)"
                value={formatCurrency(r.closingValue, r.baseCurrency)}
                hint={`Net gain ${formatSignedCurrency(r.closingValue - r.openingValue - r.netFlows, r.baseCurrency)}`}
              />
            </div>
            {r.benchmark?.reason && <p className="mt-3 text-[12px] text-amber-600">{r.benchmark.reason}</p>}
          </>
        )}
      </Card>

      {r && (
        <>
          <CurrencySplit r={r} />
          {r.books.length > 0 && <BookBreakdown r={r} />}
          {r.members.length > 1 && <AccountBreakdown r={r} />}
          <CapitalReconciliation
            r={r}
            currency={r.baseCurrency}
            benchmarkLabel={r.benchmark ? benchmarkLabel(r.benchmark.code) : null}
            consolidated
          />
        </>
      )}
    </div>
  );
}

function Notes({ r }: { r: ConsolidatedPeriodReturn }) {
  const notes: string[] = [];
  if (r.daysClamped > 0 && r.nominalFrom) {
    notes.push(
      `Measured from inception (the ${fmtDate(r.from)} close); ${r.label} would open on the ` +
        `${fmtDate(r.nominalFrom)} close — ${r.daysClamped} days excluded.`,
    );
  }
  if (r.openPeriod) notes.push(`Period open — measured to ${fmtDate(r.to)}.`);
  for (const e of r.lateEntrants) {
    notes.push(`${e.clientName} onboarded ${fmtDate(e.entryDate)}; transferred-in balance treated as a capital inflow.`);
  }
  if (r.fx.closing.status === 'stale') {
    notes.push(`The closing USD/INR rate is a stored close from ${r.fx.closing.rateDate}: no live rate was available.`);
  }
  if (!notes.length) return null;
  return (
    <div className="mt-4 space-y-2">
      {notes.map((n) => (
        <div key={n} className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-[12px] leading-relaxed text-amber-900">{n}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * Asset return + FX effect = total, on the window's own basis (period return
 * under a year, p.a. from a year), and the same split in money.
 */
function CurrencySplit({ r }: { r: ConsolidatedPeriodReturn }) {
  const annual = returnBasis(r).annual;
  const ca = r.currencyAttribution;
  const suffix = annual ? ' p.a.' : '';
  const asset = annual ? ca.assetAnnualizedReturnPct : ca.assetReturnPct;
  const fx = annual ? ca.fxEffectAnnualizedPct : ca.fxEffectPct;
  const total = annual ? r.annualizedReturnPct : r.returnPct;
  const base = r.baseCurrency;
  const usd = r.fx.usdChangePct;
  const pts = (v: number) => `${formatSignedPct(v * 100).slice(0, -1)} pts`;

  return (
    <Card>
      <CardHeader
        title="Where the return came from"
        subtitle={`Asset return in each holding's own currency, and what the USD/INR move added in ${base}`}
      />
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Tile
          label="Asset return"
          value={asset !== null ? `${signedPct(asset)}${suffix}` : 'Not available'}
          valueTone={tone(asset)}
          hint={`${formatSignedCurrency(ca.assetGain, base)} · at constant currency`}
        />
        <Tile
          label="FX effect"
          value={fx !== null ? `${pts(fx)}${suffix}` : 'Not available'}
          valueTone={tone(fx)}
          hint={`${formatSignedCurrency(ca.fxGain, base)} · USD/INR translation`}
        />
        <Tile
          label={`Total return in ${base}`}
          value={total !== null ? `${signedPct(total)}${suffix}` : 'Not available'}
          valueTone={tone(total)}
          hint={`${formatSignedCurrency(ca.gain, base)} · asset + FX`}
        />
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-ink-tertiary">
        USD/INR {r.fx.opening.rate.toFixed(2)} on {fmtDate(r.fx.opening.rateDate)} →{' '}
        {r.fx.closing.rate.toFixed(2)} on {fmtDate(r.fx.closing.rateDate)}
        {usd !== null && (
          <>
            {' '}
            · the dollar {usd >= 0 ? 'strengthened' : 'weakened'} {Math.abs(usd * 100).toFixed(2)}% against the rupee
          </>
        )}
        . Every flow is converted at the spot rate on its own day ({r.fx.source}); the asset return holds the
        rate at the closing level, so the difference is the currency&apos;s alone. The SBI TT buying card is the
        tax rate and is not used here.
      </p>
    </Card>
  );
}

function BookBreakdown({ r }: { r: ConsolidatedPeriodReturn }) {
  const annual = returnBasis(r).annual;
  const pick = (w: WindowReturn) => (annual ? w.annualizedReturnPct : w.returnPct);
  const base = r.baseCurrency;
  const th = 'pb-2 text-right font-medium';
  const td = 'py-2.5 text-right tabular-nums text-ink-secondary';
  return (
    <Card>
      <CardHeader title="By book" subtitle={`Each book in its own currency and in ${base}`} />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead>
            <tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-ink-tertiary">
              <th className="pb-2 font-medium">Book</th>
              <th className={th}>Closing (local)</th>
              <th className={th}>Opening ({base})</th>
              <th className={th}>Net flows</th>
              <th className={th}>Closing ({base})</th>
              <th className={th}>Weight</th>
              <th className={th}>Net gain</th>
              <th className={th}>{annual ? 'Local p.a.' : 'Local return'}</th>
              <th className={th}>{annual ? `${base} p.a.` : `In ${base}`}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {r.books.map((b) => (
              <tr key={b.market}>
                <td className="py-2.5">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <FlagIcon market={b.market} />
                    {MARKET_META[b.market].label}
                    <span className="text-[11px] font-normal text-ink-tertiary">
                      {b.accounts} {b.accounts === 1 ? 'account' : 'accounts'}
                    </span>
                  </span>
                </td>
                <td className={td}>{formatCurrency(b.closingValueLocal, b.currency)}</td>
                <td className={td}>{formatCurrency(b.openingValue, base)}</td>
                <td className={td}>{formatSignedCurrency(b.netFlows, base)}</td>
                <td className={td}>{formatCurrency(b.closingValue, base)}</td>
                <td className={td}>{(b.weight * 100).toFixed(1)}%</td>
                <td className={cn(td, 'font-semibold', tone(b.gain))}>{formatSignedCurrency(b.gain, base)}</td>
                <td className={cn(td, tone(pick(b.local)))}>{pick(b.local) !== null ? signedPct(pick(b.local)!) : '—'}</td>
                <td className={cn(td, 'font-semibold', tone(pick(b.base)))}>
                  {pick(b.base) !== null ? signedPct(pick(b.base)!) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function AccountBreakdown({ r }: { r: ConsolidatedPeriodReturn }) {
  const annual = returnBasis(r).annual;
  const base = r.baseCurrency;
  const th = 'pb-2 text-right font-medium';
  const td = 'py-2.5 text-right tabular-nums text-ink-secondary';
  const totalGain = r.members.reduce((s, m) => s + m.gain, 0);
  const withheld = (m: ConsolidatedPeriodReturn['members'][number]) => (annual && m.xirrNote) || m.returnReason;
  return (
    <Card>
      <CardHeader
        title="By account"
        subtitle="Each account's own-currency return (its own sheet's figure) beside its return in the base currency"
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead>
            <tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-ink-tertiary">
              <th className="pb-2 font-medium">Account</th>
              <th className={th}>Closing (local)</th>
              <th className={th}>Closing ({base})</th>
              <th className={th}>Weight</th>
              <th className={th}>Net gain ({base})</th>
              <th className={th}>{annual ? 'Local p.a.' : 'Local return'}</th>
              <th className={th}>{annual ? `${base} p.a.` : `In ${base}`}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {r.members.map((m) => {
              const local = annual ? m.local.annualizedReturnPct : m.local.returnPct;
              const inBase = annual ? m.annualizedReturnPct : m.returnPct;
              const market = m.currency === 'INR' ? 'INDIA' : 'US';
              return (
                <tr key={m.clientId}>
                  <td className="py-2.5">
                    <span className="flex items-center gap-2 font-semibold text-ink">
                      <FlagIcon market={market} />
                      {m.clientName}
                    </span>
                    {m.sinceDate && (
                      <span className="block pl-7 text-[11px] font-normal text-ink-tertiary">Since {fmtDate(m.sinceDate)}</span>
                    )}
                  </td>
                  <td className={td}>{formatCurrency(m.local.closingValue, m.currency)}</td>
                  <td className={td}>{formatCurrency(m.closingValue, base)}</td>
                  <td className={td}>{(m.weight * 100).toFixed(1)}%</td>
                  <td className={cn(td, 'font-semibold', tone(m.gain))}>{formatSignedCurrency(m.gain, base)}</td>
                  <td className={cn(td, tone(local))} title={local === null ? withheld(m) : undefined}>
                    {local !== null ? signedPct(local) : annual ? 'n/a' : '—'}
                  </td>
                  <td className={cn(td, 'font-semibold', tone(inBase))} title={inBase === null ? withheld(m) : undefined}>
                    {inBase !== null ? signedPct(inBase) : annual ? 'n/a' : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border font-semibold text-ink">
              <td className="pt-2.5">{r.familyName}</td>
              <td />
              <td className="pt-2.5 text-right tabular-nums">{formatCurrency(r.closingValue, base)}</td>
              <td className="pt-2.5 text-right tabular-nums">100.0%</td>
              <td className={cn('pt-2.5 text-right tabular-nums', tone(totalGain))}>{formatSignedCurrency(totalGain, base)}</td>
              <td />
              <td className={cn('pt-2.5 text-right tabular-nums', tone(annual ? r.annualizedReturnPct : r.returnPct))}>
                {(annual ? r.annualizedReturnPct : r.returnPct) !== null
                  ? signedPct((annual ? r.annualizedReturnPct : r.returnPct)!)
                  : '—'}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-ink-tertiary">
        The consolidated return is one XIRR over every account&apos;s converted flows, not an average of the rows;
        net gains sum exactly.
      </p>
    </Card>
  );
}

function Tile({ label, value, valueTone, hint }: { label: string; value: string; valueTone?: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-[12px] font-medium uppercase tracking-wide text-ink-tertiary">{label}</p>
      <p className={cn('mt-2 text-[20px] font-semibold tabular-nums tracking-tight', valueTone ?? 'text-ink')}>{value}</p>
      {hint && <p className="mt-1 text-[12px] text-ink-tertiary">{hint}</p>}
    </div>
  );
}

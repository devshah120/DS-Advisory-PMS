'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Globe2, RefreshCw } from 'lucide-react';
import { Button, Card, EmptyState, Select, Skeleton, useToast } from '@/components/ui';
import { FlagIcon } from '@/components/ui/FlagIcon';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { AssetScopeSelect, useAssetScope } from '@/components/layout/AssetScopeContext';
import { AssetClassSummary } from '@/components/holdings/AssetClassSummary';
import { AllocationBasisToggle, useAllocationBasis } from '@/components/holdings/GroupedHoldingsTable';
import {
  ASSET_CLASS_LABEL,
  SECTION_ORDER,
  assetClassOf,
  classValues,
  formatWeight,
  shareOf,
  type AssetClass,
} from '@/lib/allocation';
import { inAssetScope } from '@/lib/asset-class';
import { cn, formatCompactCurrency, formatCurrency, formatSignedCurrency } from '@/lib/utils';
import { MARKET_META } from '@/lib/market-scope';
import {
  consolidatedApi,
  type ConsolidatedHoldings as ConsolidatedHoldingsData,
  type ConsolidatedPosition,
  type ConsolidatedSubject,
} from '@/lib/consolidated.api';
import { familiesApi } from '@/lib/families.api';
import { clientsApi } from '@/lib/clients.api';
import type { Client, Family } from '@/types';

/**
 * Holdings in the Global Consolidated view: both books, one base currency.
 *
 * Who: the whole book, one household (which may now hold an NRI's US and
 * Indian accounts together), or one account. Each position keeps its own
 * currency for price, value and P&L, with its value converted at today's
 * USD/INR spot rate beside it, so a reader can always see both the asset and
 * what it is worth in the base currency.
 *
 * Allocation follows the house two-tier rule (allocation.ts): the Asset Class
 * Summary is against the whole portfolio, cash included; each position is
 * against its own sleeve, or the whole, by the same toggle as the book view.
 */
export function ConsolidatedHoldings() {
  const { toast } = useToast();
  const { baseCurrency: base, ready } = useMarket();
  const { scope } = useAssetScope();
  const [basis, setBasis] = useAllocationBasis();

  const [subject, setSubject] = useState<ConsolidatedSubject>('book');
  const [families, setFamilies] = useState<Family[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [data, setData] = useState<ConsolidatedHoldingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // Every household and account the login can open, in both books.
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

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    consolidatedApi
      .holdings(base, subject)
      .then((d) => !cancelled && setData(d))
      .catch((e: any) => {
        if (cancelled) return;
        setData(null);
        setError(e?.response?.data?.message || 'Could not load the consolidated holdings');
        toast({ tone: 'error', title: 'Could not load the consolidated holdings' });
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, subject, reload, ready]);

  usePageHeading({
    title: 'Holdings',
    subtitle: `Global Consolidated · India and US books in ${base} at the USD/INR spot rate`,
    actions: (
      <>
        <SubjectSelect value={subject} onChange={setSubject} families={families} clients={clients} />
        <AssetScopeSelect />
        <Button
          size="md"
          variant="outline"
          leftIcon={<RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />}
          disabled={loading}
          onClick={() => setReload((t) => t + 1)}
        >
          Refresh
        </Button>
      </>
    ),
  });

  const classOf = (p: ConsolidatedPosition): AssetClass =>
    assetClassOf({
      symbol: p.ticker,
      name: p.company,
      sector: p.sector,
      assetCategory: p.assetCategory,
      instrumentType: p.instrumentType,
    });

  // Tier 1 reads every position and the cash; the table below follows the Asset View.
  const summary = useMemo(
    () =>
      data
        ? classValues(data.positions, (p) => ({ assetClass: classOf(p), value: p.marketValueBase }), data.totals.cash)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data],
  );

  const rows = useMemo(() => {
    if (!data) return [];
    const shown = scope === 'ALL' ? data.positions : data.positions.filter((p) => inAssetScope(p.ticker, scope));
    return shown.map((p) => ({ p, assetClass: classOf(p) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, scope]);

  if (loading && !data) return <HoldingsSkeleton />;

  if (error || !data) {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
          <p className="text-[13px] text-ink-secondary">{error ?? 'Nothing to show.'}</p>
        </div>
      </Card>
    );
  }

  // Sleeves for the table: the shown rows, plus cash when the whole book is shown.
  const cash = scope === 'ALL' ? data.totals.cash : 0;
  const sleeves = classValues(rows, (r) => ({ assetClass: r.assetClass, value: r.p.marketValueBase }), cash);
  const whole = Object.values(sleeves).reduce((s, v) => s + v, 0);
  const weightOf = (r: (typeof rows)[number]) =>
    basis === 'sleeve' ? shareOf(r.p.marketValueBase, sleeves[r.assetClass]) : shareOf(r.p.marketValueBase, whole);

  return (
    <div className="space-y-6">
      <SummaryStrip data={data} />

      {summary && (
        <AssetClassSummary values={summary} currency={base} title={`Asset Class Summary · ${data.subject.name} in ${base}`} />
      )}

      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-[15px] font-semibold text-ink">Positions · both books</p>
            <p className="text-[12px] text-ink-tertiary">
              Price, value and P&amp;L in each security&apos;s own currency; value also in {base} at{' '}
              {data.fx.rate.toFixed(2)} ₹/$.
            </p>
          </div>
          <AllocationBasisToggle value={basis} onChange={setBasis} />
        </div>

        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No open positions" description="Nothing is held in this selection." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-ink-tertiary">
                  <th className="px-5 py-2.5 font-medium">Security</th>
                  <th className="px-3 py-2.5 text-right font-medium">Quantity</th>
                  <th className="px-3 py-2.5 text-right font-medium">Price</th>
                  <th className="px-3 py-2.5 text-right font-medium">Value (local)</th>
                  <th className="px-3 py-2.5 text-right font-medium">Value ({base})</th>
                  <th className="px-3 py-2.5 text-right font-medium">Unrealised P&amp;L</th>
                  <th className="px-5 py-2.5 text-right font-medium">
                    {basis === 'sleeve' ? '% of Sleeve' : '% of Total'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {SECTION_ORDER.map((cls) => {
                  const section = rows.filter((r) => r.assetClass === cls);
                  // Ledger cash sits in the Cash sleeve, as on the book view.
                  const ledgerCash = cls === 'CASH' ? cash : 0;
                  if (!section.length && ledgerCash <= 0) return null;
                  const value = section.reduce((s, r) => s + r.p.marketValueBase, 0) + ledgerCash;
                  return (
                    <Fragment key={cls}>
                      <tr className="bg-surface-2">
                        <td className="px-5 py-2 text-[12px] font-semibold uppercase tracking-wide text-ink-secondary" colSpan={4}>
                          {ASSET_CLASS_LABEL[cls]} · {section.length}
                        </td>
                        <td className="px-3 py-2 text-right text-[12px] font-semibold tabular-nums text-ink">
                          {formatCurrency(value, base)}
                        </td>
                        <td />
                        <td className="px-5 py-2 text-right text-[12px] font-semibold tabular-nums text-ink">
                          {formatWeight(basis === 'sleeve' ? (value > 0 ? 100 : 0) : shareOf(value, whole))}
                        </td>
                      </tr>
                      {section.map((r) => (
                        <PositionRow key={r.p.key} p={r.p} base={base} weight={weightOf(r)} />
                      ))}
                      {ledgerCash > 0 && (
                        <tr className="border-t border-border">
                          <td className="px-5 py-2.5" colSpan={4}>
                            <span className="font-semibold text-ink">Cash balance</span>
                            <span className="block text-[11px] text-ink-tertiary">
                              {data.accounts
                                .filter((a) => a.cash > 0)
                                .map((a) => `${a.name} ${formatCompactCurrency(a.cash, a.currency)}`)
                                .join(' · ')}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-ink">
                            {formatCurrency(ledgerCash, base)}
                          </td>
                          <td />
                          <td className="px-5 py-2.5 text-right tabular-nums text-ink">
                            {formatWeight(basis === 'sleeve' ? shareOf(ledgerCash, sleeves.CASH) : shareOf(ledgerCash, whole))}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border font-semibold text-ink">
                  <td className="px-5 py-3" colSpan={4}>
                    Total{scope !== 'ALL' ? ' (this Asset View)' : ''}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(whole, base)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatSignedCurrency(
                      rows.reduce((s, r) => s + r.p.unrealizedPnLBase, 0),
                      base,
                    )}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">{formatWeight(whole > 0 ? 100 : 0)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function PositionRow({ p, base, weight }: { p: ConsolidatedPosition; base: string; weight: number }) {
  const pnlTone = p.unrealizedPnL >= 0 ? 'text-emerald-600' : 'text-rose-600';
  return (
    <tr className="border-t border-border">
      <td className="px-5 py-2.5">
        {/* Name first, ticker small below (house style), with the book's flag. */}
        <span className="flex items-center gap-2">
          <FlagIcon market={p.market} />
          <span className="min-w-0">
            <span className="block max-w-[320px] truncate font-semibold text-ink" title={p.company}>
              {p.company}
            </span>
            <span className="block text-[11px] text-ink-tertiary">
              {p.displayTicker}
              {p.accounts > 1 && (
                <span title={p.holders.map((h) => h.clientName).join(', ')}> · {p.accounts} accounts</span>
              )}
              {p.accounts === 1 && <span> · {p.holders[0]?.clientName}</span>}
              {p.priceFetchFailed && <span className="ml-1 text-amber-600">· stored price</span>}
            </span>
          </span>
        </span>
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums text-ink-secondary">
        {p.quantity.toLocaleString('en-US', { maximumFractionDigits: 4 })}
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums text-ink-secondary">{formatCurrency(p.currentPrice, p.currency)}</td>
      <td className="px-3 py-2.5 text-right tabular-nums text-ink-secondary">{formatCurrency(p.marketValue, p.currency)}</td>
      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-ink">{formatCurrency(p.marketValueBase, base)}</td>
      <td className={cn('px-3 py-2.5 text-right tabular-nums', pnlTone)}>
        {formatSignedCurrency(p.unrealizedPnL, p.currency)}
        <span className="block text-[11px]">
          {p.unrealizedPnLPercent >= 0 ? '+' : ''}
          {p.unrealizedPnLPercent.toFixed(2)}%
        </span>
      </td>
      <td className="px-5 py-2.5 text-right tabular-nums text-ink">{formatWeight(weight)}</td>
    </tr>
  );
}

/** Total, securities, cash, the book split and the rate every figure was converted at. */
function SummaryStrip({ data }: { data: ConsolidatedHoldingsData }) {
  const base = data.currency;
  const fx = data.fx;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card padding="md">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-ink-secondary">
          <Globe2 className="h-3.5 w-3.5 text-brand" />
          {data.subject.name} · Net worth
        </p>
        <p className="value-display mt-2 text-[24px] font-semibold text-ink">{formatCurrency(data.totals.portfolioValue, base)}</p>
        <p className="mt-1 text-[12px] text-ink-tertiary">
          Securities {formatCompactCurrency(data.totals.marketValue, base)} · Cash{' '}
          {formatCompactCurrency(data.totals.cash, base)}
        </p>
        <p className="mt-3 text-[12px] text-ink-tertiary" title={fx.source}>
          Converted at USD/INR <span className="font-semibold tabular-nums text-ink">{fx.rate.toFixed(2)}</span>{' '}
          ({fx.status === 'live' ? 'live spot' : fx.status === 'stale' ? `stale, ${fx.rateDate}` : `close ${fx.rateDate}`})
        </p>
      </Card>
      {data.books.map((b) => (
        <Card key={b.market} padding="md">
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-ink-secondary">
            <FlagIcon market={b.market} />
            {MARKET_META[b.market].label} book
            <span className="ml-auto tabular-nums normal-case text-ink-tertiary">{formatWeight(b.weight * 100)}</span>
          </p>
          <p className="value-display mt-2 text-[20px] font-semibold text-ink">{formatCurrency(b.portfolioValueBase, base)}</p>
          {b.currency !== base && (
            <p className="text-[12px] tabular-nums text-ink-tertiary">{formatCurrency(b.portfolioValue, b.currency)}</p>
          )}
          <p className="mt-1 text-[12px] text-ink-tertiary">
            {b.accounts} {b.accounts === 1 ? 'account' : 'accounts'} · cash {formatCompactCurrency(b.cash, b.currency)}
          </p>
        </Card>
      ))}
    </div>
  );
}

/**
 * Who to consolidate. Households first (the level a review opens on), marked
 * when they span both books; then every account, grouped by book.
 */
export function SubjectSelect({
  value,
  onChange,
  families,
  clients,
}: {
  value: ConsolidatedSubject;
  onChange: (s: ConsolidatedSubject) => void;
  families: Family[];
  clients: Client[];
}) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value as ConsolidatedSubject)} aria-label="Consolidate">
      <option value="book">All accounts · both books</option>
      {families.length > 0 && (
        <optgroup label="Households">
          {families.map((f) => {
            const total = f.totalMemberCount ?? f.memberCount;
            const spans = (f.otherBookMembers?.length ?? 0) > 0;
            return (
              <option key={f.id} value={`family:${f.id}`}>
                {f.name} · {total} {total === 1 ? 'account' : 'accounts'}
                {spans ? ' · India + US' : ''}
              </option>
            );
          })}
        </optgroup>
      )}
      {(['INDIA', 'US'] as const).map((m) => {
        const own = clients.filter((c) => c.market === m);
        if (!own.length) return null;
        return (
          <optgroup key={m} label={`${MARKET_META[m].label} accounts (${MARKET_META[m].currency})`}>
            {own.map((c) => (
              <option key={c.id} value={`client:${c.id}`}>
                {c.name}
              </option>
            ))}
          </optgroup>
        );
      })}
    </Select>
  );
}

function HoldingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-4 h-7 w-40" />
            <Skeleton className="mt-3 h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="card p-5">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="mt-4 h-2.5 w-full" />
      </div>
      <div className="card p-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="mt-2 h-9 w-full" />
        ))}
      </div>
    </div>
  );
}

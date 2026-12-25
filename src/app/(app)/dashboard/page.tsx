'use client';

import { useEffect, useMemo, useState } from 'react';
import { Landmark, Users, TrendingUp, TrendingDown, Briefcase, PiggyBank, Globe2 } from 'lucide-react';
import { dashboardApi } from '@/lib/dashboard.api';
import {
  consolidatedApi,
  type ConsolidatedHoldings,
  type ConsolidatedOverview,
} from '@/lib/consolidated.api';
import { assetClassOf, classValues, formatWeight, overviewAum, shareOf } from '@/lib/allocation';
import { AssetClassSummary } from '@/components/holdings/AssetClassSummary';
import { FlagIcon } from '@/components/ui/FlagIcon';
import { MARKET_META } from '@/lib/market-scope';
import { clampZero, formatCompactCurrency, formatCurrency, formatDate, formatSignedPct, cn } from '@/lib/utils';
import { DashboardOverview, MarketQuote, HoldingMover, ClientMover, ClientYtd } from '@/types';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { useSession } from '@/components/layout/SessionContext';
import { Card, CardHeader, StatCard, Skeleton, useToast } from '@/components/ui';
import { SectorPieChart, TopHoldingsList } from '@/components/charts';

export default function DashboardPage() {

  const { toast } = useToast();
  // `market` here is the SELECTED BOOK (US / India); `quotes` is the index and
  // commodity strip. They were both called "market" before the second book
  // existed, which is exactly the sort of collision worth naming away.
  const { market, meta, ready: marketReady, isGlobal, baseCurrency } = useMarket();
  usePageHeading({
    title: 'Portfolio Overview',
    subtitle: isGlobal
      ? `Global Consolidated: India and US books in ${baseCurrency} at the USD/INR spot rate`
      : 'Consolidated performance across all managed accounts',
  });
  // Client-portal logins (role `viewer`) only ever see their own book, so a
  // firm-wide client count is meaningless to them — drop the card entirely
  // rather than show a number that doesn't describe their world.
  const { role } = useSession();
  const isClientLogin = role === 'viewer';
  /** One book's rollup, or both books converted into the base currency (Global view). */
  const [overview, setOverview] = useState<DashboardOverview | ConsolidatedOverview | null>(null);
  /** Global view only: every position, for the Asset Class Summary in the base currency. */
  const [globalHoldings, setGlobalHoldings] = useState<ConsolidatedHoldings | null>(null);
  const consolidated = overview && 'books' in overview ? overview : null;
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [marketLoading, setMarketLoading] = useState(true);

  // Currency comes from the RESPONSE, not the selector: mid-switch the selector
  // already reads INDIA while `overview` still holds the US payload, and
  // labelling dollars as rupees for even one frame is worse than a late relabel.
  const currency = overview?.currency ?? meta.currency;

  useEffect(() => {
    // Wait for the persisted book to load, so a saved India selection issues one
    // request for India rather than flashing the US book first.
    if (!marketReady) return;
    let mounted = true;
    setOverviewLoading(true);
    setOverview(null);
    setGlobalHoldings(null);
    // The Global view's rollup is both books' own dashboards, converted on the
    // server; its asset classes come from the consolidated positions.
    if (isGlobal) {
      consolidatedApi
        .holdings(baseCurrency, 'book')
        .then((h) => mounted && setGlobalHoldings(h))
        .catch(() => undefined);
    }
    (isGlobal ? consolidatedApi.overview(baseCurrency) : dashboardApi.overview(market))
      .then((data) => mounted && setOverview(data))
      .catch(() => mounted && toast({ tone: 'error', title: 'Failed to load portfolio overview' }))
      .finally(() => mounted && setOverviewLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, marketReady, isGlobal, baseCurrency]);

  useEffect(() => {
    if (!marketReady) return;
    let mounted = true;
    setMarketLoading(true);
    (isGlobal ? consolidatedApi.marketOverview() : dashboardApi.marketOverview(market))
      .then((data) => mounted && setQuotes(data))
      .catch(() => mounted && toast({ tone: 'error', title: 'Failed to load market overview' }))
      .finally(() => mounted && setMarketLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, marketReady, isGlobal]);

  /** Each account's YTD by client id. Undefined while loading, null when it failed. */
  const [clientYtd, setClientYtd] = useState<Map<string, ClientYtd> | null | undefined>(undefined);
  useEffect(() => {
    if (!marketReady) return;
    let mounted = true;
    setClientYtd(undefined);
    Promise.all((isGlobal ? (['INDIA', 'US'] as const) : [market]).map((m) => dashboardApi.clientYtd(m)))
      .then((books) => mounted && setClientYtd(new Map(books.flat().map((r) => [r.clientId, r]))))
      .catch(() => mounted && setClientYtd(null));
    return () => {
      mounted = false;
    };
  }, [market, marketReady, isGlobal]);

  /** Tier 1 allocation of both books, in the base currency (allocation.ts rules). */
  const globalClasses = useMemo(
    () =>
      globalHoldings
        ? classValues(
            globalHoldings.positions,
            (p) => ({
              assetClass: assetClassOf({
                symbol: p.ticker,
                name: p.company,
                sector: p.sector,
                assetCategory: p.assetCategory,
                instrumentType: p.instrumentType,
              }),
              value: p.marketValueBase,
            }),
            globalHoldings.totals.cash,
          )
        : null,
    [globalHoldings],
  );

  // The server returns this book's indices followed by the shared commodities,
  // so split on the count rather than a hardcoded 4 — the two books need not
  // track the same number of indices.
  const indices = quotes.filter((q) => q.symbol.startsWith('^'));
  const commodities = quotes.filter((q) => !q.symbol.startsWith('^'));

  return (
    <>
      <div className="space-y-6">
        {/* ---- KPI row ----
            Client logins drop the Total Clients card, leaving three — one
            column short of a Total Clients column would sit empty in the
            4-column staff layout, so those sessions get a 3-column grid
            instead. */}
        <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2', isClientLogin ? 'lg:grid-cols-3' : 'lg:grid-cols-4')}>
          {overviewLoading || !overview ? (
            <>
              <KpiSkeleton />
              <KpiSkeleton />
              {!isClientLogin && <KpiSkeleton />}
              <KpiSkeleton />
            </>
          ) : (
            <>
              <StatCard
                index={0}
                label="Total AUM"
                value={overviewAum(overview)}
                format={(n) => formatCompactCurrency(n, currency)}
                title={formatCurrency(overviewAum(overview), currency)}
                icon={<Landmark className="h-4 w-4" />}
                accent="brand"
                sublabel="Holdings + cash"
              />
              <StatCard
                index={1}
                label="Deployable Cash"
                value={overview.totalCash}
                format={(n) => formatCompactCurrency(n, currency)}
                title={formatCurrency(overview.totalCash, currency)}
                icon={<PiggyBank className="h-4 w-4" />}
                accent="neutral"
                sublabel={
                  overviewAum(overview) > 0
                    ? `${formatWeight(shareOf(overview.totalCash, overviewAum(overview)))} of AUM`
                    : undefined
                }
              />
              {!isClientLogin && (
                <StatCard
                  index={2}
                  label="Total Clients"
                  value={overview.numClients}
                  format={(n) => String(n)}
                  icon={<Users className="h-4 w-4" />}
                  accent="neutral"
                />
              )}
              <StatCard
                index={3}
                label="Holdings"
                value={overview.numHoldings}
                format={(n) => String(n)}
                icon={<Briefcase className="h-4 w-4" />}
                accent="neutral"
              />
            </>
          )}
        </div>

        {/* ---- Global view: where the net worth sits, and in what ---- */}
        {isGlobal && (
          // Stacked, not side by side: the asset-class strip needs the full
          // width to show four money figures without truncating them.
          <div className="grid grid-cols-1 gap-6">
            <NetWorthSplit overview={consolidated} loading={overviewLoading} />
            {globalClasses ? (
              <AssetClassSummary
                values={globalClasses}
                currency={currency}
                title={`Asset Class Summary · Both books in ${currency}`}
                // Total AUM already heads the page.
                showTotal={false}
              />
            ) : (
              <div className="card p-5">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="mt-4 h-2.5 w-full" />
                <Skeleton className="mt-6 h-16 w-full" />
              </div>
            )}
          </div>
        )}

        {/* ---- Gainers / losers ---- */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <MoverCard
            title="Top Gainers"
            rows={overview?.topGainers}
            loading={overviewLoading}
            positive
            currency={currency}
          />
          <MoverCard
            title="Top Losers"
            rows={overview?.topLosers}
            loading={overviewLoading}
            positive={false}
            currency={currency}
          />
        </div>

        {/* ---- Sector allocation / Top holdings ---- */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
          <Card className="flex h-full flex-col">
            <CardHeader
              title="Sector Allocation"
              subtitle="Combined holdings across every client, ETFs looked through to underlying sectors"
            />
            <div className="mt-4 flex-1">
              {overviewLoading || !overview ? (
                <div className="flex h-full min-h-[320px] items-center justify-center">
                  <Skeleton className="h-[220px] w-[220px] rounded-full" />
                </div>
              ) : (
                <SectorPieChart allocation={overview.sectorAllocation} />
              )}
            </div>
          </Card>

          <Card className="flex h-full flex-col">
            <CardHeader
              title="Top Holdings"
              subtitle="Top 10 stocks across every client, as a share of total AUM"
            />
            <div className="mt-4 flex-1">
              {overviewLoading || !overview ? (
                <div className="space-y-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-9 w-full" />
                  ))}
                </div>
              ) : (
                <TopHoldingsList holdings={overview.topHoldings} />
              )}
            </div>
          </Card>
        </div>

        {/* ---- Market overview ----
            Client logins get one full-width card: their own portfolio's day
            change belongs here instead of in a separate "Client Day Change"
            card, since that card's per-client breakdown has nothing to show
            them beyond the single row that is already their own account. */}
        <div className={cn('grid grid-cols-1 items-stretch gap-6', !isClientLogin && 'lg:grid-cols-2')}>
          <Card>
            <CardHeader title="Market Overview" subtitle="Indices and commodities, daily and year-to-date" />
            <div className="mt-5 space-y-6">
              {isClientLogin && (
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-tertiary">Your Portfolio</p>
                  <ClientMoversTable
                    rows={overview?.clientMovers}
                    ytd={clientYtd}
                    loading={overviewLoading}
                    currency={currency}
                  />
                </div>
              )}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-tertiary">Indices</p>
                <QuoteTable quotes={indices} loading={marketLoading} />
              </div>
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-tertiary">Commodities</p>
                <QuoteTable quotes={commodities} loading={marketLoading} />
              </div>
            </div>
          </Card>

          {!isClientLogin && (
            <Card className="flex flex-col">
              <CardHeader title="Client Day Change" subtitle="Each client's portfolio, today vs. prior close and year-to-date" />
              <div className="mt-4">
                <ClientMoversTable
                  rows={overview?.clientMovers}
                  ytd={clientYtd}
                  loading={overviewLoading}
                  currency={currency}
                />
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * The Global view's split by book: each book in its own currency and in the
 * base currency, its share of total AUM, and the rate every figure on the page
 * was converted at, so nobody has to wonder which rate that was. The total
 * itself is the Total AUM card above, and is not repeated here.
 */
function NetWorthSplit({ overview, loading }: { overview: ConsolidatedOverview | null; loading: boolean }) {
  if (loading || !overview) {
    return (
      <div className="card p-5">
        <Skeleton className="h-3 w-48" />
        <Skeleton className="mt-4 h-8 w-40" />
        <Skeleton className="mt-5 h-14 w-full" />
      </div>
    );
  }
  const base = overview.currency;
  const fx = overview.fx;
  return (
    <Card padding="md">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-ink-secondary">
          <Globe2 className="h-3.5 w-3.5 text-brand" />
          Net Worth by Book · Holdings + cash in {base}
        </p>
        <p className="text-xs text-ink-tertiary" title={fx.source}>
          USD/INR <span className="font-semibold tabular-nums text-ink">{fx.rate.toFixed(2)}</span>
          <span className="ml-1">
            · {fx.status === 'live' ? 'live spot' : fx.status === 'stale' ? `stale, ${fx.rateDate}` : `close ${fx.rateDate}`}
          </span>
        </p>
      </div>

      <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-3">
        {overview.books.map((b, i) => (
          <div
            key={b.market}
            style={{ width: `${b.weight * 100}%`, background: i === 0 ? '#1B365D' : '#83A2CB' }}
            title={`${MARKET_META[b.market].label} ${(b.weight * 100).toFixed(2)}%`}
          />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {overview.books.map((b) => (
          <div key={b.market} className="rounded-xl border border-border p-3">
            <p className="flex items-center gap-2 text-[12px] font-medium text-ink-secondary">
              <FlagIcon market={b.market} />
              {MARKET_META[b.market].label} book
              <span className="ml-auto tabular-nums text-ink-tertiary">{(b.weight * 100).toFixed(2)}%</span>
            </p>
            <p className="mt-1.5 text-[16px] font-semibold tabular-nums text-ink">
              {formatCompactCurrency(b.portfolioValueBase, base)}
            </p>
            {b.currency !== base && (
              <p className="text-[11px] tabular-nums text-ink-tertiary">
                {formatCompactCurrency(b.portfolioValue, b.currency)} in {b.currency}
              </p>
            )}
            <p className="text-[11px] text-ink-tertiary">
              {b.accounts} {b.accounts === 1 ? 'account' : 'accounts'} · {b.holdings ?? 0} holdings
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function KpiSkeleton() {
  return (
    <div className="card p-5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-7 w-32" />
    </div>
  );
}

function MoverCard({
  title,
  rows,
  loading,
  positive,
  currency,
}: {
  title: string;
  rows?: HoldingMover[];
  loading: boolean;
  positive: boolean;
  currency: string;
}) {
  return (
    <Card>
      <CardHeader
        title={title}
        subtitle="1-day change across all holdings"
        action={
          positive ? (
            <TrendingUp className="h-4 w-4 text-success" />
          ) : (
            <TrendingDown className="h-4 w-4 text-danger" />
          )
        }
      />
      <div className="mt-4 space-y-1">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))
        ) : !rows || rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-tertiary">No data available</p>
        ) : (
          rows.map((row) => (
            <div key={row.ticker + row.clientId} className="flex items-center justify-between border-b border-border py-2.5 last:border-0">
              <div>
                <p className="text-sm font-semibold text-ink">
                  {row.displayTicker ?? row.ticker}
                </p>
                <p className="max-w-[220px] truncate text-xs text-ink-tertiary">{row.company}</p>
              </div>
              <div className="text-right">
                <p className={cn('text-sm font-semibold tabular-nums', clampZero(row.changePercent) >= 0 ? 'text-success' : 'text-danger')}>
                  {formatSignedPct(row.changePercent)}
                </p>
                <p className="text-xs text-ink-tertiary tabular-nums">
                  {/* In the Global view each price stays in its own currency. */}
                  {formatCurrency(row.currentPrice, row.currency ?? currency)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function QuoteTable({ quotes, loading }: { quotes: MarketQuote[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  if (quotes.length === 0) {
    return <p className="py-4 text-sm text-ink-tertiary">No data available</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[300px] text-sm">
        <thead>
          <tr className="text-left text-xs font-medium text-ink-secondary">
            <th className="pb-2">Name</th>
            <th className="pb-2 text-right">Price</th>
            <th className="pb-2 text-right">Day</th>
            <th className="pb-2 text-right">YTD</th>
          </tr>
        </thead>
        <tbody>
          {quotes.map((q) => (
            <tr key={q.code} className="border-t border-border">
              <td className="py-2.5 font-medium text-ink">{q.label}</td>
              <td className="py-2.5 text-right tabular-nums text-ink">
                {/* Per-quote currency: an Indian book's gold is still quoted in USD. */}
                {q.currentPrice != null ? formatCurrency(q.currentPrice, q.currency) : '—'}
              </td>
              <ChangeCell value={q.dayChangePercent} />
              <ChangeCell value={q.ytdChangePercent} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClientMoversTable({
  rows,
  ytd,
  loading,
  currency,
}: {
  rows?: ClientMover[];
  ytd: ReadonlyMap<string, ClientYtd> | null | undefined;
  loading: boolean;
  currency: string;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  if (!rows || rows.length === 0) {
    return <p className="py-4 text-sm text-ink-tertiary">No data available</p>;
  }
  // The Indian book's year is the financial year, from 1 April; both books
  // together have no one name for it.
  const labels = new Set(rows.map((r) => ytd?.get(r.clientId)?.label).filter(Boolean));
  const yearLabel = labels.size === 1 ? [...labels][0] : 'YTD';
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[340px] text-sm">
        <thead>
          <tr className="text-left text-xs font-medium text-ink-secondary">
            <th className="pb-2">Client</th>
            <th className="pb-2 text-right" title="Invested market value, without cash">Value</th>
            <th className="pb-2 text-right">Day</th>
            <th className="pb-2 text-right">{yearLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.clientId} className="border-t border-border">
              <td className="py-2.5 font-medium text-ink">
                <span className="flex items-center gap-2">
                  {r.market && <FlagIcon market={r.market} />}
                  {r.clientName}
                </span>
              </td>
              <td className="py-2.5 text-right tabular-nums text-ink">
                {formatCurrency(r.marketValue, currency)}
              </td>
              <ChangeCell value={r.changePercent} />
              {ytd === undefined ? (
                <td className="py-2.5 pl-3">
                  <Skeleton className="ml-auto h-4 w-12" />
                </td>
              ) : (
                <YtdCell ytd={ytd?.get(r.clientId)} />
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** An account's year, starred when it is measured from the baseline rather than the year's first day. */
function YtdCell({ ytd }: { ytd?: ClientYtd }) {
  if (!ytd || ytd.returnPct === null) {
    return <ChangeCell value={null} title={ytd?.reason ?? 'Could not be loaded'} />;
  }
  const from = ytd.from ? formatDate(ytd.from) : null;
  return (
    <ChangeCell
      value={ytd.returnPct * 100}
      mark={ytd.clampedToInception ? '*' : undefined}
      title={
        ytd.clampedToInception
          ? `Since inception: measured from ${from}, where this account's record starts, not from the start of the year`
          : from
            ? `Measured from ${from}`
            : undefined
      }
    />
  );
}

function ChangeCell({ value, title, mark }: { value: number | null; title?: string; mark?: string }) {
  if (value == null) {
    return <td className="py-2.5 text-right text-ink-tertiary" title={title}>—</td>;
  }
  return (
    <td
      title={title}
      className={cn('py-2.5 text-right font-semibold tabular-nums', clampZero(value) >= 0 ? 'text-success' : 'text-danger')}
    >
      {formatSignedPct(value)}
      {mark}
    </td>
  );
}

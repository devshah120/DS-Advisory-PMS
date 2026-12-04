'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Drawer, Skeleton } from '@/components/ui';
import { marketApi } from '@/lib/market.api';
import { cn, formatCurrency, formatSignedCurrency, formatSignedPct } from '@/lib/utils';
import { displayTicker, MARKET_META, type Market } from '@/lib/market-scope';
import { holdingLabel, isMutualFundSymbol } from '@/lib/asset-class';
import { toTradingViewSymbol } from '@/utils/tvSymbolMapper';
import { TradingViewWidget } from './TradingViewWidget';
import { PriceHistoryChart } from './PriceHistoryChart';

/** What the opener's clients hold of the name, for the header. */
export interface HeldPosition {
  /** Whose position it is: a client, a household, or "6 accounts". */
  owner: string;
  quantity: number;
  averageCost: number;
  value: number;
  pnl: number;
}

export interface TearSheetSubject {
  ticker: string;
  company?: string | null;
  market: Market;
  held?: HeldPosition | null;
  /**
   * The TradingView symbol, when the opener knows it from the exchange's own
   * files; null when there is none. Left out, it is worked out from the ticker.
   */
  tvSymbol?: string | null;
  /** Ways back to our own data on this name ("Holders", "Cost breakdown"). */
  actions?: Array<{ label: string; onClick: () => void }>;
}

type Tab = 'overview' | 'fundamentals' | 'profile';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'overview', label: 'Overview & Chart' },
  { value: 'fundamentals', label: 'Fundamentals & Valuation' },
  { value: 'profile', label: 'Company Profile' },
];

/**
 * One stock on one panel: what our clients hold, then TradingView's quote,
 * chart, fundamentals and profile. Mutual funds and stocks not on BSE have no
 * TradingView embed, so they get the house price history instead.
 */
export function StockTearSheetDrawer({ subject, onClose }: { subject: TearSheetSubject | null; onClose: () => void }) {
  // Kept through the closing animation, so the panel slides out with its content.
  const [shown, setShown] = useState(subject);
  if (subject && subject !== shown) setShown(subject);

  return (
    <Drawer isOpen={!!subject} onClose={onClose} width={680} header={shown && <TearSheetHeader s={shown} />}>
      {shown && <TearSheetBody key={`${shown.market}:${shown.ticker}`} s={shown} />}
    </Drawer>
  );
}

function TearSheetHeader({ s }: { s: TearSheetSubject }) {
  const currency = MARKET_META[s.market].currency;
  const fund = isMutualFundSymbol(s.ticker);
  const { held } = s;
  const cost = held ? held.averageCost * held.quantity : 0;

  return (
    <>
      <h2 className="truncate text-[18px] font-semibold tracking-tight">
        {fund ? holdingLabel(s.ticker, s.company) : displayTicker(s.ticker)}
      </h2>
      <p className="mt-0.5 truncate text-[13px] text-white/75">{fund ? s.ticker : s.company}</p>

      {held && (
        <>
          <dl className="mt-4 flex flex-wrap justify-between gap-x-5 gap-y-3 border-t sm:grid sm:grid-cols-3 sm:gap-4 border-white/20 pt-3">
            <HeaderFigure label={fund ? 'Units' : 'Qty'} value={held.quantity.toLocaleString(MARKET_META[s.market].locale, { maximumFractionDigits: 3 })} />
            <HeaderFigure label="Avg cost" value={formatCurrency(held.averageCost, currency)} />
            <HeaderFigure
              label="Current P&L"
              value={formatSignedCurrency(held.pnl, currency)}
              hint={cost > 0 ? formatSignedPct((held.pnl / cost) * 100) : undefined}
            />
          </dl>
          <p className="mt-2 text-[12px] text-white/75">Held by {held.owner}</p>
        </>
      )}

      {!!s.actions?.length && (
        <div className="mt-3 flex flex-wrap gap-2">
          {s.actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={a.onClick}
              className="rounded-lg border border-white/30 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function HeaderFigure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-white/75">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">
        <span className="whitespace-nowrap">{value}</span>
        {hint && <span className="block sm:ml-1.5 sm:inline-block text-[12px] font-normal text-white/75">{hint}</span>}
      </dd>
    </div>
  );
}

function TearSheetBody({ s }: { s: TearSheetSubject }) {
  const [tab, setTab] = useState<Tab>('overview');
  // A US name needs its current exchange to be addressed unambiguously.
  // Undefined while it is being looked up, null when it could not be.
  const [exchange, setExchange] = useState<string | null | undefined>(s.market === 'US' ? undefined : null);
  useEffect(() => {
    if (s.market !== 'US') return;
    const controller = new AbortController();
    marketApi
      .lookup(s.ticker, s.market, controller.signal)
      .then((r) => setExchange(r.exchange || null))
      .catch(() => !controller.signal.aborted && setExchange(null));
    return () => controller.abort();
  }, [s.ticker, s.market]);
  const symbol = s.tvSymbol !== undefined ? s.tvSymbol : toTradingViewSymbol(s.ticker, s.market, exchange);
  const currency = MARKET_META[s.market].currency;

  // The widgets measure their container when they start; wait for the panel to
  // finish sliding in so they do not lay out against a moving one.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 340);
    return () => clearTimeout(t);
  }, []);

  if (exchange === undefined) return <Skeleton className="h-[460px] w-full" />;

  if (!symbol) {
    const fund = isMutualFundSymbol(s.ticker);
    return (
      <div className="space-y-4">
        <PriceHistoryChart ticker={s.ticker} currency={currency} averageCost={s.held?.averageCost} kind={fund ? 'nav' : 'price'} />
        {!fund && (
          <p className="text-[12px] leading-relaxed text-ink-tertiary">
            {s.market === 'INDIA'
              ? `${displayTicker(s.ticker)} has no BSE listing, and TradingView’s embedded widgets do not carry NSE data, so fundamentals and the company profile are not available here.`
              : `The exchange ${s.ticker} trades on could not be confirmed, so TradingView’s chart, fundamentals and profile are not shown.`}
          </p>
        )}
      </div>
    );
  }

  const link = `https://www.tradingview.com/symbols/${encodeURIComponent(symbol.replace(':', '-'))}/`;
  const common = { symbol, colorTheme: 'light', isTransparent: true, locale: 'en', width: '100%' };

  const panes: Record<Tab, ReactNode> = {
    overview: (
      <div className="space-y-4">
        {/* The widget sets its own height, sometimes before its last row is laid
            out; the minimum keeps that row's labels from being cut off. */}
        <TradingViewWidget embed="symbol-info" config={common} className="min-h-[236px] [&_iframe]:min-h-[236px]" />
        <TradingViewWidget
          embed="advanced-chart"
          height={460}
          link={link}
          config={{
            symbol,
            theme: 'light',
            interval: 'D',
            range: '12M',
            style: '2',
            timezone: s.market === 'INDIA' ? 'Asia/Kolkata' : 'America/New_York',
            locale: 'en',
            hide_side_toolbar: true,
            allow_symbol_change: false,
            save_image: false,
            calendar: false,
            autosize: true,
          }}
        />
      </div>
    ),
    fundamentals: (
      <TradingViewWidget
        embed="financials"
        height={820}
        link={link}
        config={{ ...common, displayMode: 'regular', largeChartUrl: '', height: '100%' }}
      />
    ),
    profile: <TradingViewWidget embed="symbol-profile" height={560} link={link} config={{ ...common, height: '100%' }} />,
  };

  return (
    <div className="space-y-4">
      {/* Not the shared <Tabs>: its animated pill, once moved, leaves the
          drawer's exit animation waiting for ever and the overlay in place. */}
      <div role="tablist" aria-label="Tear-sheet sections" className="flex gap-5 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              '-mb-px shrink-0 whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium transition-colors',
              tab === t.value
                ? 'border-[#1B365D] text-[#1B365D]'
                : 'border-transparent text-ink-tertiary hover:text-ink'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div key={tab} role="tabpanel">
        {settled && panes[tab]}
      </div>
    </div>
  );
}

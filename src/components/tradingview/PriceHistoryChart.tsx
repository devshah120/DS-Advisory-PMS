'use client';

import { useEffect, useRef, useState } from 'react';
import type { IChartApi, LineWidth } from 'lightweight-charts';
import { marketApi, type DailyClose } from '@/lib/market.api';
import { CHART_GRID, CHART_NAVY, CHART_NAVY_BOTTOM, CHART_NAVY_TOP, CHART_RULE, CHART_SLATE, CHART_TEXT } from '@/lib/chartTheme';
import { cn, formatCurrency, formatSignedPct } from '@/lib/utils';
import { Skeleton } from '@/components/ui';

const HEIGHT = 360;
const RANGES = [
  { label: '3M', months: 3 },
  { label: '1Y', months: 12 },
  { label: '3Y', months: 36 },
  { label: '5Y', months: 60 },
] as const;

const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

function fromMonthsAgo(months: number): string {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
}

/**
 * The house's own daily price line: AMFI NAVs for a mutual fund, exchange
 * closes for a stock TradingView's free embeds do not carry.
 */
export function PriceHistoryChart({
  ticker,
  currency,
  averageCost,
  kind,
}: {
  ticker: string;
  currency: string;
  /** Drawn as a dashed line when the position is held. */
  averageCost?: number;
  kind: 'nav' | 'price';
}) {
  const [months, setMonths] = useState<number>(12);
  // Keyed, so a slow answer for the previous symbol or range is never drawn under this one.
  const key = `${ticker}|${months}`;
  const [loaded, setLoaded] = useState<{ key: string; bars: DailyClose[] | null } | null>(null);
  const bars = loaded?.key === key ? loaded.bars : undefined;
  const [hover, setHover] = useState<DailyClose | null>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setHover(null);
    marketApi
      .history(ticker, fromMonthsAgo(months))
      .then((b) => !cancelled && setLoaded({ key, bars: b }))
      .catch(() => !cancelled && setLoaded({ key, bars: null }));
    return () => {
      cancelled = true;
    };
  }, [ticker, months, key]);

  useEffect(() => {
    const el = host.current;
    if (!el || !bars || bars.length < 2) return;
    let disposed = false;
    let chart: IChartApi | null = null;
    const resize = new ResizeObserver(() => {
      if (!chart || !el.clientWidth) return;
      chart.resize(el.clientWidth, HEIGHT);
      chart.timeScale().fitContent();
    });

    import('lightweight-charts').then(({ createChart, AreaSeries, LineStyle, CrosshairMode }) => {
      if (disposed) return;
      chart = createChart(el, {
        width: el.clientWidth,
        height: HEIGHT,
        layout: { background: { color: '#FFFFFF' }, textColor: CHART_TEXT, fontSize: 11, fontFamily: getComputedStyle(el).fontFamily },
        grid: { vertLines: { visible: false }, horzLines: { color: CHART_GRID } },
        rightPriceScale: { borderVisible: false },
        timeScale: { borderColor: CHART_RULE, fixLeftEdge: true, fixRightEdge: true },
        crosshair: { mode: CrosshairMode.Magnet, horzLine: { visible: false, labelVisible: false } },
        handleScroll: false,
        handleScale: false,
        localization: { locale: 'en-GB', dateFormat: 'dd MMM yyyy' },
      });
      const series = chart.addSeries(AreaSeries, {
        lineColor: CHART_NAVY,
        lineWidth: 2,
        topColor: CHART_NAVY_TOP,
        bottomColor: CHART_NAVY_BOTTOM,
        priceLineVisible: false,
      });
      series.setData(bars.map((b) => ({ time: b.date, value: b.close })));
      if (averageCost && averageCost > 0) {
        series.createPriceLine({
          price: averageCost,
          color: CHART_SLATE,
          lineWidth: 1 as LineWidth,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'Avg cost',
        });
      }
      const byDate = new Map(bars.map((b) => [b.date, b]));
      chart.subscribeCrosshairMove((e) => setHover(typeof e.time === 'string' ? byDate.get(e.time) ?? null : null));
      chart.timeScale().fitContent();
      resize.observe(el);
    });

    return () => {
      disposed = true;
      resize.disconnect();
      chart?.remove();
    };
  }, [bars, averageCost]);

  const first = bars?.[0];
  const last = bars?.[bars.length - 1];
  const shown = hover ?? last;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-h-[46px]">
          {shown && first && (
            <>
              <p className="text-[20px] font-semibold tabular-nums tracking-tight text-ink">{formatCurrency(shown.close, currency)}</p>
              <p className="text-[12px] text-ink-tertiary">
                {kind === 'nav' ? 'NAV' : 'Close'} on {fmtDate(shown.date)} · {formatSignedPct((shown.close / first.close - 1) * 100)} since{' '}
                {fmtDate(first.date)}
              </p>
            </>
          )}
        </div>
        <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5" role="radiogroup" aria-label="Range">
          {RANGES.map((r) => (
            <button
              key={r.label}
              type="button"
              role="radio"
              aria-checked={months === r.months}
              onClick={() => setMonths(r.months)}
              className={cn(
                'rounded-md px-2.5 py-1 text-2xs font-medium transition-colors',
                months === r.months ? 'bg-white text-ink shadow-sm' : 'text-ink-tertiary hover:text-ink'
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {bars === undefined ? (
        <Skeleton className="mt-4 h-[360px] w-full" />
      ) : !bars || bars.length < 2 ? (
        <p className="mt-4 rounded-xl border border-border py-16 text-center text-[13px] text-ink-tertiary">
          No {kind === 'nav' ? 'NAV' : 'price'} history could be loaded for this period.
        </p>
      ) : (
        <div ref={host} className="mt-4 w-full" style={{ height: HEIGHT }} />
      )}
      <p className="mt-2 text-right text-2xs text-ink-tertiary">
        {kind === 'nav' ? 'Source: AMFI' : 'Daily closes, split-adjusted'}
      </p>
    </div>
  );
}

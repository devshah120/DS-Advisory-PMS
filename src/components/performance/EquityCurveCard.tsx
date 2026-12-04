'use client';

import { useEffect, useRef, useState } from 'react';
import type { IChartApi } from 'lightweight-charts';
import { Card, CardHeader, Skeleton } from '@/components/ui';
import { createEquityCurveChart } from '@/lib/equityCurveChart';
import { CHART_NAVY, CHART_SLATE } from '@/lib/chartTheme';
import type { EquityCurve, EquityCurvePoint } from '@/lib/performance-insights.api';

const HEIGHT = 280;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Cumulative Growth of ₹100 / $100: the portfolio against its benchmark over the reporting window. */
export function EquityCurveCard({
  curve,
  loading,
  currency,
}: {
  curve: EquityCurve | null;
  loading: boolean;
  currency: string;
}) {
  const title = `Cumulative growth of ${currency === 'INR' ? '₹' : currency === 'USD' ? '$' : `${currency} `}100`;

  if (loading) {
    return (
      <Card>
        <Skeleton className="h-5 w-56" />
        <Skeleton className="mt-4 h-[280px] w-full" />
      </Card>
    );
  }
  if (!curve || curve.points.length < 2) {
    return (
      <Card>
        <CardHeader title={title} />
        <p className="mt-3 text-[13px] text-ink-tertiary">
          {curve ? curve.reason ?? 'There is not enough history in this period to draw.' : 'The growth chart could not be loaded.'}
        </p>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={`${fmtDate(curve.points[0].date)} → ${fmtDate(curve.to)} · money-weighted, cash-flow matched benchmark`}
      />
      <CurveChart curve={curve} />
    </Card>
  );
}

function CurveChart({ curve }: { curve: EquityCurve }) {
  const host = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<EquityCurvePoint | null>(null);
  const last = curve.points[curve.points.length - 1];
  const shown = hover ?? last;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let chart: IChartApi | null = null;
    const byDate = new Map(curve.points.map((p) => [p.date, p]));

    const resize = new ResizeObserver(() => {
      if (!chart || !el.clientWidth) return;
      chart.resize(el.clientWidth, HEIGHT);
      chart.timeScale().fitContent();
    });

    createEquityCurveChart(el, curve, { width: el.clientWidth, height: HEIGHT, fontFamily: getComputedStyle(el).fontFamily }).then(
      (built) => {
        if (disposed) {
          built.chart.remove();
          return;
        }
        chart = built.chart;
        chart.subscribeCrosshairMove((e) => setHover(typeof e.time === 'string' ? byDate.get(e.time) ?? null : null));
        resize.observe(el);
      },
    );

    return () => {
      disposed = true;
      resize.disconnect();
      chart?.remove();
      setHover(null);
    };
  }, [curve]);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px]">
        <LegendItem color={CHART_NAVY} label="Portfolio" value={shown.portfolio} />
        {shown.benchmark !== null && (
          <LegendItem color={CHART_SLATE} dashed label={curve.benchmark?.name ?? 'Benchmark'} value={shown.benchmark} />
        )}
        <span className="text-ink-tertiary">{fmtDate(shown.date)}</span>
      </div>
      <div
        ref={host}
        className="mt-2 w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={
          `100 invested on ${fmtDate(curve.points[0].date)} was worth ${last.portfolio.toFixed(2)} on ${fmtDate(last.date)}` +
          (last.benchmark !== null ? `, against ${last.benchmark.toFixed(2)} in ${curve.benchmark?.name ?? 'the benchmark'}` : '')
        }
      />
    </>
  );
}

function LegendItem({ color, label, value, dashed }: { color: string; label: string; value: number; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="22" height="4" aria-hidden>
        <line x1="0" y1="2" x2="22" y2="2" stroke={color} strokeWidth={dashed ? 1.5 : 2} strokeDasharray={dashed ? '5 3' : undefined} />
      </svg>
      <span className="text-ink-secondary">{label}</span>
      <span className="font-semibold tabular-nums text-ink">{value.toFixed(2)}</span>
    </span>
  );
}

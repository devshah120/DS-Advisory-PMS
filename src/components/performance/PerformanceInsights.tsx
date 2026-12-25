'use client';

import { AlertTriangle } from 'lucide-react';
import { Card, CardHeader, Skeleton } from '@/components/ui';
import { clampZero, cn, formatPct } from '@/lib/utils';
import { signedPct } from '@/lib/returnBasis';
import { ATTRIBUTION_COLUMNS, bridgeText, tableTotal } from '@/lib/attributionView';
import { HoldingLabel } from '@/components/ui/HoldingLabel';
import {
  CLAMP_MARK,
  EMPTY_CELL,
  PerformanceMatrix,
  SecurityAttribution,
  SecurityAttributionRow,
  benchmarkRowLabel,
  matrixCell,
  matrixNotes,
} from '@/lib/performance-insights.api';

/**
 * The two analytical panels under the headline: the multi-period matrix and
 * the top/bottom security attribution. Institutional styling to match the
 * exports: navy (#1B365D) header bars, light navy (#EDF2F8) accents, ink
 * figures without red/green, two-decimal rates and bare amounts with a plain
 * leading minus.
 */

const NAVY_BAR = 'bg-[#1B365D] text-white';
const ACCENT = 'bg-[#EDF2F8]';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** Grouped amounts, no currency symbol, leading minus: "-40,559". */
function amount(currency: string) {
  const nf = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { maximumFractionDigits: 0 });
  return (n: number) => {
    const r = Math.round(clampZero(n, 0));
    return r < 0 ? `-${nf.format(-r)}` : nf.format(r);
  };
}

const rate = (v: number | null) => (v === null ? EMPTY_CELL : signedPct(v, 2));
const share = (v: number | null) => (v === null ? EMPTY_CELL : formatPct(v * 100));

const currencyWord = (c: string) =>
  c === 'INR' ? '₹ (Indian Rupees)' : c === 'USD' ? '$ (US Dollars)' : c;

/* ── Multi-period matrix ────────────────────────────────────────────────── */

export function PerformanceMatrixCard({
  matrix,
  loading,
}: {
  matrix: PerformanceMatrix | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="mt-4 h-28 w-full" />
      </Card>
    );
  }
  if (!matrix) {
    return (
      <Card>
        <CardHeader title="Multi-period performance" />
        <p className="mt-3 text-[13px] text-ink-tertiary">The multi-period returns could not be loaded.</p>
      </Card>
    );
  }

  const cells = matrix.columns.map(matrixCell);
  const rows: Array<{ label: string; pick: (i: number) => number | null; total?: boolean }> = [
    { label: 'Portfolio Return', pick: (i) => cells[i].portfolio },
    { label: benchmarkRowLabel(matrix), pick: (i) => cells[i].benchmark },
    { label: 'Net Alpha', pick: (i) => cells[i].alpha, total: true },
  ];

  return (
    <Card>
      <CardHeader
        title="Multi-period performance"
        subtitle={`As of ${fmtDate(matrix.asOf)} · money-weighted, cash-flow matched benchmark`}
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-[13px]">
          <thead>
            <tr className={NAVY_BAR}>
              <th className="px-3 py-2 text-left font-semibold" />
              {matrix.columns.map((c, i) => (
                <th key={c.key} className="px-3 py-2 text-right font-semibold" title={c.reason}>
                  <span className="whitespace-nowrap">
                    {c.label}
                    {cells[i].clamped ? CLAMP_MARK : ''}
                  </span>
                  {cells[i].annual && (
                    <span className="block text-[10px] font-normal uppercase tracking-wide text-white/70">p.a.</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr
                key={row.label}
                className={cn(
                  'border-b border-[#CBD5E1]',
                  row.total ? cn(ACCENT, 'font-semibold') : r % 2 === 1 && 'bg-[#F7F9FC]',
                )}
              >
                <td className="whitespace-nowrap px-3 py-2 text-left text-ink">{row.label}</td>
                {matrix.columns.map((c, i) => {
                  const v = row.pick(i);
                  return (
                    <td
                      key={c.key}
                      title={!c.available ? c.reason : v === null ? (cells[i].annual && c.xirrNote) || c.returnReason : undefined}
                      className={cn(
                        'px-3 py-2 text-right tabular-nums',
                        v === null ? 'text-ink-tertiary' : 'text-ink',
                      )}
                    >
                      {rate(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 space-y-1">
        {matrixNotes(matrix).map((n) => (
          <p key={n} className="text-[12px] italic leading-relaxed text-ink-tertiary">
            {n}
          </p>
        ))}
      </div>
    </Card>
  );
}

/* ── Security attribution ───────────────────────────────────────────────── */

export function AttributionCard({
  attribution,
  loading,
  currency,
}: {
  attribution: SecurityAttribution | null;
  loading: boolean;
  currency: string;
}) {
  if (loading) {
    return (
      <Card>
        <Skeleton className="h-5 w-56" />
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </Card>
    );
  }
  if (!attribution) {
    return (
      <Card>
        <CardHeader title="Top contributors & detractors" />
        <p className="mt-3 text-[13px] text-ink-tertiary">Security attribution could not be loaded.</p>
      </Card>
    );
  }

  const money = amount(currency);
  const a = attribution;
  // Securities + fees must foot to the Net Gain of the same read. (Not compared
  // with the headline's separate fetch: a live US price can tick between the two.)
  const off = Math.abs(a.residual) >= 1;

  return (
    <Card>
      <CardHeader
        title="Top contributors & detractors"
        subtitle={`${fmtDate(a.from)} → ${fmtDate(a.to)} · contribution = net gain ÷ time-weighted capital`}
        action={
          <span className="whitespace-nowrap text-[12px] italic text-ink-tertiary">
            Amounts in {currencyWord(currency)}
          </span>
        }
      />
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <AttributionTable title="Top 5 Contributors" rows={a.top} money={money} empty="No security gained over this period." />
        <AttributionTable title="Bottom 5 Detractors" rows={a.bottom} money={money} empty="No security lost over this period." />
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-ink-tertiary">
        All {a.rows.length} securities {money(a.securitiesGain)}
        {Math.round(a.unattributedGain) !== 0 && <> · fees &amp; charges {money(a.unattributedGain)}</>}
        {' '}· Net Gain <span className="font-semibold text-ink">{money(a.portfolioGain)}</span>
        {a.totalContribution !== null && <> ({signedPct(a.totalContribution, 2)} of capital)</>}
      </p>
      {a.bridge && (
        <p
          className="mt-1 text-[12px] leading-relaxed text-ink-tertiary"
          title="Unrealized P&L is its change over this period. Realized P&L is sale proceeds less the average cost sold."
        >
          {bridgeText(a.bridge, money)}
        </p>
      )}
      {off && (
        <p className="mt-2 flex items-start gap-2 text-[12px] leading-relaxed text-amber-600">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          The securities do not foot to this period&apos;s Net Gain: a difference of {money(a.residual)}.
          A valuation is missing a position the ledger traded. Refresh to re-read it.
        </p>
      )}
    </Card>
  );
}

const COLUMN_NOTES: Partial<Record<(typeof ATTRIBUTION_COLUMNS)[number], string>> = {
  'Security Return': "The holding's own money-weighted return over the time it was held.",
  '% Contribution': "Net Gain ÷ the portfolio's time-weighted capital. Ranks as Net Gain does.",
};

function AttributionTable({
  title,
  rows,
  money,
  empty,
}: {
  title: string;
  rows: SecurityAttributionRow[];
  money: (n: number) => string;
  empty: string;
}) {
  const total = tableTotal(rows);
  return (
    <div className="min-w-0 overflow-x-auto rounded-lg border border-[#CBD5E1]">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className={NAVY_BAR}>
            <th colSpan={5} className="px-3 py-2 text-left font-semibold">
              {title}
            </th>
          </tr>
          <tr className={cn(ACCENT, 'text-ink')}>
            {ATTRIBUTION_COLUMNS.map((label, i) => (
              <th
                key={label}
                title={COLUMN_NOTES[label]}
                className={cn('px-3 py-1.5 font-semibold', i === 0 ? 'text-left' : 'text-right')}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-4 text-center text-[12px] text-ink-tertiary">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={r.symbol} className={cn('border-t border-[#CBD5E1]', i % 2 === 1 && 'bg-[#F7F9FC]')}>
                <td className="px-3 py-2 text-left">
                  <HoldingLabel
                    symbol={r.symbol}
                    name={r.name}
                    maxWidth={300}
                    suffix={
                      r.status === 'sold' ? (
                        <span className="shrink-0 text-[11px] font-normal text-ink-tertiary">sold</span>
                      ) : undefined
                    }
                  />
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink">{share(r.avgWeight)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink">{rate(r.returnPct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink">{money(r.gain)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-ink">{rate(r.contribution)}</td>
              </tr>
            ))
          )}
        </tbody>
        {rows.length > 0 && (
          <tfoot>
            <tr className={cn(ACCENT, 'border-t border-[#CBD5E1] font-semibold text-ink')}>
              <td className="px-3 py-2 text-left" colSpan={3}>
                Total of {rows.length} shown
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{money(total.gain)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{rate(total.contribution)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

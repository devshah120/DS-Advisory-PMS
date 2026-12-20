'use client';

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, ArrowDown, ArrowUp, Rows3, List } from 'lucide-react';
import { cn, formatCurrency, formatSignedCurrency } from '@/lib/utils';
import { SLEEVE_LABEL, SLEEVE_PILL, sleeveOf, type AssetSleeve } from '@/lib/asset-class';
import { HoldingLabel } from '@/components/ui/HoldingLabel';

/** One position, in the shape every holdings drill-down can supply. */
export interface GroupedHoldingRow {
  key: string;
  /** The held symbol: a ticker, or an INF… ISIN for a fund. Shown small, under the name. */
  symbol: string;
  /** The company or scheme name: the row's headline. */
  name: string;
  /** Added to the small line after the ticker: "3 accounts", the AMFI category. */
  detail?: string;
  quantity: number;
  avgCost: number;
  costBasis: number;
  price: number;
  value: number;
  /** After the name on the first line: the Needs Review badge. */
  badge?: ReactNode;
  /** Under the price: 'Manual' / 'Par' when the security master fixes it. */
  priceNote?: ReactNode;
}

export type HoldingsLayout = 'grouped' | 'flat';

type SortKey = 'alloc' | 'pnl' | 'pnlPct' | 'value';

const SLEEVES: AssetSleeve[] = ['EQUITY', 'MF'];

function fmtPct(v: number): string {
  return `${v.toFixed(2)}%`;
}

function fmtQty(v: number): string {
  return v.toLocaleString('en-IN', { maximumFractionDigits: 3 });
}

/** The Grouped | Flat switch, for the toolbar above whichever table is showing. */
export function HoldingsLayoutToggle({
  value,
  onChange,
  className,
}: {
  value: HoldingsLayout;
  onChange: (v: HoldingsLayout) => void;
  className?: string;
}) {
  const options: { v: HoldingsLayout; label: string; icon: ReactNode }[] = [
    { v: 'grouped', label: 'Grouped', icon: <Rows3 className="h-3.5 w-3.5" /> },
    { v: 'flat', label: 'Flat List', icon: <List className="h-3.5 w-3.5" /> },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Table layout"
      className={cn('inline-flex rounded-lg border border-border bg-surface-2 p-0.5', className)}
    >
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-2xs font-medium transition-colors',
            value === o.v ? 'bg-surface text-ink shadow-sm' : 'text-ink-tertiary hover:text-ink',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The EQ / MF pill beside a row in the flat list. */
export function SleevePill({ symbol, className }: { symbol: string; className?: string }) {
  const sleeve = sleeveOf(symbol);
  return (
    <span
      title={SLEEVE_LABEL[sleeve]}
      className={cn(
        'inline-flex h-4 items-center rounded px-1 text-[9px] font-semibold uppercase tracking-wide',
        sleeve === 'MF' ? 'bg-info-soft text-[#0369a1]' : 'bg-surface-3 text-ink-secondary',
        className,
      )}
    >
      {SLEEVE_PILL[sleeve]}
    </span>
  );
}

/**
 * A holdings table that keeps equities and mutual funds apart.
 *
 * Grouped: two collapsible sections — Equities, then Mutual Funds — each with
 * its own subtotal, and one grand total across both. Flat: every position in
 * one list, sortable by allocation or P&L, each tagged EQ or MF.
 *
 * Allocation is a share of the whole portfolio. When `cash` is given it is a
 * line of its own above the grand total and sits in the denominator, so the
 * weights and the total read 100% against the value the client actually holds
 * (the house rule every report follows). Without it, the denominator is the
 * positions shown.
 */
export function GroupedHoldingsTable({
  rows,
  currency,
  layout,
  cash,
  onRowClick,
  renderActions,
  emptyText = 'No open positions.',
}: {
  rows: GroupedHoldingRow[];
  currency: string;
  layout: HoldingsLayout;
  cash?: number;
  onRowClick?: (key: string) => void;
  /**
   * Per-row controls (edit, delete) in a trailing column. A click inside it
   * must stop propagation itself, or it also fires `onRowClick`.
   */
  renderActions?: (key: string) => ReactNode;
  emptyText?: string;
}) {
  const [collapsed, setCollapsed] = useState<Record<AssetSleeve, boolean>>({ EQUITY: false, MF: false });
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'alloc', desc: true });

  const totals = useMemo(() => {
    const bySleeve: Record<AssetSleeve, { cost: number; value: number; count: number }> = {
      EQUITY: { cost: 0, value: 0, count: 0 },
      MF: { cost: 0, value: 0, count: 0 },
    };
    for (const r of rows) {
      const t = bySleeve[sleeveOf(r.symbol)];
      t.cost += r.costBasis;
      t.value += r.value;
      t.count += 1;
    }
    const cost = bySleeve.EQUITY.cost + bySleeve.MF.cost;
    const value = bySleeve.EQUITY.value + bySleeve.MF.value;
    const denominator = value + (cash ?? 0);
    return { bySleeve, cost, value, denominator };
  }, [rows, cash]);

  const colCount = renderActions ? 10 : 9;
  const alloc = (v: number) => (totals.denominator > 0 ? (v / totals.denominator) * 100 : 0);

  const sorted = useMemo(() => {
    const metric = (r: GroupedHoldingRow): number => {
      switch (sort.key) {
        case 'pnl':
          return r.value - r.costBasis;
        case 'pnlPct':
          return r.costBasis ? (r.value - r.costBasis) / r.costBasis : 0;
        default:
          return r.value;
      }
    };
    return [...rows].sort((a, b) => (sort.desc ? metric(b) - metric(a) : metric(a) - metric(b)));
  }, [rows, sort]);

  if (!rows.length) {
    return <p className="rounded-xl border border-border py-10 text-center text-[13px] text-ink-tertiary">{emptyText}</p>;
  }

  const sortHeader = (key: SortKey, label: string) => (
    <button
      type="button"
      onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : true }))}
      className={cn('inline-flex items-center gap-1', sort.key === key ? 'text-ink' : '')}
      title={`Sort by ${label}`}
    >
      {label}
      {sort.key === key && (sort.desc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
    </button>
  );

  const pnlCell = (cost: number, value: number, strong = false) => {
    const pnl = value - cost;
    return (
      <>
        <td className={cn('whitespace-nowrap px-3 py-2 text-right tabular-nums', pnl >= 0 ? 'text-success' : 'text-danger', strong && 'font-semibold')}>
          {formatSignedCurrency(pnl, currency)}
        </td>
        <td className={cn('px-3 py-2 text-right tabular-nums', pnl >= 0 ? 'text-success' : 'text-danger', strong && 'font-semibold')}>
          {cost ? `${pnl >= 0 ? '+' : ''}${fmtPct((pnl / cost) * 100)}` : '—'}
        </td>
      </>
    );
  };

  const row = (r: GroupedHoldingRow, withPill: boolean) => (
    <tr
      key={r.key}
      onClick={onRowClick ? () => onRowClick(r.key) : undefined}
      className={cn('border-t border-border/70', onRowClick && 'cursor-pointer hover:bg-surface-2')}
    >
      <td className="px-3 py-2">
        <div className="flex items-start gap-2">
          {withPill && <SleevePill symbol={r.symbol} className="mt-0.5" />}
          <HoldingLabel symbol={r.symbol} name={r.name} detail={r.detail} suffix={r.badge} maxWidth={320} />
        </div>
      </td>
      <td className="px-3 py-2 text-right tabular-nums">{fmtQty(r.quantity)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.avgCost, currency)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.costBasis, currency)}</td>
      <td className="px-3 py-2 text-right tabular-nums">
        {formatCurrency(r.price, currency)}
        {r.priceNote && <div className="text-2xs text-ink-tertiary">{r.priceNote}</div>}
      </td>
      <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(r.value, currency)}</td>
      {pnlCell(r.costBasis, r.value)}
      <td className="px-3 py-2 text-right tabular-nums">{fmtPct(alloc(r.value))}</td>
      {renderActions && <td className="px-2 py-2 text-center">{renderActions(r.key)}</td>}
    </tr>
  );

  /** `value` drives P&L; `shownValue` (value plus cash, on the grand total) is what prints. */
  const totalRow = (
    label: string,
    cost: number,
    value: number,
    tone: 'sub' | 'grand',
    allocValue?: number,
    shownValue = value,
  ) => (
    <tr className={cn('border-t', tone === 'grand' ? 'border-ink/20 bg-brand-soft/40' : 'border-border bg-surface-2')}>
      <td className={cn('px-3 py-2 font-semibold text-ink', tone === 'grand' && 'uppercase tracking-wide text-[12px]')}>{label}</td>
      <td />
      <td />
      <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(cost, currency)}</td>
      <td />
      <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(shownValue, currency)}</td>
      {pnlCell(cost, value, true)}
      <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtPct(allocValue ?? alloc(value))}</td>
      {renderActions && <td />}
    </tr>
  );

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[980px] text-[13px]">
        <thead className="bg-surface-2 text-2xs uppercase tracking-wide text-ink-tertiary">
          <tr>
            <th className="px-3 py-2.5 text-left font-medium">Holding</th>
            <th className="px-3 py-2.5 text-right font-medium">Qty / Units</th>
            <th className="px-3 py-2.5 text-right font-medium">Avg Cost</th>
            <th className="px-3 py-2.5 text-right font-medium">Cost Basis</th>
            <th className="px-3 py-2.5 text-right font-medium">Price / NAV</th>
            <th className="px-3 py-2.5 text-right font-medium">
              {layout === 'flat' ? sortHeader('value', 'Current Value') : 'Current Value'}
            </th>
            <th className="px-3 py-2.5 text-right font-medium">{layout === 'flat' ? sortHeader('pnl', 'P&L') : 'P&L'}</th>
            <th className="px-3 py-2.5 text-right font-medium">{layout === 'flat' ? sortHeader('pnlPct', '% P&L') : '% P&L'}</th>
            <th className="px-3 py-2.5 text-right font-medium">{layout === 'flat' ? sortHeader('alloc', '% Alloc') : '% Alloc'}</th>
            {renderActions && <th className="w-[88px] px-2 py-2.5"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {layout === 'flat'
            ? sorted.map((r) => row(r, true))
            : SLEEVES.filter((s) => totals.bySleeve[s].count > 0).map((sleeve) => {
                const t = totals.bySleeve[sleeve];
                const open = !collapsed[sleeve];
                return (
                  <Fragment key={sleeve}>
                  <tr className="border-t border-border bg-surface">
                    <td colSpan={colCount} className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => setCollapsed((c) => ({ ...c, [sleeve]: !c[sleeve] }))}
                        className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink"
                        aria-expanded={open}
                      >
                        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        {SLEEVE_LABEL[sleeve]}
                        <span className="font-normal normal-case tracking-normal text-ink-tertiary">
                          · {t.count} {t.count === 1 ? 'holding' : 'holdings'} · {formatCurrency(t.value, currency)}
                        </span>
                      </button>
                    </td>
                  </tr>
                  {open && sorted.filter((r) => sleeveOf(r.symbol) === sleeve).map((r) => row(r, false))}
                  {totalRow(`${SLEEVE_LABEL[sleeve]} Subtotal`, t.cost, t.value, 'sub')}
                  </Fragment>
                );
              })}
        </tbody>
        <tfoot>
          {cash !== undefined && (
            <tr className="border-t border-border">
              <td className="px-3 py-2 text-ink-secondary">Cash</td>
              <td colSpan={4} />
              <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(cash, currency)}</td>
              <td colSpan={2} />
              <td className="px-3 py-2 text-right tabular-nums">{fmtPct(alloc(cash))}</td>
              {renderActions && <td />}
            </tr>
          )}
          {totalRow(
            'Grand Total',
            totals.cost,
            totals.value,
            'grand',
            totals.denominator > 0 ? 100 : 0,
            totals.value + (cash ?? 0),
          )}
        </tfoot>
      </table>
    </div>
  );
}

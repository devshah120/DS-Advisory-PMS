'use client';

import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, ArrowDown, ArrowUp, Rows3, List } from 'lucide-react';
import { cn, formatCurrency, formatSignedCurrency } from '@/lib/utils';
import { SLEEVE_LABEL, SLEEVE_PILL, isMutualFundSymbol, sleeveOf } from '@/lib/asset-class';
import {
  ALLOCATION_BASIS_STORAGE_KEY,
  ASSET_CLASS_LABEL,
  SECTION_ORDER,
  classValues,
  formatWeight,
  shareOf,
  totalOf,
  type AllocationBasis,
  type AssetClass,
} from '@/lib/allocation';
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
  /** The section the row sits in, and the sleeve its weight is a share of. */
  assetClass: AssetClass;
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

function fmtPct(v: number): string {
  return `${v.toFixed(2)}%`;
}

function fmtQty(v: number): string {
  return v.toLocaleString('en-IN', { maximumFractionDigits: 3 });
}

/** A two-option pill switch, styled as the toolbar's other toggles. */
function PillToggle<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { v: T; label: ReactNode; title?: string }[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex rounded-lg border border-border bg-surface-2 p-0.5', className)}
    >
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          title={o.title}
          onClick={() => onChange(o.v)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-2xs font-medium transition-colors',
            value === o.v ? 'bg-surface text-ink shadow-sm' : 'text-ink-tertiary hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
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
  return (
    <PillToggle
      label="Table layout"
      value={value}
      onChange={onChange}
      className={className}
      options={[
        { v: 'grouped', label: <><Rows3 className="h-3.5 w-3.5" />Grouped</> },
        { v: 'flat', label: <><List className="h-3.5 w-3.5" />Flat List</> },
      ]}
    />
  );
}

/**
 * What the allocation column is a share of: the position's own asset class
 * (the default, each sleeve summing to 100%) or the whole portfolio.
 */
export function AllocationBasisToggle({
  value,
  onChange,
  className,
}: {
  value: AllocationBasis;
  onChange: (v: AllocationBasis) => void;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="text-2xs font-medium text-ink-tertiary">Allocation:</span>
      <PillToggle
        label="Allocation basis"
        value={value}
        onChange={onChange}
        options={[
          { v: 'sleeve', label: 'Within Sleeve (100%)', title: 'Each position as a share of its own asset class' },
          { v: 'total', label: 'Total Portfolio (100%)', title: 'Each position as a share of the whole portfolio, cash included' },
        ]}
      />
    </div>
  );
}

/**
 * The allocation basis the Holdings toolbar shows, remembered across visits.
 * Within Sleeve is the default and the house reporting basis.
 */
export function useAllocationBasis(): [AllocationBasis, (b: AllocationBasis) => void] {
  const [basis, setBasisState] = useState<AllocationBasis>('sleeve');
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ALLOCATION_BASIS_STORAGE_KEY);
      if (saved === 'sleeve' || saved === 'total') setBasisState(saved);
    } catch {
      // Storage blocked: the default basis.
    }
  }, []);
  const setBasis = useCallback((next: AllocationBasis) => {
    setBasisState(next);
    try {
      window.localStorage.setItem(ALLOCATION_BASIS_STORAGE_KEY, next);
    } catch {
      // Applies for this session only.
    }
  }, []);
  return [basis, setBasis];
}

/** The EQ / MF pill beside a fund, so the vehicle still reads inside its asset class. */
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

const CLASS_PILL: Record<AssetClass, string> = { EQUITY: 'EQ', FIXED_INCOME: 'FI', COMMODITIES: 'CMD', CASH: 'CASH' };

/** The asset class pill beside a row in the flat list, where the sections are gone. */
function AssetClassPill({ assetClass, className }: { assetClass: AssetClass; className?: string }) {
  return (
    <span
      title={ASSET_CLASS_LABEL[assetClass]}
      className={cn(
        'inline-flex h-4 items-center rounded bg-surface-3 px-1 text-[9px] font-semibold uppercase tracking-wide text-ink-secondary',
        className,
      )}
    >
      {CLASS_PILL[assetClass]}
    </span>
  );
}

/**
 * A holdings table in two tiers.
 *
 * Grouped: one collapsible section per asset class (Equity, Fixed Income /
 * Debt, Commodities, Cash), each with its own subtotal, and one grand total.
 * The cash balance, when `cash` is given, is a line in the Cash section.
 * Flat: every position in one list, sortable, each tagged with its class.
 *
 * The allocation column follows `basis`. 'sleeve' (the house default) weighs
 * each position against its own asset class, so every subtotal reads 100%
 * and an equity's weight is never diluted by the bonds, gold or cash beside
 * it; each section's header still states that class's share of the whole
 * portfolio. 'total' weighs everything against the whole portfolio, cash
 * included, and the subtotals add up to 100%.
 */
export function GroupedHoldingsTable({
  rows,
  currency,
  layout,
  basis = 'sleeve',
  cash,
  onRowClick,
  renderActions,
  emptyText = 'No open positions.',
}: {
  rows: GroupedHoldingRow[];
  currency: string;
  layout: HoldingsLayout;
  basis?: AllocationBasis;
  cash?: number;
  onRowClick?: (key: string) => void;
  /**
   * Per-row controls (edit, delete) in a trailing column. A click inside it
   * must stop propagation itself, or it also fires `onRowClick`.
   */
  renderActions?: (key: string) => ReactNode;
  emptyText?: string;
}) {
  const [collapsed, setCollapsed] = useState<Partial<Record<AssetClass, boolean>>>({});
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'alloc', desc: true });

  const cashBalance = cash ?? 0;
  const totals = useMemo(() => {
    const byClass = {} as Record<AssetClass, { cost: number; value: number; count: number }>;
    for (const c of SECTION_ORDER) byClass[c] = { cost: 0, value: 0, count: 0 };
    for (const r of rows) {
      const t = byClass[r.assetClass];
      t.cost += r.costBasis;
      t.value += r.value;
      t.count += 1;
    }
    // Sleeve denominators: the cash balance belongs to the Cash sleeve.
    const sleeves = classValues(rows, (r) => ({ assetClass: r.assetClass, value: r.value }), cashBalance);
    const cost = rows.reduce((s, r) => s + r.costBasis, 0);
    const value = rows.reduce((s, r) => s + r.value, 0);
    return { byClass, sleeves, cost, value, denominator: totalOf(sleeves) };
  }, [rows, cashBalance]);

  const colCount = renderActions ? 10 : 9;
  /** A value's weight in the allocation column, per the chosen basis. */
  const weightOf = (value: number, assetClass: AssetClass) =>
    basis === 'sleeve' ? shareOf(value, totals.sleeves[assetClass]) : shareOf(value, totals.denominator);

  const sorted = useMemo(() => {
    const metric = (r: GroupedHoldingRow): number => {
      switch (sort.key) {
        case 'pnl':
          return r.value - r.costBasis;
        case 'pnlPct':
          return r.costBasis ? (r.value - r.costBasis) / r.costBasis : 0;
        case 'alloc':
          return basis === 'sleeve' ? shareOf(r.value, totals.sleeves[r.assetClass]) : r.value;
        default:
          return r.value;
      }
    };
    return [...rows].sort((a, b) => (sort.desc ? metric(b) - metric(a) : metric(a) - metric(b)));
  }, [rows, sort, basis, totals]);

  if (!rows.length && !(cashBalance > 0)) {
    return <p className="rounded-xl border border-border py-10 text-center text-[13px] text-ink-tertiary">{emptyText}</p>;
  }

  const allocHeader = basis === 'sleeve' ? '% of Sleeve' : '% of Total';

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

  const row = (r: GroupedHoldingRow, flat: boolean) => (
    <tr
      key={r.key}
      onClick={onRowClick ? () => onRowClick(r.key) : undefined}
      className={cn('border-t border-border/70', onRowClick && 'cursor-pointer hover:bg-surface-2')}
    >
      <td className="px-3 py-2">
        <div className="flex items-start gap-2">
          {flat && <AssetClassPill assetClass={r.assetClass} className="mt-0.5" />}
          {isMutualFundSymbol(r.symbol) && <SleevePill symbol={r.symbol} className="mt-0.5" />}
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
      <td className="px-3 py-2 text-right tabular-nums">{formatWeight(weightOf(r.value, r.assetClass))}</td>
      {renderActions && <td className="px-2 py-2 text-center">{renderActions(r.key)}</td>}
    </tr>
  );

  /** The cash balance as a line: a value and a weight, but no cost or P&L to show. */
  const cashRow = (
    <tr className="border-t border-border/70">
      <td className="px-3 py-2 text-ink-secondary">Cash Balance</td>
      <td colSpan={4} />
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(cashBalance, currency)}</td>
      <td colSpan={2} />
      <td className="px-3 py-2 text-right tabular-nums">{formatWeight(weightOf(cashBalance, 'CASH'))}</td>
      {renderActions && <td />}
    </tr>
  );

  /** `value` drives P&L; `shownValue` (value plus cash) is what prints. */
  const totalRow = (
    label: string,
    cost: number,
    value: number,
    tone: 'sub' | 'grand',
    weight: number,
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
      <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatWeight(weight)}</td>
      {renderActions && <td />}
    </tr>
  );

  const hasCashLine = cash !== undefined && cashBalance > 0;
  const sections = SECTION_ORDER.filter(
    (c) => totals.byClass[c].count > 0 || (c === 'CASH' && hasCashLine),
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
            <th className="px-3 py-2.5 text-right font-medium">{layout === 'flat' ? sortHeader('alloc', allocHeader) : allocHeader}</th>
            {renderActions && <th className="w-[88px] px-2 py-2.5"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {layout === 'flat'
            ? sorted.map((r) => row(r, true))
            : sections.map((assetClass) => {
                const t = totals.byClass[assetClass];
                const sleeveValue = totals.sleeves[assetClass];
                const open = !collapsed[assetClass];
                const label = ASSET_CLASS_LABEL[assetClass];
                const lines = t.count + (assetClass === 'CASH' && hasCashLine ? 1 : 0);
                return (
                  <Fragment key={assetClass}>
                  <tr className="border-t border-border bg-surface">
                    <td colSpan={colCount} className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => setCollapsed((c) => ({ ...c, [assetClass]: !c[assetClass] }))}
                        className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink"
                        aria-expanded={open}
                      >
                        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        {label}
                        <span className="font-normal normal-case tracking-normal text-ink-tertiary">
                          · {lines} {lines === 1 ? 'line' : 'lines'} · {formatCurrency(sleeveValue, currency)} ·{' '}
                          {formatWeight(shareOf(sleeveValue, totals.denominator))} of portfolio
                        </span>
                      </button>
                    </td>
                  </tr>
                  {open && sorted.filter((r) => r.assetClass === assetClass).map((r) => row(r, false))}
                  {open && assetClass === 'CASH' && hasCashLine && cashRow}
                  {totalRow(
                    `${label} Subtotal`,
                    t.cost,
                    t.value,
                    'sub',
                    basis === 'sleeve' ? (sleeveValue > 0 ? 100 : 0) : shareOf(sleeveValue, totals.denominator),
                    sleeveValue,
                  )}
                  </Fragment>
                );
              })}
        </tbody>
        <tfoot>
          {layout === 'flat' && hasCashLine && cashRow}
          {totalRow(
            'Grand Total',
            totals.cost,
            totals.value,
            'grand',
            totals.denominator > 0 ? 100 : 0,
            totals.value + cashBalance,
          )}
        </tfoot>
      </table>
    </div>
  );
}

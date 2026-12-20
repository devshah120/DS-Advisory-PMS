'use client';

import { cn, formatCurrency } from '@/lib/utils';
import { classSummary, formatWeight, totalOf, type ClassValues } from '@/lib/allocation';

/**
 * Tier 1 of the allocation: each asset class as a share of the WHOLE
 * portfolio, cash included, so the four lines sum to 100%. Every class is
 * listed, an empty one at 0.00%, since "no fixed income" is itself an answer.
 *
 * Tier 2, each position inside its class, is the grouped holdings table below.
 */
export function AssetClassSummary({
  values,
  currency,
  title = 'Asset Class Summary',
  className,
}: {
  values: ClassValues;
  currency: string;
  title?: string;
  className?: string;
}) {
  const lines = classSummary(values);
  const total = totalOf(values);

  return (
    <div className={cn('overflow-hidden rounded-xl border border-border', className)}>
      <table className="w-full text-[13px]">
        <caption className="bg-surface px-3 py-2 text-left text-[12px] font-semibold uppercase tracking-wide text-ink">
          {title}
        </caption>
        <thead className="bg-[#1B365D] text-2xs uppercase tracking-wide text-white">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Asset Class</th>
            <th className="px-3 py-2 text-right font-medium">Value</th>
            <th className="px-3 py-2 text-right font-medium">Allocation (%)</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={l.assetClass} className={cn('border-t border-border/70', i % 2 === 1 && 'bg-surface-2')}>
              <td className="px-3 py-2 text-ink">{l.label}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(l.value, currency)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatWeight(l.weight)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-ink/20 bg-brand-soft/40">
            <td className="px-3 py-2 text-[12px] font-semibold uppercase tracking-wide text-ink">Total Portfolio</td>
            <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(total, currency)}</td>
            <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatWeight(total > 0 ? 100 : 0)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

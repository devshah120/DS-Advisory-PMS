'use client';

import { Card } from '@/components/ui';
import { cn, formatCurrency } from '@/lib/utils';
import { classSummary, formatWeight, totalOf, type AssetClass, type ClassValues } from '@/lib/allocation';

/**
 * Each class's colour on the bar and its legend: the house navy grade, the
 * equity book darkest. Distinct enough to tell apart side by side on one bar.
 */
const CLASS_COLOR: Record<AssetClass, string> = {
  EQUITY: '#1B365D',
  FIXED_INCOME: '#416598',
  COMMODITIES: '#83A2CB',
  CASH: '#CBD5E1',
};

/**
 * Tier 1 of the allocation: each asset class as a share of the WHOLE
 * portfolio, cash included, so the four lines sum to 100%. Every class is
 * listed, an empty one at 0.00%, since "no fixed income" is itself an answer.
 *
 * One card the width of the page: the total, a single bar split by class,
 * and a column per class with its value and share. Tier 2, each position
 * inside its class, is the grouped holdings table below.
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
    <Card padding="md" className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">{title}</p>
        <p className="text-xs text-ink-tertiary">
          Total Portfolio{' '}
          <span className="value-display text-base font-semibold text-ink">{formatCurrency(total, currency)}</span>
          <span className="ml-1.5 tabular-nums">· {formatWeight(total > 0 ? 100 : 0)}</span>
        </p>
      </div>

      {/* One bar, the whole portfolio, split by class. */}
      <div
        className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-3"
        role="img"
        aria-label={lines.map((l) => `${l.label} ${formatWeight(l.weight)}`).join(', ')}
      >
        {lines
          .filter((l) => l.weight > 0)
          .map((l) => (
            <div
              key={l.assetClass}
              title={`${l.label}: ${formatWeight(l.weight)}`}
              style={{ width: `${l.weight}%`, backgroundColor: CLASS_COLOR[l.assetClass] }}
              className="h-full border-r border-surface last:border-r-0"
            />
          ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
        {lines.map((l) => {
          const empty = l.value <= 0;
          return (
            <div key={l.assetClass} className={cn('min-w-0 border-l-2 pl-3', empty && 'opacity-60')} style={{ borderColor: CLASS_COLOR[l.assetClass] }}>
              <p className="truncate text-xs font-medium text-ink-secondary">{l.label}</p>
              <div className="mt-0.5 flex items-baseline justify-between gap-2">
                <p className="value-display truncate text-lg font-semibold text-ink">{formatCurrency(l.value, currency)}</p>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatWeight(l.weight)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

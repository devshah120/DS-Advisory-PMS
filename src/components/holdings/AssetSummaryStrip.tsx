'use client';

import type { ReactNode } from 'react';
import { Landmark, LineChart, Wallet } from 'lucide-react';
import { cn, formatCompactCurrency } from '@/lib/utils';
import { type AssetScope, type AssetSleeve, SLEEVE_LABEL } from '@/lib/asset-class';

/**
 * The book split by asset class: total, equities, mutual funds — each sleeve
 * with its value and its weight in the whole. Weights are against the total
 * INCLUDING cash (the house rule every report follows), so the two sleeves and
 * the cash line between them add to 100%.
 *
 * The sleeve cards double as the Asset View switch: clicking Equities scopes
 * the page to equities, clicking it again returns to the whole book.
 */
export function AssetSummaryStrip({
  equityValue,
  mfValue,
  cash,
  currency,
  scope,
  onScope,
}: {
  equityValue: number;
  mfValue: number;
  cash: number;
  currency: string;
  scope: AssetScope;
  onScope: (scope: AssetScope) => void;
}) {
  const total = equityValue + mfValue + cash;
  const pct = (v: number) => (total > 0 ? `${((v / total) * 100).toFixed(2)}%` : '—');

  const sleeve = (key: AssetSleeve, value: number, icon: ReactNode) => {
    const active = scope === key;
    return (
      <button
        type="button"
        onClick={() => onScope(active ? 'ALL' : key)}
        aria-pressed={active}
        title={active ? 'Show all assets' : `Show ${SLEEVE_LABEL[key].toLowerCase()} only`}
        className={cn(
          'card flex items-center justify-between gap-3 p-4 text-left transition-colors',
          active ? 'ring-2 ring-brand' : 'hover:bg-surface-2',
          scope !== 'ALL' && !active && 'opacity-60',
        )}
      >
        <div>
          <p className="flex items-center gap-1.5 text-2xs font-medium uppercase tracking-wide text-ink-tertiary">
            {icon}
            {SLEEVE_LABEL[key]}
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-ink">{formatCompactCurrency(value, currency)}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums text-ink">{pct(value)}</p>
          <p className="text-2xs text-ink-tertiary">of portfolio</p>
        </div>
      </button>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <button
        type="button"
        onClick={() => onScope('ALL')}
        aria-pressed={scope === 'ALL'}
        title="Show all assets"
        className={cn(
          'card flex items-center justify-between gap-3 p-4 text-left transition-colors',
          scope === 'ALL' ? 'ring-2 ring-brand' : 'hover:bg-surface-2',
        )}
      >
        <div>
          <p className="flex items-center gap-1.5 text-2xs font-medium uppercase tracking-wide text-ink-tertiary">
            <Wallet className="h-3.5 w-3.5" />
            Total Portfolio Value
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-ink">{formatCompactCurrency(total, currency)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium tabular-nums text-ink-secondary">{formatCompactCurrency(cash, currency)}</p>
          <p className="text-2xs text-ink-tertiary">cash · {pct(cash)}</p>
        </div>
      </button>
      {sleeve('EQUITY', equityValue, <LineChart className="h-3.5 w-3.5" />)}
      {sleeve('MF', mfValue, <Landmark className="h-3.5 w-3.5" />)}
    </div>
  );
}

'use client';

import type { ReactNode } from 'react';
import { Landmark, LineChart } from 'lucide-react';
import { cn, formatCompactCurrency } from '@/lib/utils';
import { type AssetScope, type AssetSleeve, SLEEVE_LABEL } from '@/lib/asset-class';
import { formatWeight, shareOf } from '@/lib/allocation';

/**
 * How the holdings are held: directly (equities) or through mutual funds, each
 * with its value and its share of total AUM, cash included. The AUM and the
 * cash themselves are stated once, on the Asset Class Summary above.
 *
 * The cards double as the Asset View switch: clicking Equities scopes the page
 * to equities, clicking it again returns to the whole book.
 */
export function AssetSummaryStrip({
  equityValue,
  mfValue,
  aum,
  currency,
  scope,
  onScope,
}: {
  equityValue: number;
  mfValue: number;
  /** Total AUM: holdings plus cash. */
  aum: number;
  currency: string;
  scope: AssetScope;
  onScope: (scope: AssetScope) => void;
}) {
  const pct = (v: number) => (aum > 0 ? formatWeight(shareOf(v, aum)) : '—');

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
          <p className="text-2xs text-ink-tertiary">of AUM</p>
        </div>
      </button>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {sleeve('EQUITY', equityValue, <LineChart className="h-3.5 w-3.5" />)}
      {sleeve('MF', mfValue, <Landmark className="h-3.5 w-3.5" />)}
    </div>
  );
}

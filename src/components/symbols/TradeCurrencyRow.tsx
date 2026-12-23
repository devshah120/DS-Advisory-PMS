'use client';

import { RefreshCw } from 'lucide-react';
import { Input, Select } from '@/components/ui';
import { flipRate, formatRate, TRADE_CURRENCIES } from '@/lib/tradeCurrency';
import { cn } from '@/lib/utils';
import type { TradeFx } from './useTradeFx';

const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/**
 * The trade's currency and the two rates it converts at. Shown only for a
 * trade outside the book's currency, or while that currency is a guess.
 */
export function TradeCurrencyRow({
  currency,
  onCurrency,
  locked,
  fx,
  error,
}: {
  currency: string;
  onCurrency: (currency: string) => void;
  /** The provider reported it: the quote IS in this currency, so there is nothing to choose. */
  locked: boolean;
  fx: TradeFx;
  error?: string;
}) {
  const { pair } = fx;
  const helper = fx.edited && fx.marketOnDate ? (
    `Market rate was ${formatRate(fx.marketOnDate)}`
  ) : fx.dateStatus === 'loading' ? (
    'Fetching the rate…'
  ) : fx.dateStatus === 'error' ? (
    'No rate available. Enter your broker’s.'
  ) : (
    `1 ${pair.one} = ${formatRate(Number(fx.input))} ${pair.counts}${fx.onDate ? ` on ${day(fx.onDate.rateDate)}` : ''}`
  );

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      <Select
        label="Trade Currency"
        value={currency}
        disabled={locked}
        onChange={(e) => onCurrency(e.target.value)}
        helper={locked ? 'Set by the ticker’s quote' : 'Inferred from the exchange; correct it if needed'}
      >
        {TRADE_CURRENCIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>

      {fx.foreign ? (
        <>
          <Input
            label={`${pair.label} (Trade Date)`}
            required
            type="number"
            step="any"
            min="0"
            value={fx.input}
            onChange={(e) => fx.setInput(e.target.value)}
            error={error}
            helper={helper}
            rightAddon={
              fx.edited && fx.marketOnDate ? (
                <button type="button" onClick={fx.reset} className="text-[11px] font-semibold text-brand hover:underline">
                  Reset
                </button>
              ) : undefined
            }
          />
          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-ink">{pair.label} (Now)</span>
            <div className="flex h-10 items-center justify-between rounded-[10px] bg-surface-2 px-3">
              <span className="text-[13px] font-medium tabular-nums text-ink">
                {fx.spotStatus === 'loading'
                  ? 'Loading…'
                  : fx.spot
                    ? formatRate(flipRate(fx.spot.rate, pair, currency))
                    : 'Unavailable'}
              </span>
              <button
                type="button"
                onClick={fx.refreshSpot}
                disabled={fx.spotStatus === 'loading'}
                aria-label="Refresh the current FX rate"
                title="Refresh the current FX rate"
                className="text-ink-secondary transition-colors hover:text-ink disabled:opacity-50"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', fx.spotStatus === 'loading' && 'animate-spin')} />
              </button>
            </div>
            <p className="text-xs text-ink-tertiary">
              {fx.spot?.status === 'stale' ? `Last known, ${day(fx.spot.rateDate)}` : 'Values the position today'}
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}

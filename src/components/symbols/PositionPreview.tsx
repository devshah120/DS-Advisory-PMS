'use client';

import { TrendingUp } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui';
import { formatCurrency, formatSignedCurrency, formatSignedPct, cn } from '@/lib/utils';
import type { BuyLeg, SellLeg } from '@/lib/tradeCurrency';
import type { Holding } from '@/types';

interface Legs<T> {
  /** In the currency the security trades in; null when the lot's native cost was never recorded. */
  native: T | null;
  /** In the book's currency; null until the FX rates are known. */
  base: T | null;
}

export interface PositionPreviewProps {
  side: 'buy' | 'sell';
  /** What the security trades in, and what the book is kept in. Equal for a home listing. */
  tradeCurrency: string;
  bookCurrency: string;
  quantity: number;
  buy: Legs<BuyLeg>;
  sell: Legs<SellLeg>;
  openLot: Holding | null;
  /** 'Trade FX: 161.77 | Spot FX: 161.77' */
  fxCaption: string;
  /** Set on a sell with nothing to sell against. */
  missingLotTicker: string | null;
}

/**
 * What the ticket does to the book, as it is typed.
 *
 * A home listing shows one set of figures. A foreign one shows two complete
 * sets, native then book, because the two returns are different facts: the
 * second includes what the currency did.
 */
export function PositionPreview(props: PositionPreviewProps) {
  const { side, tradeCurrency, bookCurrency, quantity, buy, sell, openLot, fxCaption, missingLotTicker } = props;
  const isSell = side === 'sell';
  const foreign = tradeCurrency !== bookCurrency;
  const held = openLot?.quantity ?? 0;
  const remaining = held - quantity;
  const oversold = openLot != null && remaining < 0;

  const merging =
    !isSell && openLot ? (
      <p className="rounded-[10px] bg-surface-2 px-3 py-2 text-[12px] text-ink-secondary">
        Adding to an existing {openLot.quantity}-share position at{' '}
        {foreign && openLot.averageCostNative != null
          ? `${formatCurrency(openLot.averageCostNative, tradeCurrency)} (${formatCurrency(openLot.averageCost, bookCurrency)})`
          : formatCurrency(openLot.averageCost, bookCurrency)}{' '}
        — the basis will be averaged.
      </p>
    ) : null;

  const section = (currency: string, base: boolean) => {
    const suffix = foreign ? ` (${base ? currency : 'Local'})` : '';
    if (isSell) {
      const leg = base ? sell.base : sell.native;
      return leg ? (
        <SellRows leg={leg} currency={currency} suffix={suffix} remaining={remaining} showRemaining={openLot != null && !oversold} />
      ) : (
        <Unavailable>{base ? `Enter the FX rate to see this in ${currency}.` : `This holding has no recorded cost in ${currency}.`}</Unavailable>
      );
    }
    const leg = base ? buy.base : buy.native;
    return leg ? (
      <BuyRows leg={leg} currency={currency} suffix={suffix} quantity={quantity} note={foreign ? null : merging} />
    ) : (
      <Unavailable>Waiting for the FX rate to value this in {currency}.</Unavailable>
    );
  };

  return (
    <Card>
      <CardHeader
        title={isSell ? 'Sale Preview' : 'Position Preview'}
        subtitle="Calculated in real time"
        action={
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide',
              isSell ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'
            )}
          >
            {side}
          </span>
        }
      />

      <div className="mt-5 space-y-4">
        {missingLotTicker ? (
          <Alert>No open position in {missingLotTicker} for this client — there is nothing to sell against.</Alert>
        ) : null}
        {isSell && oversold ? (
          <Alert>
            Selling {quantity} of {held} shares held.
          </Alert>
        ) : null}

        {foreign ? (
          <>
            <SectionLabel>Native ({tradeCurrency})</SectionLabel>
            {section(tradeCurrency, false)}
            <div className="h-px bg-border" />
            <SectionLabel>Portfolio base ({bookCurrency})</SectionLabel>
            {section(bookCurrency, true)}
            <p className="text-[12px] tabular-nums text-ink-tertiary">{fxCaption}</p>
          </>
        ) : (
          section(bookCurrency, true)
        )}

        {foreign ? merging : null}
      </div>
    </Card>
  );
}

function BuyRows({
  leg,
  currency,
  suffix,
  quantity,
  note,
}: {
  leg: BuyLeg;
  currency: string;
  suffix: string;
  quantity: number;
  note: React.ReactNode;
}) {
  return (
    <>
      <PreviewRow label={`Market Value${suffix}`} value={formatCurrency(leg.marketValue, currency)} strong />
      <PreviewRow label={`Amount Invested${suffix}`} value={formatCurrency(leg.cost, currency)} />
      <PreviewRow
        label={`Avg. Cost${suffix}`}
        value={quantity > 0 && leg.cost > 0 ? formatCurrency(leg.cost / quantity, currency) : '—'}
      />
      {note}
      {suffix ? null : <div className="h-px bg-border" />}
      <PnlRow label={`Unrealized P&L${suffix}`} value={leg.pnl} currency={currency} />
      <ReturnRow label="Return" pct={leg.pct} />
    </>
  );
}

function SellRows({
  leg,
  currency,
  suffix,
  remaining,
  showRemaining,
}: {
  leg: SellLeg;
  currency: string;
  suffix: string;
  remaining: number;
  showRemaining: boolean;
}) {
  return (
    <>
      <PreviewRow label={`Market Value Sold${suffix}`} value={formatCurrency(leg.proceeds, currency)} strong />
      <PreviewRow label="Sale Price" value={leg.salePrice > 0 ? formatCurrency(leg.salePrice, currency) : '—'} />
      <PreviewRow label="Cost of Shares Sold" value={leg.costOfSold > 0 ? formatCurrency(leg.costOfSold, currency) : '—'} />
      <PreviewRow label="Avg. Cost (held)" value={leg.basisPerShare > 0 ? formatCurrency(leg.basisPerShare, currency) : '—'} />
      {suffix ? null : <div className="h-px bg-border" />}
      <PnlRow label={`Realized P&L${suffix}`} value={leg.realized} currency={currency} />
      <ReturnRow label="Return on Cost" pct={leg.pct} />

      {showRemaining ? (
        <>
          <div className="h-px bg-border" />
          <SectionLabel>After this trade</SectionLabel>
          <PreviewRow label="Shares Remaining" value={`${+remaining.toFixed(4)}`} />
          <PreviewRow label="Remaining Value" value={formatCurrency(leg.remainingValue, currency)} />
          {remaining > 0 ? (
            <PnlRow label="Unrealized P&L" value={leg.remainingUnrealized} currency={currency} />
          ) : (
            <p className="text-[12px] text-ink-tertiary">Position fully closed.</p>
          )}
        </>
      ) : null}
    </>
  );
}

function PreviewRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-ink-secondary">{label}</span>
      <span className={cn('tabular-nums', strong ? 'text-base font-semibold text-ink' : 'text-[13px] text-ink')}>{value}</span>
    </div>
  );
}

function PnlRow({ label, value, currency }: { label: string; value: number; currency: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-ink-secondary">{label}</span>
      <span className={cn('text-sm font-semibold tabular-nums', value >= 0 ? 'text-success' : 'text-danger')}>
        {formatSignedCurrency(value, currency)}
      </span>
    </div>
  );
}

function ReturnRow({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-ink-secondary">{label}</span>
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
          pct >= 0 ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
        )}
      >
        <TrendingUp className="h-3 w-3" />
        {formatSignedPct(pct)}
      </span>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">{children}</p>;
}

function Alert({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{children}</p>;
}

function Unavailable({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[10px] bg-surface-2 px-3 py-2 text-[12px] text-ink-secondary">{children}</p>;
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Modal, Button, Input, Tabs, useToast } from '@/components/ui';
import { reconciliationApi } from '@/lib/reconciliation.api';
import { formatCurrency } from '@/lib/utils';
import {
  QTY_TOLERANCE,
  STATUS_LABEL,
  corporateActionHint,
  type ReconciliationRow,
} from '@/services/reconciliationEngine';

type Mode = 'trade' | 'adjustment';

/** Every book opens on the 30 June 2026 close; the server refuses anything on or before it. */
const FIRST_BOOKABLE_DAY = '2026-07-01';

const fmtQty = (n: number) =>
  Math.abs(n - Math.round(n)) < 1e-9
    ? Math.round(n).toLocaleString('en-IN')
    : n.toLocaleString('en-US', { maximumFractionDigits: 6 });

/**
 * One-click resolution of a reconciliation row: a pre-filled entry that would
 * bring Orbit360 to the statement's quantity.
 *
 * Two kinds of entry, matching how the gap arose:
 *   - a missing BUY or SELL, booked through the Add Position path, so the
 *     ledger row and the Holding move together and the cash flow reaches XIRR;
 *   - shares received at no cost (bonus, allotment), booked as a BONUS row
 *     that every engine replays as a share delta.
 * There is no no-cost REMOVAL. No ledger type takes shares out without a
 * consideration that reconstruction, FIFO and the Holdings page all read
 * the same way, so a shortfall is booked as a SELL.
 */
export function FixDiscrepancyModal({
  row,
  clientId,
  currency,
  asOfDate,
  onClose,
  onFixed,
}: {
  row: ReconciliationRow | null;
  clientId: string;
  currency: string;
  asOfDate: string;
  onClose: () => void;
  onFixed: () => void | Promise<void>;
}) {
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>('trade');
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(asOfDate);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const side: 'BUY' | 'SELL' = (row?.diff ?? 0) > 0 ? 'BUY' : 'SELL';
  const canAdjust = (row?.diff ?? 0) > QTY_TOLERANCE;

  // Re-seed the form whenever a different row is opened.
  useEffect(() => {
    if (!row) return;
    const qty = Math.abs(row.diff);
    // A security Orbit360 has never held is best costed at the statement's average
    // (the broker's own cost for exactly these shares). Anything else uses the
    // close, because the statement's average covers every share, not the gap.
    const unit = row.status === 'MISSING_IN_GGC' ? row.statementAvgPrice ?? row.price : row.price;
    setMode('trade');
    setSymbol(row.symbol ?? '');
    setQuantity(String(Number(qty.toFixed(6))));
    setAmount(unit && unit > 0 ? (qty * unit).toFixed(2) : '');
    setDate(asOfDate < FIRST_BOOKABLE_DAY ? FIRST_BOOKABLE_DAY : asOfDate);
    setReference(`Reconciliation ${asOfDate}`);
    setNote('');
    setError(null);
  }, [row, asOfDate]);

  const hint = useMemo(() => (row ? corporateActionHint(row.ggcQty, row.dematQty) : null), [row]);

  if (!row) return null;

  const qty = Number(quantity);
  const amt = Number(amount);
  const qtyValid = Number.isFinite(qty) && qty > 0;
  const sellTooLarge = mode === 'trade' && side === 'SELL' && qty - row.ggcQty > 1e-9;
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= FIRST_BOOKABLE_DAY && date <= asOfDate;
  const valid =
    symbol.trim() !== '' &&
    qtyValid &&
    dateValid &&
    !sellTooLarge &&
    (mode === 'adjustment' || (Number.isFinite(amt) && amt > 0));

  async function submit() {
    if (!valid || !row) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === 'trade') {
        await reconciliationApi.recordTrade(clientId, {
          side,
          symbol: symbol.trim().toUpperCase(),
          quantity: qty,
          amount: amt,
          date,
          reference: reference.trim() || undefined,
        });
      } else {
        await reconciliationApi.recordAdjustment(clientId, {
          symbol: symbol.trim().toUpperCase(),
          quantity: qty,
          date,
          description: note.trim() || undefined,
          reference: reference.trim() || undefined,
        });
      }
      toast({
        tone: 'success',
        title: mode === 'trade' ? `${side === 'BUY' ? 'Buy' : 'Sell'} recorded` : 'Adjustment recorded',
        description: `${fmtQty(qty)} ${row.displaySymbol}. Re-running the reconciliation.`,
      });
      await onFixed();
      onClose();
    } catch (err: any) {
      const raw = err?.response?.data?.message ?? err?.message ?? 'The entry could not be recorded';
      setError(Array.isArray(raw) ? raw.join(' ') : String(raw));
    } finally {
      setSaving(false);
    }
  }

  const price = qtyValid && amt > 0 ? amt / qty : null;

  return (
    <Modal
      isOpen={!!row}
      onClose={() => !saving && onClose()}
      size="lg"
      title={`Resolve ${row.displaySymbol}`}
      description={`${STATUS_LABEL[row.status]}: Orbit360 ${fmtQty(row.ggcQty)} · Demat ${fmtQty(row.dematQty)} · Difference ${
        row.diff > 0 ? '+' : ''
      }${fmtQty(row.diff)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving} disabled={!valid}>
            {mode === 'trade' ? `Record ${side === 'BUY' ? 'Buy' : 'Sell'}` : 'Record Adjustment'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Tabs
          tabs={[
            { value: 'trade', label: `Log ${side === 'BUY' ? 'Buy' : 'Sell'}` },
            { value: 'adjustment', label: 'Corporate Action / Adjustment' },
          ]}
          value={mode}
          onChange={(v) => setMode(v as Mode)}
        />

        {hint && (
          <div className="flex gap-2 rounded-[10px] border border-border bg-surface-2 p-3 text-[13px] text-ink-secondary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <p>{hint}</p>
          </div>
        )}

        {row.status === 'MISSING_IN_DEMAT' && mode === 'trade' && (
          <div className="flex gap-2 rounded-[10px] border border-border bg-surface-2 p-3 text-[13px] text-ink-secondary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <p>
              If the demat lists this company under a new name or symbol, it was renamed or merged. Record that in
              the Corporate Actions Hub instead of a sale, which would realise a gain that never happened. Pledged shares
              stay in the demat. If the statement shows only free balances, map the pledged column as well.
            </p>
          </div>
        )}

        {mode === 'adjustment' && !canAdjust ? (
          <div className="flex gap-2 rounded-[10px] border border-warning/40 bg-warning-soft p-3 text-[13px] text-ink">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <p>
              Orbit360 holds more shares than the demat. No ledger entry removes shares at no cost in a way that
              performance, tax lots and the Holdings page all read the same way. Book the shortfall as a sale at
              the consideration actually received (enter the market value for an off-market transfer or gift). A
              reverse split or a demerger belongs in the Corporate Actions Hub.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Symbol"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              helper={
                row.symbol
                  ? row.status === 'MISSING_IN_GGC'
                    ? 'Resolved from the statement. Edit if Orbit360 books it under another listing.'
                    : 'As Orbit360 books it.'
                  : 'Could not be resolved from the statement. Enter the symbol, e.g. RELIANCE.NS.'
              }
              disabled={row.status !== 'MISSING_IN_GGC'}
              required
            />
            <Input
              label="Quantity"
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              error={sellTooLarge ? `Orbit360 holds only ${fmtQty(row.ggcQty)}` : undefined}
              required
            />
            <Input
              label={mode === 'trade' ? 'Trade Date' : 'Credit Date'}
              type="date"
              value={date}
              min={FIRST_BOOKABLE_DAY}
              max={asOfDate}
              onChange={(e) => setDate(e.target.value)}
              error={
                !date || dateValid
                  ? undefined
                  : date < FIRST_BOOKABLE_DAY
                    ? 'Every book opens on the 30 June 2026 close. Date it 1 July 2026 or later.'
                    : 'Date it on or before the reconciliation date, or the next run will not see it.'
              }
              helper="On or before the reconciliation date, so the next run sees it."
              required
            />
            {mode === 'trade' ? (
              <Input
                label={side === 'BUY' ? 'Amount Paid' : 'Proceeds Received'}
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                helper={price !== null ? `${formatCurrency(price, currency)} per share` : 'Total consideration for the trade'}
                required
              />
            ) : (
              <Input
                label="Description"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. 1:1 bonus credited"
              />
            )}
            <Input
              label="Reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              containerClassName="sm:col-span-2"
            />
          </div>
        )}

        {mode === 'adjustment' && canAdjust && (
          <p className="text-xs text-ink-secondary">
            Booked as a bonus: the shares join the position at zero cost and no cash moves, so the average cost
            falls and no return is created. Shares that were paid for (an IPO allotment, a rights issue) are a
            buy. Log them on the other tab with the amount paid.
          </p>
        )}

        {error && (
          <p className="flex items-start gap-1.5 text-[13px] font-medium text-danger">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

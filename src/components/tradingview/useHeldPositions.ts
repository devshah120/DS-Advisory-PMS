'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@/lib/api';
import type { Market } from '@/lib/market-scope';
import type { Holding } from '@/types';
import type { HeldPosition } from './StockTearSheetDrawer';

/**
 * The book's open positions merged by symbol, for pages that list stocks but
 * carry no cost (the two Watchlists). Nothing is fetched until `load` is
 * called, which the page does when the first tear-sheet opens.
 */
export function useHeldPositions(market: Market) {
  const [rows, setRows] = useState<Holding[] | null>(null);
  const requested = useRef<Market | null>(null);

  useEffect(() => {
    requested.current = null;
    setRows(null);
  }, [market]);

  const load = useCallback(() => {
    if (requested.current === market) return;
    requested.current = market;
    apiClient
      .getClient()
      .get<Holding[]>('/holdings', { params: { market } })
      .then((res) => requested.current === market && setRows(res.data))
      .catch(() => {
        // The tear-sheet still opens, without a holding line; the next one retries.
        if (requested.current === market) requested.current = null;
      });
  }, [market]);

  /** The position in `symbol` across these accounts (every account when omitted). */
  const heldIn = useCallback(
    (symbol: string, accounts?: { ids: string[]; label: string }): HeldPosition | null => {
      const own = (rows ?? []).filter(
        (h) => h.ticker === symbol && h.quantity > 1e-9 && (!accounts || accounts.ids.includes(h.clientId)),
      );
      if (!own.length) return null;
      const quantity = own.reduce((s, h) => s + h.quantity, 0);
      const cost = own.reduce((s, h) => s + h.quantity * h.averageCost, 0);
      const value = own.reduce((s, h) => s + h.quantity * h.currentPrice, 0);
      return {
        owner: accounts?.label ?? `${own.length} account${own.length === 1 ? '' : 's'}`,
        quantity,
        averageCost: cost / quantity,
        value,
        pnl: value - cost,
      };
    },
    [rows],
  );

  return { load, heldIn };
}

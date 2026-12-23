'use client';

import { useCallback, useEffect, useState } from 'react';
import { fxApi, type FxRate } from '@/lib/fx.api';
import { flipRate, fxPair, rateInput, rateLooksWrong } from '@/lib/tradeCurrency';

/**
 * The two rates a foreign trade needs: the trade date's, which the user may
 * replace with their broker's, and the live one. Idle when the trade is in the
 * book's own currency.
 *
 * Rates are shown the way the pair is quoted ('161.77' for USD/JPY) and handed
 * out as book currency per one unit traded, which is what every sum uses.
 */
export function useTradeFx(trade: string, book: string, date: string) {
  const foreign = trade !== book;
  const pair = fxPair(trade, book);

  const [input, setInput] = useState('');
  const [onDate, setOnDate] = useState<FxRate | null>(null);
  const [spot, setSpot] = useState<FxRate | null>(null);
  const [edited, setEdited] = useState(false);
  const [dateStatus, setDateStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [spotStatus, setSpotStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  // A new pair or date means a new rate: one typed for the old date is dropped.
  useEffect(() => {
    setInput('');
    setOnDate(null);
    setEdited(false);
    if (!foreign || !date) return;
    let ignore = false;
    setDateStatus('loading');
    fxApi
      .rate(trade, book, date)
      .then((r) => {
        if (ignore) return;
        setOnDate(r);
        setInput(rateInput(flipRate(r.rate, fxPair(trade, book), trade)));
        setDateStatus('ready');
      })
      .catch(() => {
        if (!ignore) setDateStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [foreign, trade, book, date]);

  useEffect(() => {
    if (!foreign) {
      setSpot(null);
      return;
    }
    let ignore = false;
    setSpotStatus('loading');
    fxApi
      .rate(trade, book)
      .then((r) => {
        if (ignore) return;
        setSpot(r);
        setSpotStatus('ready');
      })
      .catch(() => {
        if (ignore) return;
        setSpot(null);
        setSpotStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [foreign, trade, book, attempt]);

  // Never show the last pair's spot against this one while its own loads.
  const currentSpot = spot && spot.from === trade && spot.to === book ? spot : null;
  const typed = Number(input) || 0;
  const forPair = onDate && onDate.from === trade && onDate.to === book ? onDate : null;
  const marketOnDate = forPair ? flipRate(forPair.rate, pair, trade) : null;

  return {
    foreign,
    pair,
    input,
    setInput: useCallback((v: string) => {
      setInput(v);
      setEdited(true);
    }, []),
    /** Put the market's rate back after an edit. */
    reset: () => {
      if (marketOnDate) setInput(rateInput(marketOnDate));
      setEdited(false);
    },
    edited,
    onDate: forPair,
    dateStatus,
    looksWrong: rateLooksWrong(typed, marketOnDate),
    marketOnDate,
    /** Book currency per one unit traded; 1 in the book's own currency, 0 when unknown. */
    tradeRate: !foreign ? 1 : !edited && forPair ? forPair.rate : flipRate(typed, pair, trade),
    spotRate: !foreign ? 1 : currentSpot?.rate ?? 0,
    spot: currentSpot,
    spotStatus,
    refreshSpot: () => setAttempt((n) => n + 1),
  };
}

export type TradeFx = ReturnType<typeof useTradeFx>;

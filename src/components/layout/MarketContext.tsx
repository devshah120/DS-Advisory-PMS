'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useSession } from './SessionContext';
import {
  ALL_MARKETS,
  BASE_CURRENCY_STORAGE_KEY,
  DEFAULT_BASE_CURRENCY,
  DEFAULT_MARKET,
  MARKET_META,
  MARKET_STORAGE_KEY,
  VIEW_STORAGE_KEY,
  type BaseCurrency,
  type Market,
  type MarketMeta,
  parseBaseCurrency,
  parseMarket,
} from '@/lib/market-scope';

interface MarketContextValue {
  market: Market;
  meta: MarketMeta;
  setMarket: (market: Market) => void;
  /**
   * False until the persisted choice has been read from localStorage.
   *
   * Pages gate their fetches on this so they issue ONE request for the correct
   * book, rather than firing for the US default on mount and then immediately
   * refetching for India — which would flash the wrong book's AUM on screen for
   * anyone whose saved selection is India.
   */
  ready: boolean;
  /** The books this login may open (Portfolio Managers > Books). Usually both. */
  allowedMarkets: Market[];
  /**
   * The Global Consolidated view: both books in one base currency. While it
   * is on, `market` still holds the last book chosen, so switching back lands
   * where the user was; pages that support Global read `isGlobal` first.
   */
  isGlobal: boolean;
  /** The Global view's reporting currency. */
  baseCurrency: BaseCurrency;
  /** Only a login that may open both books, and not a client login, can consolidate. */
  canUseGlobal: boolean;
  setGlobal: (base: BaseCurrency) => void;
}

const MarketContext = createContext<MarketContextValue | null>(null);

/**
 * Holds which book of business (US or India) the app is currently showing.
 *
 * The selection lives above the router so it survives navigation — switching to
 * India on the dashboard and then opening Holdings keeps you in the Indian book.
 * It is persisted to localStorage rather than the URL because it is a workspace
 * preference, not a property of any one page, and a PM who manages the Indian
 * book should land in it on every sign-in.
 *
 * Deliberately NOT initialised from localStorage in useState: that runs during
 * SSR/hydration where `window` doesn't exist, and reading it in the initialiser
 * would make the server and client render disagree. The effect below applies the
 * stored value on mount instead, with `ready` telling consumers when to fetch.
 */
export function MarketProvider({ children }: { children: ReactNode }) {
  const [chosen, setMarketState] = useState<Market>(DEFAULT_MARKET);
  const [storedRead, setReady] = useState(false);
  const { profile, role, ready: sessionReady } = useSession();
  const [view, setView] = useState<'book' | 'global'>('book');
  const [baseCurrency, setBaseCurrency] = useState<BaseCurrency>(DEFAULT_BASE_CURRENCY);

  // A login limited to one book is held in it, whatever the browser last saved.
  // Waiting for the profile keeps pages from fetching the wrong book first.
  const allowedMarkets = useMemo<Market[]>(() => {
    const own = (profile?.markets ?? []).filter((m): m is Market => ALL_MARKETS.includes(m as Market));
    return own.length ? ALL_MARKETS.filter((m) => own.includes(m)) : ALL_MARKETS;
  }, [profile?.markets]);
  const market: Market = allowedMarkets.includes(chosen) ? chosen : allowedMarkets[0];
  const ready = storedRead && sessionReady;
  const canUseGlobal = allowedMarkets.length > 1 && role !== 'viewer';
  const isGlobal = view === 'global' && canUseGlobal;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MARKET_STORAGE_KEY);
      if (saved) setMarketState(parseMarket(saved));
      if (window.localStorage.getItem(VIEW_STORAGE_KEY) === 'global') setView('global');
      setBaseCurrency(parseBaseCurrency(window.localStorage.getItem(BASE_CURRENCY_STORAGE_KEY)));
    } catch {
      // A blocked/full localStorage just means the default book — not an error
      // worth surfacing, since the selector still works for this session.
    }
    setReady(true);
  }, []);

  const setMarket = useCallback((next: Market) => {
    if (!allowedMarkets.includes(next)) return;
    setMarketState(next);
    // Choosing a book leaves the Global view.
    setView('book');
    try {
      window.localStorage.setItem(MARKET_STORAGE_KEY, next);
      window.localStorage.setItem(VIEW_STORAGE_KEY, 'book');
    } catch {
      // Selection still applies in-memory for this session.
    }
  }, [allowedMarkets]);

  const setGlobal = useCallback((base: BaseCurrency) => {
    if (!canUseGlobal) return;
    setView('global');
    setBaseCurrency(base);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, 'global');
      window.localStorage.setItem(BASE_CURRENCY_STORAGE_KEY, base);
    } catch {
      // Selection still applies in-memory for this session.
    }
  }, [canUseGlobal]);

  const value = useMemo<MarketContextValue>(
    () => ({
      market,
      meta: MARKET_META[market],
      setMarket,
      ready,
      allowedMarkets,
      isGlobal,
      baseCurrency,
      canUseGlobal,
      setGlobal,
    }),
    [market, setMarket, ready, allowedMarkets, isGlobal, baseCurrency, canUseGlobal, setGlobal],
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket(): MarketContextValue {
  const ctx = useContext(MarketContext);
  if (!ctx) {
    throw new Error('useMarket must be used inside a MarketProvider');
  }
  return ctx;
}

/**
 * Just the selected book's currency code — 'USD' or 'INR'.
 *
 * A convenience for the many small presentational components that render money
 * and need nothing else from the context. Threading a `currency` prop down
 * through every one of them would be a wide, purely mechanical change to code
 * that is otherwise unrelated to markets; reading it here keeps each component's
 * signature as it was.
 *
 * Falls back to USD outside a provider rather than throwing, so a component can
 * still be rendered in isolation (a test, a storybook) without being wrapped.
 */
export function useCurrency(): string {
  const ctx = useContext(MarketContext);
  if (!ctx) return 'USD';
  // In the Global view every figure is in the base currency.
  return ctx.isGlobal ? ctx.baseCurrency : ctx.meta.currency;
}

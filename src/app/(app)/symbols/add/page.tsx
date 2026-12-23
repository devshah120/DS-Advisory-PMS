'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Hash,
  Building2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { marketApi, SymbolNotFoundError } from '@/lib/market.api';
import { Client, Holding } from '@/types';
import { formatCurrency, formatSignedCurrency, cn } from '@/lib/utils';
import { parseApiError } from '@/lib/clients.api';
import { currencyFromSuffix, flipRate, formatRate, previewBuy, previewSell } from '@/lib/tradeCurrency';
import { useTradeFx } from '@/components/symbols/useTradeFx';
import { TradeCurrencyRow } from '@/components/symbols/TradeCurrencyRow';
import { PositionPreview } from '@/components/symbols/PositionPreview';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { Card, CardHeader, Input, Select, Button, useToast } from '@/components/ui';

/** Today in the yyyy-mm-dd shape a date input expects, in local time. */
const today = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

const initial = {
  side: 'buy' as 'buy' | 'sell',
  clientId: '',
  tradeDate: today(),
  ticker: '',
  company: '',
  quantity: '',
  amountInvested: '',
  currentPrice: '',
  sector: '',
  industry: '',
  country: '',
  theme: '',
  exchange: '',
};

type FormState = typeof initial;

/** Fields the ticker lookup fills in; it never clobbers one the user has typed into. */
const AUTOFILLED = [
  'company',
  'sector',
  'industry',
  'country',
  'theme',
  'exchange',
  'currentPrice',
] as const;

type LookupStatus = 'idle' | 'loading' | 'found' | 'notfound' | 'error';

const DEBOUNCE_MS = 500;

export default function AddSymbolPage() {
  // The book decides how a bare ticker resolves — "RELIANCE" is only a valid
  // symbol under the Indian book, where it qualifies to RELIANCE.NS.
  const { market, meta } = useMarket();
  // What the ledger is kept in. What the TICKET is in is `tradeCurrency` below:
  // the ticker decides that, and the book selector never does.
  const bookCurrency = meta.currency;

  usePageHeading({
    title: 'Add Position',
    subtitle: `Record a new holding for a client account · ${meta.label} book`,
  });

  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(initial);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [status, setStatus] = useState<LookupStatus>('idle');
  const [resolved, setResolved] = useState<
    {
      company: string;
      exchange: string;
      symbol: string;
      currency?: string;
      currencyConfirmed: boolean;
      priceNote?: string;
    } | null
  >(null);

  // Only offered while the currency is a guess; dropped with the ticker.
  const [currencyChoice, setCurrencyChoice] = useState<string | null>(null);
  /** Which currency the amount box is being typed in. */
  const [amountIn, setAmountIn] = useState<'trade' | 'book'>('trade');
  /** The figure typed before the last currency switch, and what the box was given for it. */
  const [carried, setCarried] = useState<{ typed: string; shown: string; rate: number } | null>(null);

  // The client's open lot in this ticker, when they have one. A sell is a
  // disposal out of THIS position, so its P&L can only be measured against the
  // basis recorded here — without it there is nothing to realise a gain against.
  const [openLot, setOpenLot] = useState<Holding | null>(null);
  const [lotLoading, setLotLoading] = useState(false);

  // Fields the user edited by hand. The lookup leaves these alone so an
  // in-flight response can't overwrite something typed while it was pending.
  const touched = useRef<Set<string>>(new Set());
  const inflight = useRef<AbortController | null>(null);

  // Only the selected book's clients are offered, so a position can't be filed
  // against a mandate from the other book.
  useEffect(() => {
    apiClient
      .getClient()
      .get('/clients', { params: { market } })
      .then((r) => setClients(r.data.data || r.data))
      .catch(() => {});
  }, [market]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }));
  };

  // Manual edits to an autofilled field opt it out of future lookups.
  const setManual = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    touched.current.add(k);
    set(k, v);
  };

  const runLookup = useCallback(async (ticker: string) => {
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;

    setStatus('loading');
    try {
      const data = await marketApi.lookup(ticker, market, controller.signal);
      if (controller.signal.aborted) return;

      // A later keystroke may have superseded this request. Compare against the
      // ticker THIS call asked for, and bail before touching any state — the
      // guard used to sit inside setForm, which left `resolved` and `status` to
      // be written by whichever response happened to land last. Extending "HEI"
      // to "HEI-A" would then save the position under the common stock: both
      // classes report the same company and exchange, so nothing on the form
      // revealed that the earlier response had won.
      //
      // Compare BOTH forms of the resolved symbol: under the Indian book the
      // user typed "RELIANCE" while the server answers "RELIANCE.NS", and
      // matching only the qualified form would discard every Indian lookup.
      if (ticker !== data.ticker && ticker !== data.displayTicker) return;

      setForm((prev) => {
        const next = { ...prev };
        for (const field of AUTOFILLED) {
          if (touched.current.has(field)) continue;
          const value =
            field === 'currentPrice'
              ? data.currentPrice != null
                ? String(data.currentPrice)
                : ''
              : (data[field] ?? '');
          if (value) next[field] = value;
        }
        return next;
      });

      setErrors((e) => ({ ...e, ticker: '', company: '' }));
      // `symbol` is the fully-qualified form the position must be SAVED under —
      // an Indian holding stored as "RELIANCE" instead of "RELIANCE.NS" would
      // never resolve a price again.
      setResolved({
        company: data.company,
        exchange: data.exchange,
        symbol: data.ticker,
        currency: data.currency,
        currencyConfirmed: !!data.currency && data.currencyConfirmed !== false,
        priceNote: data.priceNote,
      });
      setStatus('found');
    } catch (err) {
      if (controller.signal.aborted) return;
      setResolved(null);
      setStatus(err instanceof SymbolNotFoundError ? 'notfound' : 'error');
    }
  }, [market]);

  // Debounce so a fast typist doesn't fire a request per keystroke.
  useEffect(() => {
    const ticker = form.ticker.trim().toUpperCase();
    setCurrencyChoice(null);
    if (ticker.length < 1) {
      inflight.current?.abort();
      setStatus('idle');
      setResolved(null);
      return;
    }
    // Drop the previous resolution the moment the ticker changes. Without this
    // the form would still be holding the symbol resolved for the OLD text
    // while the new lookup is in flight, and submitting in that window saves
    // the position under the previous ticker.
    setResolved(null);
    setStatus('loading');

    const id = setTimeout(() => runLookup(ticker), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [form.ticker, runLookup]);

  useEffect(() => () => inflight.current?.abort(), []);

  // Look up the client's open lot in this ticker. Runs for buys as well as
  // sells: a buy into an existing position is averaged into it server-side, and
  // showing the resulting blended basis beats letting it surprise the user
  // after the fact.
  useEffect(() => {
    // Key off the RESOLVED symbol, not the raw text. The server merges a buy on
    // an exact ticker match, so matching the half-typed "HEI" against the HEICO
    // common lot would promise a merge that a "HEI-A" buy will not actually make.
    // Waiting for the resolution keeps this preview honest about which lot the
    // trade lands in.
    const ticker = resolved?.symbol;
    if (!form.clientId || !ticker) {
      setOpenLot(null);
      return;
    }

    let cancelled = false;
    setLotLoading(true);

    apiClient
      .getClient()
      .get<Holding[]>(`/holdings/client/${form.clientId}`)
      .then((r) => {
        if (cancelled) return;
        const rows = Array.isArray(r.data) ? r.data : [];
        // `resolved.symbol` is already fully qualified, so this matches the
        // stored form directly — the same key the server merges on.
        const match = rows.find(
          (h) => h.quantity > 0 && h.ticker?.toUpperCase() === ticker,
        );
        setOpenLot(match ?? null);
      })
      .catch(() => {
        if (!cancelled) setOpenLot(null);
      })
      .finally(() => {
        if (!cancelled) setLotLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [form.clientId, resolved?.symbol]);

  // The provider's currency, else a person's correction, else the exchange's.
  const confirmed = !!resolved?.currencyConfirmed;
  const tradeCurrency =
    (confirmed ? resolved?.currency : null) ??
    currencyChoice ??
    resolved?.currency ??
    currencyFromSuffix(form.ticker) ??
    bookCurrency;
  const fx = useTradeFx(tradeCurrency, bookCurrency, form.tradeDate);
  const { foreign, tradeRate, spotRate } = fx;
  // Nothing to choose for an ordinary ticker; offered when the lookup could not say.
  const showCurrencyRow = foreign || (!!resolved && !confirmed) || (status === 'error' && !!form.ticker.trim());

  // The toggle means nothing without two currencies to choose between.
  useEffect(() => {
    if (!foreign) setAmountIn('trade');
  }, [foreign]);

  const qty = parseFloat(form.quantity) || 0;
  const typedAmount = parseFloat(form.amountInvested) || 0;
  // Until the box is retyped it still stands for the figure it was converted
  // from. Converting its rounded cents back would book ¥25,000 as ¥25,000.05.
  const typedBefore =
    carried && carried.shown === form.amountInvested && carried.rate === tradeRate ? carried.typed : null;
  /** The consideration in the trade's own currency, whichever box it was typed in. */
  const amountNative =
    amountIn === 'trade'
      ? typedAmount
      : typedBefore !== null
        ? parseFloat(typedBefore) || 0
        : tradeRate > 0
          ? typedAmount / tradeRate
          : 0;
  const amountCurrency = amountIn === 'trade' ? tradeCurrency : bookCurrency;

  /** Switches the box's currency and carries the figure across at the trade-date rate. */
  const switchAmount = (to: 'trade' | 'book') => {
    if (to === amountIn) return;
    if (typedAmount > 0 && tradeRate > 0) {
      const converted = to === 'book' ? typedAmount * tradeRate : typedAmount / tradeRate;
      const shown = typedBefore ?? String(Number(converted.toFixed(2)));
      setCarried({ typed: form.amountInvested, shown, rate: tradeRate });
      set('amountInvested', shown);
    }
    setAmountIn(to);
  };
  const price = parseFloat(form.currentPrice) || 0;
  const isSell = form.side === 'sell';

  /**
   * Fills the ticket to close the position out completely.
   *
   * Quantity is copied from the lot verbatim rather than rounded — a lot of
   * 46.414 shares only closes to exactly zero if all 46.414 are sold, and a
   * tidied 46.41 would leave a fractional stub behind that still renders as an
   * open position.
   *
   * Proceeds are seeded at the current price because the field is required and
   * a market exit is the common case; the user can still overwrite it with the
   * actual fill before submitting, which is why this is a starting point rather
   * than a locked value.
   */
  const sellAll = () => {
    if (!openLot) return;
    set('quantity', String(openLot.quantity));
    // The lot's stored price is in the book's currency, the box may not be.
    const native = price > 0 ? price : tradeRate > 0 ? openLot.currentPrice / tradeRate : 0;
    const atPrice = amountIn === 'trade' ? native : native * tradeRate;
    if (atPrice > 0) {
      // toFixed(2) matches the field's own step, so the seeded figure is one
      // the user could have typed themselves.
      set('amountInvested', (openLot.quantity * atPrice).toFixed(2));
    }
  };

  /** True when the ticket already closes the whole lot, within float dust. */
  const isFullExit =
    isSell && openLot != null && qty > 0 && Math.abs(openLot.quantity - qty) < 1e-9;

  // On a buy this is the cost of the shares acquired. On a sell it is the gross
  // proceeds, so it must never be divided into a per-share "cost" — the basis of
  // sold shares comes from the lot being sold, not from this trade.
  const avgCost = !isSell && qty > 0 ? amountNative / qty : 0;
  /** The held lot's average cost in the trade's currency; null when it was never recorded. */
  const heldCost = !openLot ? null : foreign ? openLot.averageCostNative ?? null : openLot.averageCost;

  /**
   * What the ticket does, once per currency.
   *
   * A sell's proceeds are what the sale brings in; the basis given up is that
   * quantity at the lot's average cost. The difference is REALISED: the shares
   * are gone. What is left keeps its basis and stays unrealised, at spot.
   *
   * In the book's currency the proceeds convert at the sale date's rate and the
   * basis is the one the lot already carries, from its own purchase rates.
   */
  const buyLegs = useMemo(
    () => previewBuy({ quantity: qty, price, amountNative, tradeRate, spotRate }),
    [qty, price, amountNative, tradeRate, spotRate],
  );
  const sellLegs = useMemo(() => {
    // Proceeds follow the amount entered; the price stands in until there is one.
    const proceeds = amountNative > 0 ? amountNative : qty * price;
    const held = openLot?.quantity ?? 0;
    return {
      native:
        openLot && heldCost === null
          ? null
          : previewSell({ quantity: qty, proceeds, price, basisPerShare: heldCost ?? 0, held }),
      base:
        tradeRate > 0 && spotRate > 0
          ? previewSell({
              quantity: qty,
              proceeds: proceeds * tradeRate,
              price: price * spotRate,
              basisPerShare: openLot?.averageCost ?? 0,
              held,
            })
          : null,
    };
  }, [qty, price, amountNative, tradeRate, spotRate, openLot, heldCost]);

  const fxCaption = `Trade FX: ${formatRate(flipRate(tradeRate, fx.pair, tradeCurrency))} | Spot FX: ${formatRate(flipRate(spotRate, fx.pair, tradeCurrency))}`;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.clientId) e.clientId = 'Select a client';
    if (!form.tradeDate) e.tradeDate = 'Enter the trade date';
    else if (new Date(`${form.tradeDate}T00:00:00`) > new Date()) {
      e.tradeDate = 'Trade date cannot be in the future';
    }
    if (!form.ticker.trim()) e.ticker = 'Ticker is required';
    else if (status === 'notfound') e.ticker = 'Unknown ticker';
    if (!form.company.trim()) e.company = 'Company name is required';
    if (qty <= 0) e.quantity = 'Enter a quantity';
    if (typedAmount <= 0) {
      e.amountInvested = isSell ? 'Enter the sale proceeds' : 'Enter the amount invested';
    }
    if (price <= 0) e.currentPrice = 'Enter current price';
    if (foreign) {
      if (!(tradeRate > 0)) e.fxRate = `Enter the ${fx.pair.label} rate on the trade date`;
      else if (fx.looksWrong) {
        e.fxRate = `The market rate was ${formatRate(fx.marketOnDate ?? 0)}. Enter ${fx.pair.counts} per 1 ${fx.pair.one}.`;
      }
    }

    // A sell has to come out of something. Catching it here keeps the user from
    // losing the form to a 400 the server would raise for the same reason.
    if (isSell && form.clientId && form.ticker.trim() && !lotLoading) {
      if (!openLot) {
        e.ticker = 'This client holds no open position in this ticker';
      } else if (qty - openLot.quantity > 1e-9) {
        // Tolerance rather than a bare `>`: "Sell All" fills the quantity from
        // the lot itself, and a strict comparison can reject that exact figure
        // on float dust alone.
        e.quantity = `Only ${openLot.quantity} shares held`;
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      // Only the keys CreateHoldingDto accepts — the API rejects unknown fields.
      // marketValue and unrealizedPnL are derived server-side; a buy into an
      // existing ticker is averaged into it there.
      await apiClient.getClient().post('/holdings', {
        clientId: form.clientId,
        // The RESOLVED symbol, so an Indian position is stored fully qualified
        // ('RELIANCE.NS') and stays priceable. Falls back to what was typed when
        // no lookup succeeded — the same behaviour as before this book existed.
        ticker: resolved?.symbol ?? form.ticker.trim().toUpperCase(),
        company: form.company.trim(),
        sector: form.sector.trim(),
        industry: form.industry.trim(),
        country: form.country.trim(),
        theme: form.theme.trim(),
        exchange: form.exchange.trim(),
        quantity: isSell ? -qty : qty,
        // Everything the ledger adds up is in the book's currency. For a foreign
        // trade the server works the amount out itself from the native figure
        // and the trade-date rate, and keeps all three.
        ...(foreign ? { tradeCurrency, amountNative, fxRateToBase: tradeRate } : {}),
        // On a sell the basis of the shares leaving is the lot's average cost —
        // proceeds divided by quantity would overwrite the basis with the sale
        // price and silently erase the gain being realised.
        averageCost: isSell ? (openLot?.averageCost ?? 0) : avgCost * tradeRate,
        // The price the sale actually executed at, derived from the proceeds
        // entered rather than the last close, so realised P&L matches the ticket.
        currentPrice:
          isSell && qty > 0 ? (amountNative * tradeRate) / qty : price * (spotRate > 0 ? spotRate : tradeRate),
        // Dates the ledger row this creates. XIRR weights flows by date, so a
        // back-dated trade has to carry its own date rather than land on today.
        date: new Date(`${form.tradeDate}T00:00:00`).toISOString(),
        amountInvested: amountNative * tradeRate,
      });
      toast({
        tone: 'success',
        title: isSell ? 'Sell recorded' : 'Position added',
        description: isSell
          ? `${form.ticker.toUpperCase()} — ${formatCurrency(amountNative, tradeCurrency)} proceeds, ${formatSignedCurrency(amountNative * tradeRate - (openLot?.averageCost ?? 0) * qty, bookCurrency)} realised.`
          : `${form.ticker.toUpperCase()} buy saved.`,
      });
      setTimeout(() => router.push('/holdings'), 800);
    } catch (err) {
      toast({ tone: 'error', title: 'Could not add position', description: parseApiError(err).message });
      setLoading(false);
    }
  };

  const tickerHelper =
    status === 'loading'
      ? 'Looking up symbol…'
      : status === 'found' && resolved
        ? // Lead with the SYMBOL that actually resolved. Share classes of the
          // same issuer return an identical company and exchange (HEI and HEI-A
          // are both "HEICO Corporation · NYSE"), so without the symbol here
          // there is nothing on the form that distinguishes the one being saved.
          `${resolved.symbol} · ${resolved.company}${resolved.exchange ? ` · ${resolved.exchange}` : ''}`
        : status === 'error'
          ? 'Lookup unavailable — enter details manually'
          : undefined;

  return (
    <>
      <button
        onClick={() => router.back()}
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Position" subtitle="Instrument and account assignment" />
            <div className="mt-6 space-y-5">
              <div className="space-y-1.5">
                <span className="block text-[13px] font-medium text-ink">Side</span>
                <div className="grid grid-cols-2 gap-2 rounded-[12px] border border-border bg-surface-2 p-1">
                  {(['buy', 'sell'] as const).map((s) => {
                    const active = form.side === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => set('side', s)}
                        className={cn(
                          'flex h-9 items-center justify-center rounded-[9px] text-[13px] font-semibold capitalize transition-colors',
                          active
                            ? s === 'buy'
                              ? 'bg-success text-white shadow-sm'
                              : 'bg-danger text-white shadow-sm'
                            : 'text-ink-secondary hover:text-ink'
                        )}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Select
                  label="Client Account"
                  required
                  value={form.clientId}
                  onChange={(e) => set('clientId', e.target.value)}
                  error={errors.clientId}
                >
                  <option value="">Select a client…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Trade Date"
                  required
                  type="date"
                  max={today()}
                  value={form.tradeDate}
                  onChange={(e) => set('tradeDate', e.target.value)}
                  error={errors.tradeDate}
                  helper="When the trade happened — drives XIRR"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Input
                  label="Ticker"
                  required
                  placeholder="AAPL"
                  leftIcon={<Hash className="h-4 w-4" />}
                  rightAddon={
                    status === 'loading' ? (
                      <Loader2 className="h-4 w-4 animate-spin text-ink-tertiary" />
                    ) : undefined
                  }
                  value={form.ticker}
                  onChange={(e) => set('ticker', e.target.value.toUpperCase())}
                  error={errors.ticker || (status === 'notfound' ? 'Unknown ticker' : undefined)}
                  success={status === 'found' ? tickerHelper : undefined}
                  helper={status === 'found' ? undefined : tickerHelper}
                  className="uppercase"
                  autoComplete="off"
                />
                <Input
                  label="Company"
                  required
                  placeholder="Apple Inc."
                  leftIcon={<Building2 className="h-4 w-4" />}
                  value={form.company}
                  onChange={(e) => setManual('company', e.target.value)}
                  error={errors.company}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <Input
                  label="Quantity"
                  required
                  type="number"
                  step="any"
                  min="0"
                  placeholder="100"
                  value={form.quantity}
                  onChange={(e) => set('quantity', e.target.value)}
                  error={errors.quantity}
                  // Only offered on a sell with something to sell: on a buy
                  // there is no "all" to mean anything, and with no open lot
                  // the button would have nothing to fill from.
                  rightAddon={
                    isSell && openLot && openLot.quantity > 0 ? (
                      <button
                        type="button"
                        onClick={sellAll}
                        title={`Sell the full ${openLot.quantity} shares held`}
                        className={cn(
                          'pointer-events-auto rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide transition-colors',
                          isFullExit
                            ? 'bg-danger text-white'
                            : 'bg-danger-soft text-danger hover:bg-danger hover:text-white'
                        )}
                      >
                        All
                      </button>
                    ) : undefined
                  }
                  helper={
                    isSell && openLot
                      ? isFullExit
                        ? `Closing the full ${openLot.quantity}-share position`
                        : `${openLot.quantity} shares held`
                      : undefined
                  }
                />
                <Input
                  label={isSell ? 'Sale Proceeds' : 'Amount Invested'}
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="15000.00"
                  rightAddon={amountCurrency}
                  value={form.amountInvested}
                  onChange={(e) => set('amountInvested', e.target.value)}
                  error={errors.amountInvested}
                  helper={
                    foreign && typedAmount > 0 && tradeRate > 0
                      ? `= ${
                          amountIn === 'trade'
                            ? formatCurrency(amountNative * tradeRate, bookCurrency)
                            : formatCurrency(amountNative, tradeCurrency)
                        } at the trade-date rate`
                      : isSell
                        ? 'Gross amount the shares sold for'
                        : undefined
                  }
                />
                <Input
                  label={isSell ? 'Avg. Cost (held)' : 'Avg. Cost'}
                  readOnly
                  tabIndex={-1}
                  placeholder="—"
                  rightAddon={isSell && heldCost === null ? bookCurrency : tradeCurrency}
                  value={
                    isSell
                      ? openLot
                        ? (heldCost ?? openLot.averageCost).toFixed(2)
                        : ''
                      : avgCost > 0
                        ? avgCost.toFixed(2)
                        : ''
                  }
                  helper={
                    isSell
                      ? 'Basis of the shares being sold'
                      : 'Amount invested ÷ quantity'
                  }
                  className="cursor-default bg-surface-2"
                />
              </div>

              {foreign ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[13px] text-ink-secondary">
                    {isSell ? 'Enter the proceeds in' : 'Enter the amount in'}
                  </span>
                  <div className="inline-flex rounded-[10px] border border-border bg-surface-2 p-0.5">
                    {([['trade', tradeCurrency], ['book', bookCurrency]] as const).map(([key, code]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={amountIn === key}
                        onClick={() => switchAmount(key)}
                        className={cn(
                          'h-7 rounded-[8px] px-3 text-[12px] font-semibold transition-colors',
                          amountIn === key ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
                        )}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <Input
                label="Current Price"
                required
                type="number"
                step="0.01"
                min="0"
                placeholder="175.00"
                rightAddon={tradeCurrency}
                value={form.currentPrice}
                onChange={(e) => setManual('currentPrice', e.target.value)}
                error={errors.currentPrice}
                helper={resolved?.priceNote ?? 'Auto-filled from the last close; override if needed'}
              />

              {showCurrencyRow ? (
                <TradeCurrencyRow
                  currency={tradeCurrency}
                  onCurrency={setCurrencyChoice}
                  locked={confirmed}
                  fx={fx}
                  error={errors.fxRate && (!(tradeRate > 0) || fx.looksWrong) ? errors.fxRate : undefined}
                />
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Classification"
              subtitle="Auto-filled from the ticker — edit to override"
              action={
                form.ticker.trim() ? (
                  <button
                    type="button"
                    onClick={() => {
                      AUTOFILLED.forEach((f) => touched.current.delete(f));
                      runLookup(form.ticker.trim().toUpperCase());
                    }}
                    disabled={status === 'loading'}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink disabled:opacity-50"
                  >
                    <RefreshCw className={cn('h-3.5 w-3.5', status === 'loading' && 'animate-spin')} />
                    Refresh
                  </button>
                ) : undefined
              }
            />
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              <Input
                label="Sector"
                placeholder="Technology"
                value={form.sector}
                onChange={(e) => setManual('sector', e.target.value)}
              />
              <Input
                label="Industry"
                placeholder="Consumer Electronics"
                value={form.industry}
                onChange={(e) => setManual('industry', e.target.value)}
              />
              <Input
                label="Country"
                placeholder="United States"
                value={form.country}
                onChange={(e) => setManual('country', e.target.value)}
              />
              <Input
                label="Theme"
                placeholder="AI, Cloud…"
                value={form.theme}
                onChange={(e) => setManual('theme', e.target.value)}
              />
            </div>
          </Card>
        </div>

        {/* Live preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6">
            <PositionPreview
              side={form.side}
              tradeCurrency={tradeCurrency}
              bookCurrency={bookCurrency}
              quantity={qty}
              buy={buyLegs}
              sell={sellLegs}
              openLot={openLot}
              fxCaption={fxCaption}
              missingLotTicker={
                isSell && !openLot && !lotLoading && form.clientId && form.ticker.trim()
                  ? form.ticker.toUpperCase()
                  : null
              }
            />

            <div className="flex flex-col gap-3">
              <Button
                type="submit"
                variant={isSell ? 'danger' : 'primary'}
                loading={loading}
                leftIcon={<Check className="h-4 w-4" />}
                className="w-full"
              >
                {isSell ? 'Record Sell' : 'Add Position'}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()} className="w-full">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}

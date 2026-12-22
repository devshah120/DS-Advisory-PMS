'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, FileUp, RefreshCw, Scale, Settings2 } from 'lucide-react';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useMarket } from '@/components/layout/MarketContext';
import { Badge, Button, Card, CardHeader, EmptyState, Select, Skeleton, Tabs, useToast } from '@/components/ui';
import { ConnectModal } from './ConnectModal';
import {
  zerodhaApi,
  zerodhaError,
  type ZerodhaClientRow,
  type ZerodhaDetail,
  type ZerodhaReport,
  type ZerodhaTrade,
  type ZerodhaTradeStatus,
} from '@/lib/zerodha.api';
import { cn, formatCurrency, formatDate, formatDatetime, formatSignedCurrency } from '@/lib/utils';

const STATUS: Record<ZerodhaTradeStatus, { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info' }> = {
  READY: { label: 'Ready to book', tone: 'info' },
  POSSIBLE_DUPLICATE: { label: 'Possible duplicate', tone: 'warning' },
  DIFFERS: { label: 'Quantity differs', tone: 'danger' },
  NEEDS_SYMBOL: { label: 'Needs a symbol', tone: 'warning' },
  BLOCKED: { label: 'Cannot be booked', tone: 'danger' },
  MARKET_OPEN: { label: "Today's trade", tone: 'neutral' },
  INTRADAY: { label: 'Intraday', tone: 'neutral' },
  ON_LEDGER: { label: 'On the ledger', tone: 'success' },
  IGNORED: { label: 'Ignored', tone: 'neutral' },
};

/** Booked, or settled by a decision. Everything else still wants a look. */
const SETTLED: ZerodhaTradeStatus[] = ['ON_LEDGER', 'IGNORED', 'INTRADAY'];
const BOOKABLE: ZerodhaTradeStatus[] = ['READY', 'POSSIBLE_DUPLICATE', 'INTRADAY'];
const IGNORABLE: ZerodhaTradeStatus[] = ['READY', 'POSSIBLE_DUPLICATE', 'DIFFERS', 'NEEDS_SYMBOL', 'BLOCKED', 'INTRADAY'];

const qty = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 4 });
const bare = (s: string) => s.replace(/\.(NS|BO)$/, '');
const TH = 'whitespace-nowrap px-4 py-3';
const HEAD = 'border-b border-border bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary';

type Busy = 'sync' | 'recheck' | 'book' | 'ignore' | 'upload' | 'auto' | 'symbol' | null;

export function ZerodhaPage() {
  const { market, setMarket, ready } = useMarket();
  const { toast } = useToast();
  const [rows, setRows] = useState<ZerodhaClientRow[] | null>(null);
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState<ZerodhaDetail | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [connecting, setConnecting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  /** The client on screen, for answers that arrive after another was picked. */
  const current = useRef('');
  current.current = selected;

  usePageHeading({ title: 'Broker API Sync', subtitle: 'Holdings and trades read from clients’ Zerodha accounts' });

  const loadRows = useCallback(async () => {
    try {
      setRows(await zerodhaApi.overview());
    } catch (err) {
      setRows((r) => r ?? []);
      toast({ tone: 'error', title: 'Could not load the accounts', description: zerodhaError(err) });
    }
  }, [toast]);

  const show = useCallback((d: ZerodhaDetail) => {
    if (d.clientId === current.current) setDetail(d);
  }, []);

  useEffect(() => {
    if (ready && market === 'INDIA') void loadRows();
  }, [ready, market, loadRows]);

  useEffect(() => {
    setDetail(null);
    if (!selected) return;
    zerodhaApi
      .detail(selected)
      .then(show)
      .catch((err) => toast({ tone: 'error', title: 'Could not load the account', description: zerodhaError(err) }));
  }, [selected, show, toast]);

  // The login happens in another tab or on the client's phone. Coming back to this one shows its result.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible' || market !== 'INDIA') return;
      void loadRows();
      if (current.current) zerodhaApi.detail(current.current).then(show).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [market, loadRows, show]);

  async function act(kind: Exclude<Busy, null>, failure: string, work: () => Promise<ZerodhaDetail>) {
    setBusy(kind);
    try {
      show(await work());
    } catch (err) {
      toast({ tone: 'error', title: failure, description: zerodhaError(err) });
      // A refused sync can have ended the login, which the page should show.
      if (current.current) zerodhaApi.detail(current.current).then(show).catch(() => undefined);
    } finally {
      setBusy(null);
      void loadRows();
    }
  }

  const book = (keys: string[]) =>
    act('book', 'Could not book the trades', async () => {
      const r = await zerodhaApi.book(selected, keys);
      toast({
        tone: r.failed.length ? 'error' : 'success',
        title: `${r.booked} trade${r.booked === 1 ? '' : 's'} booked${r.failed.length ? `, ${r.failed.length} failed` : ''}`,
        description: r.failed.map((f) => `${f.symbol}: ${f.error}`).join(' ') || undefined,
      });
      return r.detail;
    });

  const upload = (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = '';
    if (!file) return;
    void act('upload', 'Could not read the tradebook', async () => {
      const r = await zerodhaApi.tradebook(selected, file);
      const parts = [
        r.alreadyRead ? `${r.alreadyRead} were already here` : '',
        r.beforeOpening ? `${r.beforeOpening} up to 30 June are inside the opening position` : '',
        r.otherSegments ? `${r.otherSegments} are not equity` : '',
        r.unreadable.length ? `lines ${r.unreadable.slice(0, 8).join(', ')} could not be read` : '',
      ].filter(Boolean);
      toast({
        tone: r.unreadable.length ? 'error' : 'success',
        title: `${r.added} new fill${r.added === 1 ? '' : 's'} read from the tradebook`,
        description: parts.length ? `Of the rest, ${parts.join('; ')}.` : undefined,
      });
      return r.detail;
    });
  };

  if (ready && market !== 'INDIA') {
    return (
      <Card>
        <EmptyState
          title="Zerodha accounts are in the India book"
          action={<Button onClick={() => setMarket('INDIA')}>Switch to India</Button>}
        />
      </Card>
    );
  }

  const listed = rows?.filter((r) => r.usesZerodha) ?? [];
  const others = rows?.filter((r) => !r.usesZerodha && r.clientId !== selected) ?? [];
  const added = rows?.find((r) => !r.usesZerodha && r.clientId === selected);

  return (
    <div className="space-y-5">
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-3">
          <CardHeader title="Accounts" subtitle="Zerodha ends every login at 6 AM, so each client logs in once on the days you want read." />
          {others.length > 0 && (
            <Select aria-label="Add a client" value="" onChange={(e) => setSelected(e.target.value)} className="w-56">
              <option value="">Add a client…</option>
              {others.map((c) => (
                <option key={c.clientId} value={c.clientId}>
                  {c.clientName}
                </option>
              ))}
            </Select>
          )}
        </div>
        {rows === null ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : listed.length === 0 && !added ? (
          <EmptyState title="No Zerodha accounts yet" description="Clients whose broker is Zerodha appear here. Add any other client above." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={HEAD}>
                  <th className={cn(TH, 'text-left')}>Client</th>
                  <th className={cn(TH, 'text-left')}>Zerodha ID</th>
                  <th className={cn(TH, 'text-left')}>Login</th>
                  <th className={cn(TH, 'text-left')}>Last Sync</th>
                  <th className={cn(TH, 'text-left')}>Holdings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...(added ? [added] : []), ...listed].map((r) => (
                  <tr
                    key={r.clientId}
                    onClick={() => setSelected(r.clientId)}
                    className={cn(
                      'cursor-pointer text-[13px] transition-colors',
                      r.clientId === selected ? 'bg-brand-soft/60' : 'hover:bg-surface-2/60',
                    )}
                  >
                    <td className="px-4 py-3">
                      <button type="button" className="text-left font-semibold text-ink" aria-pressed={r.clientId === selected}>
                        {r.clientName}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{r.connection.zerodhaUserId ?? '—'}</td>
                    <td className="px-4 py-3">
                      <LoginBadge row={r} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">
                      {r.connection.lastSyncAt ? formatDatetime(r.connection.lastSyncAt) : 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      {!r.check ? (
                        <span className="text-ink-tertiary">Not compared</span>
                      ) : r.check.mismatched === 0 ? (
                        <Badge tone="success" dot>
                          All {r.check.matched} match
                        </Badge>
                      ) : (
                        <Badge tone={r.check.unexplained ? 'danger' : 'warning'} dot>
                          {r.check.mismatched} differ{r.check.mismatched === 1 ? 's' : ''}
                          {r.check.unexplained < r.check.mismatched
                            ? `, ${r.check.mismatched - r.check.unexplained} from unbooked trades`
                            : ''}
                        </Badge>
                      )}
                      {r.check && (
                        <div className="mt-1 text-[11px] text-ink-tertiary">As of {formatDate(r.check.asOf)} close</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected && !detail && <Skeleton className="h-40 w-full" />}
      {detail && (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardHeader
                title={detail.clientName}
                subtitle={
                  !detail.connection.configured
                    ? 'Not connected. A tradebook upload works without a connection.'
                    : detail.connection.loggedIn
                      ? 'Logged in until 6 AM. Today’s trades are read again at 4:10 PM and 8:30 PM.'
                      : 'Login needed. The link below always works, so the client can save it.'
                }
              />
              <div className="flex flex-wrap gap-2">
                {detail.connection.loggedIn ? (
                  <Button
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    loading={busy === 'sync'}
                    disabled={busy !== null}
                    onClick={() => act('sync', 'Could not sync', () => zerodhaApi.sync(selected))}
                  >
                    Sync now
                  </Button>
                ) : (
                  detail.loginUrl && (
                    <>
                      <Button
                        leftIcon={<Copy className="h-4 w-4" />}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(detail.loginUrl!);
                            toast({ tone: 'success', title: 'Login link copied', description: 'Send it to the client. They log in with their own password and code.' });
                          } catch {
                            toast({ tone: 'error', title: 'Could not copy the link' });
                          }
                        }}
                      >
                        Copy login link
                      </Button>
                      <Button
                        variant="outline"
                        leftIcon={<ExternalLink className="h-4 w-4" />}
                        onClick={() => window.open(detail.loginUrl!, '_blank', 'noopener,noreferrer')}
                      >
                        Log in here
                      </Button>
                    </>
                  )
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept=".csv,.xlsx"
                  className="hidden"
                  aria-label="Zerodha tradebook"
                  onChange={(e) => upload(e.target.files?.[0])}
                />
                <Button
                  variant="outline"
                  leftIcon={<FileUp className="h-4 w-4" />}
                  loading={busy === 'upload'}
                  disabled={busy !== null}
                  title="Console, Reports, Tradebook, Equity. For trades on days nobody logged in."
                  onClick={() => fileInput.current?.click()}
                >
                  Upload tradebook
                </Button>
                <Button
                  variant={detail.connection.configured ? 'outline' : 'primary'}
                  leftIcon={<Settings2 className="h-4 w-4" />}
                  disabled={busy !== null}
                  onClick={() => setConnecting(true)}
                >
                  {detail.connection.configured ? 'Connection' : 'Connect'}
                </Button>
              </div>
            </div>
            {detail.connection.lastError && (
              <p className="mt-3 flex items-start gap-1.5 text-[13px] text-danger">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {detail.connection.lastError}
              </p>
            )}
            {detail.connection.configured && (
              <label className="mt-4 flex items-start gap-2 text-[13px] text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-[#1B365D]"
                  checked={detail.connection.autoBook}
                  disabled={busy !== null}
                  onChange={(e) => {
                    const on = e.target.checked;
                    void act('auto', 'Could not change the setting', () => zerodhaApi.setAutoBook(selected, on));
                  }}
                />
                <span>
                  Book new trades automatically after the close
                  <span className="block text-xs text-ink-secondary">
                    Only trades that are ready. Possible duplicates, differences and uploaded tradebooks still wait for you.
                  </span>
                </span>
              </label>
            )}
          </Card>

          <Trades
            key={`trades:${detail.clientId}`}
            trades={detail.trades}
            busy={busy}
            onBook={book}
            onIgnore={(keys, ignored) =>
              act('ignore', 'Could not change the trades', () => zerodhaApi.ignore(selected, keys, ignored))
            }
            onSymbol={(key, symbol) =>
              act('symbol', 'Could not set the symbol', () => zerodhaApi.setSymbol(selected, key, symbol))
            }
          />

          {detail.report && (
            <Holdings
              clientId={detail.clientId}
              report={detail.report}
              cash={detail.snapshot?.cash ?? null}
              busy={busy}
              onRecheck={() => act('recheck', 'Could not compare again', () => zerodhaApi.recheck(selected))}
            />
          )}
          <ConnectModal
            detail={detail}
            isOpen={connecting}
            onClose={() => setConnecting(false)}
            onSaved={(d) => {
              show(d);
              void loadRows();
            }}
          />
        </>
      )}
    </div>
  );
}

function LoginBadge({ row }: { row: ZerodhaClientRow }) {
  const c = row.connection;
  if (!c.configured) return <Badge>Not connected</Badge>;
  if (c.lastError) return <Badge tone="danger" dot title={c.lastError}>Problem</Badge>;
  const badge = c.loggedIn ? <Badge tone="success" dot>Logged in</Badge> : <Badge tone="warning" dot>Login needed</Badge>;
  return (
    <>
      {badge}
      <div className="mt-1 text-[11px] text-ink-tertiary">
        {c.lastLoginAt ? `Last login ${formatDatetime(c.lastLoginAt)}` : 'Never logged in'}
      </div>
    </>
  );
}

function Trades({
  trades,
  busy,
  onBook,
  onIgnore,
  onSymbol,
}: {
  trades: ZerodhaTrade[];
  busy: Busy;
  onBook: (keys: string[]) => void;
  onIgnore: (keys: string[], ignored: boolean) => void;
  onSymbol: (key: string, symbol: string) => void;
}) {
  const [tab, setTab] = useState('open');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [symbols, setSymbols] = useState<Record<string, string>>({});

  const open = useMemo(() => trades.filter((t) => !SETTLED.includes(t.status)), [trades]);
  const visible = tab === 'open' ? open : trades;
  const chosen = visible.filter((t) => picked.has(t.key));
  const toBook = chosen.filter((t) => BOOKABLE.includes(t.status));
  const toIgnore = chosen.filter((t) => IGNORABLE.includes(t.status));
  const toRestore = chosen.filter((t) => t.status === 'IGNORED');
  const ready = open.filter((t) => t.status === 'READY');

  const toggle = (key: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const keys = (list: ZerodhaTrade[]) => list.map((t) => t.key);

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'open', label: 'Trades to review', count: open.length },
            { value: 'all', label: 'All trades', count: trades.length },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {toRestore.length > 0 && (
            <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => onIgnore(keys(toRestore), false)}>
              Restore {toRestore.length}
            </Button>
          )}
          {toIgnore.length > 0 && (
            <Button size="sm" variant="outline" loading={busy === 'ignore'} disabled={busy !== null} onClick={() => onIgnore(keys(toIgnore), true)}>
              Ignore {toIgnore.length}
            </Button>
          )}
          {toBook.length > 0 ? (
            <Button size="sm" loading={busy === 'book'} disabled={busy !== null} onClick={() => onBook(keys(toBook))}>
              Book {toBook.length} selected
            </Button>
          ) : (
            ready.length > 0 && (
              <Button size="sm" loading={busy === 'book'} disabled={busy !== null} onClick={() => onBook(keys(ready))}>
                Book all {ready.length} ready
              </Button>
            )
          )}
        </div>
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon={trades.length ? <CheckCircle2 className="h-5 w-5" /> : undefined}
          title={trades.length ? 'Every trade is on the ledger' : 'No trades read yet'}
          description={
            trades.length ? undefined : 'Log in to read today’s trades, or upload a tradebook for earlier ones. Zerodha keeps no history for the login.'
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={HEAD}>
                <th className="w-10 px-4 py-3" />
                <th className={cn(TH, 'text-left')}>Date</th>
                <th className={cn(TH, 'text-left')}>Trade</th>
                <th className={cn(TH, 'text-right')}>Quantity</th>
                <th className={cn(TH, 'text-right')}>Price</th>
                <th className={cn(TH, 'text-right')}>Amount</th>
                <th className={cn(TH, 'text-left')}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((t) => (
                <tr key={t.key} className="text-[13px]">
                  <td className="px-4 py-3">
                    {t.status !== 'ON_LEDGER' && t.status !== 'MARKET_OPEN' && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${t.side} ${t.symbol} ${t.day}`}
                        className="h-4 w-4 accent-[#1B365D]"
                        checked={picked.has(t.key)}
                        onChange={() => toggle(t.key)}
                      />
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">{formatDate(t.day)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={cn('mr-2 font-semibold', t.side === 'BUY' ? 'text-success' : 'text-danger')}>
                      {t.side === 'BUY' ? 'Buy' : 'Sell'}
                    </span>
                    <span className="font-semibold text-ink">{bare(t.ticker ?? t.symbol)}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{qty(t.quantity)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(t.price, 'INR')}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(t.amount, 'INR')}</td>
                  <td className="min-w-[220px] px-4 py-3">
                    <Badge tone={STATUS[t.status].tone} dot>
                      {STATUS[t.status].label}
                    </Badge>
                    {t.note && <p className="mt-1 max-w-sm text-xs text-ink-secondary">{t.note}</p>}
                    {t.lastError && <p className="mt-1 max-w-sm text-xs text-danger">{t.lastError}</p>}
                    {t.status === 'NEEDS_SYMBOL' && (
                      <form
                        className="mt-1.5 flex gap-1.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (symbols[t.key]?.trim()) onSymbol(t.key, symbols[t.key].trim());
                        }}
                      >
                        <input
                          aria-label={`Symbol for ${t.symbol}`}
                          placeholder="RELIANCE.NS"
                          value={symbols[t.key] ?? ''}
                          onChange={(e) => setSymbols((s) => ({ ...s, [t.key]: e.target.value }))}
                          className="h-8 w-32 rounded-[8px] border border-border bg-white px-2 text-[13px] focus:border-brand focus:outline-none"
                        />
                        <Button size="sm" variant="outline" type="submit" disabled={busy !== null || !symbols[t.key]?.trim()}>
                          Set
                        </Button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Holdings({
  clientId,
  report,
  cash,
  busy,
  onRecheck,
}: {
  clientId: string;
  report: ZerodhaReport;
  cash: number | null;
  busy: Busy;
  onRecheck: () => void;
}) {
  const gaps = report.rows.filter((r) => r.status !== 'MATCHED');
  const figures: Array<[string, string]> = [
    ['Value in Orbit360', formatCurrency(report.ggcValue, 'INR')],
    ['Value at Zerodha’s quantities', formatCurrency(report.zerodhaValue, 'INR')],
    ['Difference', formatSignedCurrency(report.zerodhaValue - report.ggcValue, 'INR')],
    ...(cash !== null ? ([['Cash at Zerodha', formatCurrency(cash, 'INR')]] as Array<[string, string]>) : []),
  ];
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <CardHeader
          title="Holdings check"
          subtitle={`Both books at the close of ${formatDate(report.asOf)}, valued at Orbit360’s closing prices.`}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            loading={busy === 'recheck'}
            disabled={busy !== null}
            title="Compare again after correcting the ledger. Needs no login."
            onClick={onRecheck}
          >
            Compare again
          </Button>
          <Link
            href={`/reconciliation?source=zerodha&client=${encodeURIComponent(clientId)}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-white px-3 text-[13px] font-medium text-ink hover:border-border-strong hover:bg-surface-2"
          >
            <Scale className="h-3.5 w-3.5" /> Fix or export
          </Link>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 border-b border-border px-4 py-3 lg:grid-cols-4">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ink-secondary">{label}</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {gaps.length === 0 ? (
        <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={`All ${report.matched} holdings match`} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={HEAD}>
                <th className={cn(TH, 'text-left')}>Security</th>
                <th className={cn(TH, 'text-right')}>Orbit360</th>
                <th className={cn(TH, 'text-right')}>Zerodha</th>
                <th className={cn(TH, 'text-right')}>Difference</th>
                <th className={cn(TH, 'text-right')}>Value</th>
                <th className={cn(TH, 'text-left')}>Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {gaps.map((r) => (
                <tr key={`${r.symbol}:${r.isin}`} className="text-[13px]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">{/^INF/.test(r.symbol) ? r.company : bare(r.symbol)}</div>
                    {!/^INF/.test(r.symbol) && <div className="max-w-[280px] truncate text-xs text-ink-secondary">{r.company}</div>}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{qty(r.ggc)}</td>
                  <td className="px-4 py-3 text-right tabular-nums" title={r.pledged ? `${qty(r.pledged)} pledged` : undefined}>
                    {qty(r.zerodha)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {r.diff > 0 ? '+' : ''}
                    {qty(r.diff)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {r.value === null ? <span className="text-ink-tertiary">No price</span> : formatSignedCurrency(r.value, 'INR')}
                  </td>
                  <td className="px-4 py-3">
                    {r.explainedByTrades ? (
                      <Badge tone="warning">Trades above not booked</Badge>
                    ) : (
                      <Badge tone="danger">
                        {r.status === 'ONLY_GGC' ? 'Not at Zerodha' : r.status === 'ONLY_ZERODHA' ? 'Not in Orbit360' : 'Unexplained'}
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-border px-4 py-3 text-xs text-ink-tertiary">
        {report.unexplained > 0 &&
          'An unexplained gap is usually a trade from a day nobody logged in, which a tradebook upload brings in, or a bonus or split not booked yet. '}
        {report.fundsElsewhere > 0 &&
          `${report.fundsElsewhere} mutual fund${report.fundsElsewhere === 1 ? ' is' : 's are'} in Orbit360 but not held through Zerodha, and left out. `}
        Compared {formatDatetime(report.checkedAt)}.
      </p>
    </Card>
  );
}

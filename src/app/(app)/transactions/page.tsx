'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, ArrowDownLeft, ArrowUpRight, Coins, Plus, Wallet, Layers, List, Trash2, Pencil, AlertTriangle, Upload, FileText, FileUp } from 'lucide-react';
import { clientsApi } from '@/lib/clients.api';
import { transactionsApi } from '@/lib/transactions.api';
import { formatCurrency, formatCompactCurrency, cn } from '@/lib/utils';
import { Transaction, Client, TransactionType } from '@/types';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import { useSession } from '@/components/layout/SessionContext';
import { useMarket } from '@/components/layout/MarketContext';
import { CashFlowModal } from '@/components/transactions/CashFlowModal';
import { DividendModal } from '@/components/transactions/DividendModal';
import { BulkImportModal } from '@/components/transactions/BulkImportModal';
import { ContractNoteImportModal } from '@/components/holdings/ContractNoteImportModal';
import { GroupedByDate } from '@/components/transactions/GroupedByDate';
import {
  Card,
  Tabs,
  Badge,
  Button,
  Modal,
  DataTable,
  exportToCsv,
  useToast,
  type Column,
} from '@/components/ui';

interface TxRow extends Transaction {
  client?: Client;
}

const txMeta: Record<string, { tone: any; label: string }> = {
  buy: { tone: 'success', label: 'Buy' },
  sell: { tone: 'danger', label: 'Sell' },
  dividend: { tone: 'brand', label: 'Dividend' },
  split: { tone: 'info', label: 'Split' },
  bonus: { tone: 'info', label: 'Bonus' },
  transfer: { tone: 'neutral', label: 'Transfer' },
  cash_deposit: { tone: 'info', label: 'Deposit' },
  cash_withdrawal: { tone: 'warning', label: 'Withdrawal' },
  fees: { tone: 'warning', label: 'Fees' },
  // Non-cash corporate-action lots, written by the demerger engine.
  demerger_allotment: { tone: 'info', label: 'Demerger allotment' },
  demerger_cost_adjustment: { tone: 'neutral', label: 'Demerger cost split' },
};

type View = 'all' | 'trades' | 'income' | 'flows';

/**
 * Rows a demerger wrote: its lot transfers, and the sale of a fractional
 * entitlement (the only SELL the engine writes). The API refuses to edit or
 * delete them, because changing one half-undoes the scheme; they change only
 * through the demerger itself, in the Event Center.
 */
const isDemergerRow = (r: { type: string; corporateActionId?: string | null }) =>
  r.type === 'demerger_allotment' ||
  r.type === 'demerger_cost_adjustment' ||
  (r.type === 'sell' && !!r.corporateActionId);

const DEMERGER_LOCK = 'Written by a demerger. Amend or roll back the demerger in the Event Center.';

export default function TransactionsPage() {
  // The ledger across the whole book is an Advisor's export, not an RM's.
  const canExportBook = useSession().can('exports.full');
  const router = useRouter();
  const { toast } = useToast();
  const { market, meta, ready: marketReady } = useMarket();
  const currency = meta.currency;
  const [txns, setTxns] = useState<TxRow[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('all');
  const [grouped, setGrouped] = useState(false);
  const [flowModalOpen, setFlowModalOpen] = useState(false);
  const [dividendModalOpen, setDividendModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [contractNoteOpen, setContractNoteOpen] = useState(false);

  // Deleting is staged rather than immediate: a transaction is ledger data, and
  // removing one silently rewrites the client's XIRR. `pending` holds the rows
  // the confirm dialog is asking about, along with the table's own callback to
  // untick them once they are gone.
  const [pending, setPending] = useState<{ rows: TxRow[]; clear: () => void } | null>(null);
  const [deleting, setDeleting] = useState(false);


  async function loadLedger() {
    setLoading(true);
    try {
      // Both go through the api modules rather than raw axios: /clients returns a
      // paginated envelope, not a bare array, and clientsApi.list() is the one place
      // that unwraps it. Reading `res.data` here directly hands back {data, total,
      // page} — which type-asserts to Client[] happily and then explodes on .filter.
      const [txList, clientList] = await Promise.all([
        transactionsApi.list(),
        clientsApi.list({ limit: 500, market }),
      ]);

      setClients(clientList);
      // The ledger endpoint has no market filter of its own, so the book is
      // applied here by keeping only rows whose client is in the selected
      // book. Done with a Set rather than a .find per row because the ledger
      // is the largest collection on this screen. A transaction whose client
      // is missing is dropped rather than shown unattributed — it belongs to
      // the other book by definition.
      const inBook = new Set(clientList.map((c) => c.id));
      setTxns(
        txList
          .filter((tx) => inBook.has(tx.clientId))
          .map((tx) => ({
            ...tx,
            client: clientList.find((cl) => cl.id === tx.clientId),
          }))
      );
    } catch {
      toast({ tone: 'error', title: 'Failed to load transactions' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!marketReady) return;
    loadLedger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, marketReady]);

  const tradeTypes: TransactionType[] = ['buy', 'sell', 'split', 'bonus', 'transfer'];
  const incomeTypes: TransactionType[] = ['dividend', 'fees'];

  /**
   * The rows that actually drive each client's XIRR — which depends on that
   * client's accounting method, not on the transaction type alone. This mirrors
   * `buildFlows` on the backend; if the two ever disagree, this tab is lying about
   * what the return is computed from.
   *
   *   transactional client -> its BUYs and SELLs are the flows
   *   cash-flow client     -> its DEPOSITs and WITHDRAWALs are the flows
   *
   * A deposit on a transactional client is deliberately NOT here: the engine never
   * reads it, so showing it would imply it counts toward that client's return.
   */
  const isFlowRow = (t: TxRow) => {
    const method = t.client?.accountingMethod;
    if (method === 'transactional') return t.type === 'buy' || t.type === 'sell';
    if (method === 'cash_flow')
      return t.type === 'cash_deposit' || t.type === 'cash_withdrawal';
    return false; // unknown client — do not guess which side it falls on
  };

  /** Money into the portfolio: a deposit, or a buy that deployed capital. */
  const isInflowRow = (t: TxRow) => t.type === 'cash_deposit' || t.type === 'buy';

  const cashFlowRows = useMemo(
    () => txns.filter(isFlowRow),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [txns]
  );

  const incomeRows = useMemo(
    () => txns.filter((t) => incomeTypes.includes(t.type)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [txns]
  );

  const tradeRows = useMemo(
    () => txns.filter((t) => tradeTypes.includes(t.type)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [txns]
  );

  const filtered = useMemo(() => {
    if (view === 'trades') return tradeRows;
    if (view === 'income') return incomeRows;
    if (view === 'flows') return cashFlowRows;
    return txns;
  }, [txns, view, tradeRows, incomeRows, cashFlowRows]);

  const buys = txns.filter((t) => t.type === 'buy').reduce((s, t) => s + t.amount, 0);
  const sells = txns.filter((t) => t.type === 'sell').reduce((s, t) => s + t.amount, 0);
  const dividends = txns
    .filter((t) => t.type === 'dividend')
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  // Flow-tab summary: capital in vs out, across whichever rows drive each client.
  const inflows = cashFlowRows
    .filter(isInflowRow)
    .reduce((s, t) => s + Math.abs(t.amount), 0);
  const outflows = cashFlowRows
    .filter((t) => !isInflowRow(t))
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  /**
   * Commit the staged deletion.
   *
   * The list is patched from the ids the server confirms rather than the ids
   * sent: a row already deleted in another session is dropped by the backend's
   * ownership filter, so trusting the request would leave the table claiming a
   * delete that never happened. On a partial result the whole selection is
   * still removed locally — every id in it is provably gone or not ours — and
   * the difference is surfaced instead of hidden.
   */
  const confirmDelete = async () => {
    if (!pending) return;
    const { rows, clear } = pending;
    const ids = rows.map((r) => r.id);

    setDeleting(true);
    try {
      const { deleted } = await transactionsApi.removeMany(ids);

      const gone = new Set(ids);
      setTxns((prev) => prev.filter((t) => !gone.has(t.id)));
      clear();
      setPending(null);

      toast({
        tone: 'success',
        title: `${deleted} transaction${deleted === 1 ? '' : 's'} deleted`,
        description:
          deleted < ids.length
            ? `${ids.length - deleted} were already removed elsewhere.`
            : 'Affected clients’ returns have been recalculated.',
      });
    } catch (err: any) {
      // Nothing is removed from the list on failure — the selection stays
      // ticked so the operator can retry the same rows. The API's reason is
      // shown when it gives one: a refusal (a booked demerger's window) is not
      // something a retry fixes.
      const reason = err?.response?.data?.message;
      toast({
        tone: 'error',
        title: 'Delete failed',
        description:
          typeof reason === 'string' ? `No transactions were removed. ${reason}` : 'No transactions were removed. Please try again.',
      });
    } finally {
      setDeleting(false);
    }
  };

  /** Rows in the staged selection that feed a client's XIRR, per their method. */
  const pendingFlowCount = pending ? pending.rows.filter(isFlowRow).length : 0;

  /** Distinct clients the staged deletion touches — each one's return moves. */
  const pendingClients = pending
    ? [...new Set(pending.rows.map((r) => r.client?.name ?? 'Unknown client'))]
    : [];

  /**
   * The per-row edit affordance, shared by both column sets.
   *
   * `meta: true` keeps it out of the column-visibility menu (it has no header
   * to list) and out of the CSV export, where a button is not a value. Editing
   * is per-row rather than a bulk action because a correction is specific to
   * one entry — there is no meaningful "same change to twelve rows" here.
   */
  const editColumn: Column<TxRow> = {
    key: 'actions',
    header: '',
    meta: true,
    align: 'right',
    accessor: () => '',
    render: (r) =>
      isDemergerRow(r) ? (
        <Badge tone="neutral" title={DEMERGER_LOCK}>
          Demerger
        </Badge>
      ) : (
      <Button
        variant="ghost"
        size="sm"
        aria-label="Edit transaction"
        leftIcon={<Pencil className="h-3.5 w-3.5" />}
        onClick={(e) => {
          // The row itself may become clickable later; an action button inside
          // a row should never also trigger the row.
          e.stopPropagation();
          router.push(`/transactions/edit?id=${r.id}`);
        }}
      >
        Edit
      </Button>
      ),
  };

  const columns: Column<TxRow>[] = [
    {
      key: 'type',
      header: 'Type',
      accessor: (r) => r.type,
      render: (r) => {
        const meta = txMeta[r.type] ?? { tone: 'neutral', label: r.type };
        return (
          <Badge tone={meta.tone} dot>
            {meta.label}
          </Badge>
        );
      },
    },
    {
      key: 'ticker',
      header: 'Instrument',
      accessor: (r) => r.ticker ?? '',
      render: (r) => <span className="font-semibold text-ink">{r.ticker ?? '—'}</span>,
    },
    {
      key: 'client',
      header: 'Client',
      accessor: (r) => r.client?.name ?? '',
      render: (r) => r.client?.name ?? '—',
    },
    {
      key: 'quantity',
      header: 'Quantity',
      accessor: (r) => r.quantity ?? 0,
      align: 'right',
      render: (r) => (r.quantity ? r.quantity.toLocaleString() : '—'),
    },
    {
      key: 'price',
      header: 'Price',
      accessor: (r) => r.price ?? 0,
      align: 'right',
      render: (r) => (r.price ? formatCurrency(r.price, currency) : '—'),
    },
    {
      key: 'amount',
      header: 'Amount',
      accessor: (r) => r.amount,
      align: 'right',
      render: (r) => <span className="font-semibold tabular-nums">{formatCurrency(r.amount, currency)}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      accessor: (r) => new Date(r.date).getTime(),
      align: 'right',
      render: (r) =>
        new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    },
    editColumn,
  ];

  /**
   * The flows tab answers "what money moved, which way" — so it leads with the
   * direction and shows the method that made the row a flow at all. Price and
   * quantity are dropped: they are meaningless for a deposit.
   */
  const flowColumns: Column<TxRow>[] = [
    {
      key: 'direction',
      header: 'Direction',
      accessor: (r) => (isInflowRow(r) ? 'Inflow' : 'Outflow'),
      render: (r) => {
        const inflow = isInflowRow(r);
        return (
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[13px] font-semibold',
              inflow ? 'text-success' : 'text-danger'
            )}
          >
            {inflow ? (
              <ArrowDownLeft className="h-3.5 w-3.5" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
            {inflow ? 'Inflow' : 'Outflow'}
          </span>
        );
      },
    },
    {
      key: 'client',
      header: 'Client',
      accessor: (r) => r.client?.name ?? '',
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{r.client?.name ?? '—'}</p>
          <p className="text-xs text-ink-tertiary">
            {r.client?.accountingMethod === 'transactional'
              ? 'Transaction based'
              : 'Cash flow based'}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Source',
      accessor: (r) => r.type,
      render: (r) => {
        const meta = txMeta[r.type] ?? { tone: 'neutral', label: r.type };
        return <Badge tone={meta.tone}>{meta.label}</Badge>;
      },
    },
    {
      key: 'ticker',
      header: 'Instrument',
      accessor: (r) => r.ticker ?? '',
      render: (r) => <span className="font-medium text-ink">{r.ticker ?? '—'}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      accessor: (r) => r.amount,
      align: 'right',
      render: (r) => (
        <span
          className={cn(
            'font-semibold tabular-nums',
            isInflowRow(r) ? 'text-success' : 'text-danger'
          )}
        >
          {isInflowRow(r) ? '+' : '−'}
          {formatCurrency(Math.abs(r.amount), currency)}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      accessor: (r) => new Date(r.date).getTime(),
      align: 'right',
      render: (r) =>
        new Date(r.date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
    },
    editColumn,
  ];

  usePageHeading(
    {
      title: "Transactions",
      subtitle: "Trade and cash activity across every managed account",
      actions: (
        <>
                  {/* A contract note is an Indian broker statement, so it is only offered in that book. */}
                  {market === 'INDIA' && (
                    <Button
                      variant="outline"
                      leftIcon={<FileText className="h-4 w-4" />}
                      onClick={() => setContractNoteOpen(true)}
                    >
                      Upload Contract Note
                    </Button>
                  )}
                  <Button variant="outline" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => router.push('/imports')}>
                    Import File
                  </Button>
                  <Button
                    variant="outline"
                    leftIcon={<Upload className="h-4 w-4" />}
                    onClick={() => setImportOpen(true)}
                  >
                    Bulk Import
                  </Button>
                  <Button
                    variant="outline"
                    leftIcon={<Coins className="h-4 w-4" />}
                    onClick={() => setDividendModalOpen(true)}
                  >
                    Dividend
                  </Button>
                  <Button
                    variant="outline"
                    leftIcon={<Wallet className="h-4 w-4" />}
                    onClick={() => setFlowModalOpen(true)}
                  >
                    Set Cash
                  </Button>
                  <Button
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => router.push('/symbols/add')}
                  >
                    Add Position
                  </Button>
                </>
      ),
    }
  );

  return (
    <>
      <div className="space-y-6">
        {/* Summary — the flows tab answers a different question, so it gets its own row. */}
        {view === 'flows' ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <SummaryTile icon={<Wallet className="h-4 w-4" />} label="Flow Entries" value={String(cashFlowRows.length)} />
            <SummaryTile icon={<ArrowDownLeft className="h-4 w-4" />} label="Total Inflows" value={formatCompactCurrency(inflows, currency)} tone="success" />
            <SummaryTile icon={<ArrowUpRight className="h-4 w-4" />} label="Total Outflows" value={formatCompactCurrency(outflows, currency)} tone="danger" />
            <SummaryTile icon={<ArrowLeftRight className="h-4 w-4" />} label="Net Capital In" value={formatCompactCurrency(inflows - outflows, currency)} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <SummaryTile icon={<ArrowLeftRight className="h-4 w-4" />} label="Total Transactions" value={String(txns.length)} />
            <SummaryTile icon={<ArrowUpRight className="h-4 w-4" />} label="Buys" value={formatCompactCurrency(buys, currency)} tone="success" />
            <SummaryTile icon={<ArrowDownLeft className="h-4 w-4" />} label="Sells" value={formatCompactCurrency(sells, currency)} tone="danger" />
            <SummaryTile icon={<Coins className="h-4 w-4" />} label="Dividends" value={formatCompactCurrency(dividends, currency)} />
          </div>
        )}

        {/* Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[
              { value: 'all', label: 'All', count: txns.length },
              { value: 'trades', label: 'Trades', count: tradeRows.length },
              { value: 'income', label: 'Income', count: incomeRows.length },
              { value: 'flows', label: 'Cash Flows', count: cashFlowRows.length },
            ]}
            value={view}
            onChange={(v) => setView(v as View)}
          />

          {view !== 'flows' && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={grouped ? <List className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
              onClick={() => setGrouped((v) => !v)}
            >
              {grouped ? 'Show all rows' : 'Group by date'}
            </Button>
          )}
        </div>

        {grouped && view !== 'flows' && (
          <p className="-mt-2 text-[13px] leading-relaxed text-ink-secondary">
            One row per deployment date — the total cash moved across every instrument bought or
            sold that day. Expand a date to see the individual entries; each one still counts on
            its own toward the client's XIRR.
          </p>
        )}

        {view === 'flows' && (
          <p className="-mt-2 text-[13px] leading-relaxed text-ink-secondary">
            The entries that drive each client’s XIRR, according to their method.{' '}
            <span className="font-medium text-ink">Transaction-based</span> clients show
            their buys (money in) and sells (money out).{' '}
            <span className="font-medium text-ink">Cash-flow-based</span> clients show the
            inflows and outflows they actually gave you.
          </p>
        )}

        {view === 'income' && (
          <p className="-mt-2 text-[13px] leading-relaxed text-ink-secondary">
            Dividends received and fees paid. Dividends raise the client’s return under both
            methods — directly as a flow for transaction-based clients, and through the cash
            balance for cash-flow-based ones.
          </p>
        )}

        {grouped && view !== 'flows' ? (
          <GroupedByDate rows={filtered} columns={columns} rowKey={(r) => r.id} />
        ) : (
          <DataTable
            columns={view === 'flows' ? flowColumns : columns}
            data={filtered}
            loading={loading}
            rowKey={(r) => r.id}
            selectable
            searchPlaceholder="Search by instrument or client…"
            searchKeys={(r) => `${r.ticker ?? ''} ${r.client?.name ?? ''} ${r.type}`}
            bulkActions={(rows, clear) => (
              <>
                {/*
                  Only offered on a single row: there is no coherent bulk edit of
                  a ledger — the fields worth correcting (amount, date, ticker)
                  are per-entry by nature, and one form applied to a selection
                  would overwrite twelve real figures with one.
                */}
                {rows.length === 1 && !isDemergerRow(rows[0]) && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => router.push(`/transactions/edit?id=${rows[0].id}`)}
                  >
                    Edit
                  </Button>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  disabled={rows.some(isDemergerRow)}
                  title={rows.some(isDemergerRow) ? DEMERGER_LOCK : undefined}
                  onClick={() => setPending({ rows, clear })}
                >
                  Delete
                </Button>
              </>
            )}
            onExport={!canExportBook ? undefined : (rows) => {
              // Export what is on screen — the flows view has its own column set.
              exportToCsv(
                view === 'flows' ? 'cash-flows.csv' : 'transactions.csv',
                view === 'flows' ? flowColumns : columns,
                rows
              );
              toast({ tone: 'success', title: 'Exported', description: `${rows.length} rows downloaded` });
            }}
            emptyTitle={
              view === 'flows'
                ? 'No cash flows yet'
                : view === 'income'
                  ? 'No income recorded'
                  : 'No transactions yet'
            }
            emptyDescription={
              view === 'flows'
                ? 'Nothing here yet. Cash-flow clients need their inflows recorded; transaction-based clients need at least one buy. XIRR cannot be calculated without either.'
                : view === 'income'
                  ? 'Dividends received and fees paid will appear here.'
                  : 'Recorded trades and cash activity will appear here.'
            }
          />
        )}
      </div>

      {/*
        Confirmation is not ceremony here: a deleted buy or deposit leaves the
        client's XIRR, so the dialog names the clients affected and how many of
        the rows actually drive a return, rather than just counting them.
      */}
      <Modal
        isOpen={!!pending}
        onClose={() => !deleting && setPending(null)}
        title={
          pending
            ? `Delete ${pending.rows.length} transaction${pending.rows.length === 1 ? '' : 's'}?`
            : ''
        }
        description="This permanently removes the entries from the ledger. It cannot be undone."
        footer={
          <>
            <Button variant="outline" onClick={() => setPending(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmDelete}
              loading={deleting}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              Delete {pending?.rows.length ?? 0}
            </Button>
          </>
        }
      >
        {pending && (
          <div className="space-y-4">
            {pendingFlowCount > 0 && (
              <div className="flex gap-3 rounded-[12px] border border-warning/30 bg-warning/10 p-3.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <p className="text-[13px] leading-relaxed text-ink-secondary">
                  <span className="font-medium text-ink">
                    {pendingFlowCount} of these drive a client&apos;s return.
                  </span>{' '}
                  Removing them changes the XIRR reported on the Performance screen for{' '}
                  {pendingClients.length === 1
                    ? pendingClients[0]
                    : `${pendingClients.length} clients`}
                  .
                </p>
              </div>
            )}

            <div className="max-h-56 overflow-auto rounded-[12px] border border-border">
              <table className="w-full">
                <tbody className="divide-y divide-border">
                  {pending.rows.map((r) => {
                    const meta = txMeta[r.type] ?? { tone: 'neutral', label: r.type };
                    return (
                      <tr key={r.id} className="text-[13px]">
                        <td className="px-3 py-2.5">
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 font-medium text-ink">{r.ticker ?? '—'}</td>
                        <td className="max-w-[160px] truncate px-3 py-2.5 text-ink-secondary">
                          {r.client?.name ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-ink">
                          {formatCurrency(r.amount, currency)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-ink-tertiary">
                          {new Date(r.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <CashFlowModal
        isOpen={flowModalOpen}
        onClose={() => setFlowModalOpen(false)}
        clients={clients}
        onSaved={(updated) => {
          // Cash is a client property, not a transaction — patch the client in
          // state so the flow-tab's per-client method label and any cash figure
          // reflect the new balance without a full reload.
          setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
          setTxns((prev) =>
            prev.map((t) => (t.clientId === updated.id ? { ...t, client: updated } : t))
          );
        }}
      />

      <DividendModal
        isOpen={dividendModalOpen}
        onClose={() => setDividendModalOpen(false)}
        clients={clients}
        onRecorded={(tx) => {
          setTxns((prev) => [
            { ...tx, client: clients.find((c) => c.id === tx.clientId) },
            ...prev,
          ]);
          setView('income');
        }}
      />

      <BulkImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={loadLedger}
      />

      <ContractNoteImportModal
        isOpen={contractNoteOpen}
        onClose={() => setContractNoteOpen(false)}
        clients={clients}
        onImported={loadLedger}
      />
    </>
  );
}

function SummaryTile({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: 'success' | 'danger';
}) {
  return (
    <Card padding="md" hover>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-surface-3 text-ink-secondary">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-secondary">{label}</p>
          <p
            className={cn(
              'value-display text-lg font-semibold',
              tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-ink'
            )}
          >
            {value}
          </p>
        </div>
      </div>
    </Card>
  );
}

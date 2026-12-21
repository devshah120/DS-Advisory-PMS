'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, FilePenLine } from 'lucide-react';
import { Modal, Button, HoldingLabel, useToast } from '@/components/ui';
import {
  exportReviewIssues,
  fetchMarketCaps,
  isMissingSecurityName,
  type ExportIssue,
  type ExportReviewItem,
  type HoldingsExportRow,
} from '@/lib/holdingsExport';
import type { MarketCapQuote } from '@/lib/market.api';
import type { SecurityMaster } from '@/lib/securityMaster.api';
import { EditSecurityModal, type EditableSecurity } from './EditSecurityModal';

/**
 * Which of `issues` a saved master record still leaves open. A save is not a
 * fix by itself: setting Par answers the price, not a missing name or Cap/Type.
 */
function stillOpen(issues: ExportIssue[], saved: SecurityMaster): ExportIssue[] {
  return issues.filter((issue) => {
    switch (issue) {
      case 'NAME':
        return isMissingSecurityName(saved.company, saved.symbol);
      case 'CAP_TYPE':
        return !saved.instrumentType;
      case 'PRICE':
        return saved.pricingMode === 'LIVE_MARKET';
      case 'SECTOR':
        return /^(unclassified|uncategorized|unknown|n\/a|-|)$/i.test(saved.sector.trim());
    }
  });
}

const ISSUE_LABEL: Record<ExportIssue, string> = {
  NAME: 'No name',
  SECTOR: 'Sector unclassified',
  CAP_TYPE: 'Cap/Type unclassified',
  PRICE: 'Price lookup failed',
};

/** What a guarded export does once the check is passed or waived. */
export type GuardedExport = (marketCaps?: Record<string, MarketCapQuote>) => Promise<void> | void;

interface Pending {
  items: ExportReviewItem[];
  rows: HoldingsExportRow[];
  proceed: GuardedExport;
  marketCaps?: Record<string, MarketCapQuote>;
}

/**
 * The pre-export hygiene check for holdings workbooks and PDFs.
 *
 * `guard(rows, proceed)` looks the rows over with the workbook's own rules
 * (exportReviewIssues) and runs the export straight away when nothing is
 * missing. Otherwise it opens a non-blocking list of the positions with a gap
 * — no name, an Unclassified sector or Cap/Type, a price no provider quoted —
 * each with an Edit button, and an Export Anyway.
 *
 * After an edit the export is NOT offered again from the same dialog: the
 * rows it was given predate the edit, and a file built from them would carry
 * the old name or price. The dialog refreshes the page's data instead and asks
 * for the export to be run again.
 *
 * `enabled: false` (a client login, which cannot edit the master) skips the
 * check and exports directly.
 */
export function useExportHygiene({
  currency,
  enabled = true,
  onSecurityUpdated,
}: {
  currency: string;
  enabled?: boolean;
  /** Reload whatever the page's exports are built from. */
  onSecurityUpdated?: () => void | Promise<void>;
}): { guard: (rows: HoldingsExportRow[], proceed: GuardedExport) => Promise<void>; checking: boolean; element: ReactNode } {
  const { toast } = useToast();
  const [pending, setPending] = useState<Pending | null>(null);
  const [checking, setChecking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [editing, setEditing] = useState<EditableSecurity | null>(null);
  /** ticker → the issues its save left open (empty: fully fixed). */
  const [updated, setUpdated] = useState<Map<string, ExportIssue[]>>(new Map());

  const guard = useCallback(
    async (rows: HoldingsExportRow[], proceed: GuardedExport) => {
      if (!enabled) {
        await proceed();
        return;
      }
      setChecking(true);
      try {
        const marketCaps = await fetchMarketCaps(rows);
        const items = exportReviewIssues(rows, marketCaps);
        if (items.length === 0) {
          await proceed(marketCaps);
          return;
        }
        setUpdated(new Map());
        setPending({ items, rows, proceed, marketCaps });
      } finally {
        setChecking(false);
      }
    },
    [enabled],
  );

  const close = () => {
    setPending(null);
    setUpdated(new Map());
  };

  async function exportAnyway() {
    if (!pending) return;
    setExporting(true);
    try {
      await pending.proceed(pending.marketCaps);
      close();
    } finally {
      setExporting(false);
    }
  }

  async function refreshAndClose() {
    close();
    await onSecurityUpdated?.();
    toast({
      tone: 'info',
      title: 'Securities updated',
      description: 'Run the export again so the file carries your changes.',
    });
  }

  const count = pending?.items.length ?? 0;
  const anyUpdated = updated.size > 0;

  const element = (
    <>
      <Modal
        isOpen={!!pending && !editing}
        onClose={close}
        size="xl"
        title={`${count} ${count === 1 ? 'security has' : 'securities have'} missing metadata or manual prices`}
        description="These lines would print with a gap. Fix them now, or export as they are."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={close} disabled={exporting}>
              Cancel
            </Button>
            {anyUpdated ? (
              <Button onClick={() => void refreshAndClose()}>Refresh &amp; close</Button>
            ) : (
              <Button variant="outline" onClick={() => void exportAnyway()} loading={exporting}>
                Export Anyway
              </Button>
            )}
          </div>
        }
      >
        <ul className="divide-y divide-border rounded-[10px] border border-border">
          {pending?.items.map((item) => {
            const remaining = updated.get(item.ticker);
            const done = remaining !== undefined && remaining.length === 0;
            const shown = remaining ?? item.issues;
            const row = pending.rows.find((r) => (r.ticker || r.symbol).toUpperCase() === item.ticker);
            return (
              <li key={item.ticker} className="flex items-center gap-3 px-3 py-2.5">
                <HoldingLabel symbol={item.ticker} name={item.name} maxWidth={240} className="flex-1" />
                <div className="flex flex-wrap justify-end gap-1">
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Updated
                    </span>
                  ) : (
                    shown.map((issue) => (
                      <span
                        key={issue}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-2xs font-medium text-amber-800"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {ISSUE_LABEL[issue]}
                      </span>
                    ))
                  )}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<FilePenLine className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setEditing({
                      symbol: item.ticker,
                      name: item.name,
                      lastPrice: row?.lastPrice,
                      priceFetchFailed: row?.priceFetchFailed,
                      issues: shown,
                    })
                  }
                >
                  Edit
                </Button>
              </li>
            );
          })}
        </ul>
        {anyUpdated && (
          <p className="mt-3 text-xs text-ink-secondary">
            The figures this export was about to use were loaded before your edits. Refresh, then export again.
          </p>
        )}
      </Modal>

      <EditSecurityModal
        security={editing}
        currency={currency}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          const item = pending?.items.find((i) => i.ticker === saved.symbol);
          setUpdated((prev) => new Map(prev).set(saved.symbol, stillOpen(item?.issues ?? [], saved)));
        }}
      />
    </>
  );

  return { guard, checking, element };
}

'use client';

import { ReactNode, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  SlidersHorizontal,
  Download,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from './Button';
import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { Dropdown } from './Dropdown';
import { cn } from '@/lib/utils';

export interface Column<T> {
  key: string;
  header: string;
  accessor: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  defaultHidden?: boolean;
  width?: string;
  /**
   * Marks a column as chrome rather than data — a row-action button, say.
   * It is kept out of the column-visibility menu (which lists columns by
   * header, so an unlabelled one would be a nameless toggle) and out of the
   * CSV export.
   */
  meta?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  selectable?: boolean;
  pageSize?: number;
  /**
   * Rendered in the bar that appears once rows are ticked. `clearSelection` is
   * passed in because an action that removes rows has to drop their ids too —
   * the table cannot know an action consumed the selection rather than merely
   * acting on it.
   */
  bulkActions?: (selected: T[], clearSelection: () => void) => ReactNode;
  onExport?: (rows: T[]) => void;
  /** For a table that exports to more than one format: an Export menu in place of the button. */
  exportMenu?: Array<{ label: string; icon?: ReactNode; onSelect: (rows: T[]) => void }>;
  /** The sort the table opens with, shown on its header like one the user chose. */
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  onRowClick?: (row: T) => void;
  /** Tighter columns and wrapping headers, for a table with many of them. */
  dense?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: ReactNode;
}

type SortDir = 'asc' | 'desc' | null;

export function DataTable<T>({
  columns,
  data,
  loading,
  rowKey,
  searchPlaceholder = 'Search…',
  searchKeys,
  selectable,
  pageSize = 8,
  bulkActions,
  onExport,
  exportMenu,
  defaultSort,
  onRowClick,
  dense,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filters.',
  toolbar,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(defaultSort?.key ?? null);
  const [sortDir, setSortDir] = useState<SortDir>(defaultSort?.dir ?? null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hidden, setHidden] = useState<Set<string>>(
    new Set(columns.filter((c) => c.defaultHidden).map((c) => c.key))
  );
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const visibleColumns = columns.filter((c) => !hidden.has(c.key));
  const cellX = dense ? 'px-2 first:pl-4 last:pr-4' : 'px-4';

  // --- filter ---
  const filtered = useMemo(() => {
    if (!query.trim()) return data;
    const q = query.toLowerCase();
    return data.filter((row) => {
      const hay = searchKeys
        ? searchKeys(row)
        : columns.map((c) => String(c.accessor(row))).join(' ');
      return hay.toLowerCase().includes(q);
    });
  }, [data, query, columns, searchKeys]);

  // --- sort ---
  const sorted = useMemo(() => {
    if (!sortKey || !sortDir) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filtered;
    const arr = [...filtered].sort((a, b) => {
      const av = col.accessor(a);
      const bv = col.accessor(b);
      if (typeof av === 'number' && typeof bv === 'number') return av - bv;
      // A figure that could not be given ("n/a") ranks below every real one.
      if (typeof av === 'number') return 1;
      if (typeof bv === 'number') return -1;
      return String(av).localeCompare(String(bv));
    });
    return sortDir === 'desc' ? arr.reverse() : arr;
  }, [filtered, sortKey, sortDir, columns]);

  // --- paginate ---
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
    } else {
      setSortDir((d) => (d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc'));
      if (sortDir === 'desc') setSortKey(null);
    }
  };

  const allPagedSelected = paged.length > 0 && paged.every((r) => selected.has(rowKey(r)));
  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allPagedSelected) paged.forEach((r) => next.delete(rowKey(r)));
      else paged.forEach((r) => next.add(rowKey(r)));
      return next;
    });
  };
  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectedRows = data.filter((r) => selected.has(rowKey(r)));

  // Rows can leave `data` while still ticked — deleted here, filtered out by a
  // tab change, or reloaded from the server. Their ids would otherwise keep
  // inflating the "N selected" count against rows that are no longer on screen,
  // and hand a bulk action ids it cannot act on. Reconciled against the id set
  // rather than the row objects so an unrelated re-render does not loop.
  const presentIds = useMemo(() => new Set(data.map(rowKey)), [data, rowKey]);
  useEffect(() => {
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => presentIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [presentIds]);

  const clearSelection = () => setSelected(new Set());

  return (
    <div className="card overflow-hidden p-0">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <div className="relative min-w-0 basis-full sm:min-w-[200px] sm:basis-auto sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-[10px] border border-border bg-surface-2 pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-tertiary focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        {toolbar}

        {/* Column visibility */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
            onClick={() => setColMenuOpen((v) => !v)}
          >
            Columns
          </Button>
          <AnimatePresence>
            {colMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setColMenuOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  className="absolute right-0 z-40 mt-2 w-52 rounded-[12px] border border-border bg-white p-1.5 shadow-lg"
                >
                  {columns.filter((c) => !c.meta).map((c) => {
                    const isHidden = hidden.has(c.key);
                    return (
                      <button
                        key={c.key}
                        onClick={() =>
                          setHidden((prev) => {
                            const next = new Set(prev);
                            next.has(c.key) ? next.delete(c.key) : next.add(c.key);
                            return next;
                          })
                        }
                        className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-surface-3"
                      >
                        {c.header}
                        <span
                          className={cn(
                            'flex h-4 w-4 items-center justify-center rounded-[5px] border',
                            !isHidden ? 'border-brand bg-brand text-white' : 'border-border-strong'
                          )}
                        >
                          {!isHidden && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {onExport && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => onExport(selectedRows.length ? selectedRows : sorted)}
          >
            Export
          </Button>
        )}

        {exportMenu && (
          <Dropdown
            width={170}
            trigger={
              <Button
                variant="outline"
                size="sm"
                disabled={sorted.length === 0}
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                Export
              </Button>
            }
            items={exportMenu.map((m) => ({
              label: m.label,
              icon: m.icon,
              onClick: () => m.onSelect(selectedRows.length ? selectedRows : sorted),
            }))}
          />
        )}
      </div>

      {/* Bulk action bar */}
      <AnimatePresence>
        {selectable && selected.size > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-border bg-brand-soft"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-[13px] font-medium text-brand">
                {selected.size} selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {bulkActions?.(selectedRows, clearSelection)}
                <Button variant="ghost" size="sm" onClick={clearSelection}>
                  Clear
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-surface-2">
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <Checkbox checked={allPagedSelected} onChange={toggleAll} />
                </th>
              )}
              {visibleColumns.map((c) => (
                <th
                  key={c.key}
                  style={{ width: c.width }}
                  className={cn(
                    'py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary',
                    cellX,
                    !dense && 'whitespace-nowrap',
                    c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'
                  )}
                >
                  {c.sortable !== false ? (
                    <button
                      onClick={() => toggleSort(c.key)}
                      className={cn(
                        'inline-flex items-center gap-1 transition-colors hover:text-ink',
                        c.align === 'right' && 'flex-row-reverse text-right'
                      )}
                    >
                      {c.header}
                      {sortKey === c.key ? (
                        sortDir === 'asc' ? (
                          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-brand" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-brand" />
                        )
                      ) : (
                        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-40" />
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <tr key={i}>
                  {selectable && (
                    <td className="px-4 py-3.5">
                      <Skeleton className="h-4 w-4" />
                    </td>
                  )}
                  {visibleColumns.map((c) => (
                    <td key={c.key} className={cn('py-3.5', cellX)}>
                      <Skeleton className="h-3.5 w-full max-w-[120px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length + (selectable ? 1 : 0)}>
                  <EmptyState
                    icon={<Search className="h-5 w-5" />}
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </td>
              </tr>
            ) : (
              paged.map((row) => {
                const id = rowKey(row);
                const isSel = selected.has(id);
                return (
                  <tr
                    key={id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'group transition-colors',
                      isSel ? 'bg-brand-soft/50' : 'hover:bg-surface-2',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {selectable && (
                      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={isSel} onChange={() => toggleRow(id)} />
                      </td>
                    )}
                    {visibleColumns.map((c) => (
                      <td
                        key={c.key}
                        className={cn(
                          'py-3.5 text-[13px] text-ink',
                          cellX,
                          c.align === 'right' ? 'text-right tabular-nums' : c.align === 'center' ? 'text-center' : 'text-left'
                        )}
                      >
                        {c.render ? c.render(row) : c.accessor(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="text-[13px] text-ink-tertiary">
            Showing{' '}
            <span className="font-medium text-ink-secondary">
              {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, sorted.length)}
            </span>{' '}
            of <span className="font-medium text-ink-secondary">{sorted.length}</span>
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: totalPages }).slice(0, 7).map((_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={cn(
                    // Page numbers beyond the current one's neighbours drop out
                    // on phones; prev/next still reach them.
                    'h-9 min-w-9 rounded-[10px] px-2 text-[13px] font-medium tabular-nums transition-colors',
                    Math.abs(p - currentPage) > 1 && 'hidden sm:inline-block',
                    p === currentPage
                      ? 'bg-brand text-white'
                      : 'text-ink-secondary hover:bg-surface-3 hover:text-ink'
                  )}
                >
                  {p}
                </button>
              );
            })}
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className={cn(
        'flex h-[18px] w-[18px] items-center justify-center rounded-[6px] border transition-colors',
        checked ? 'border-brand bg-brand text-white' : 'border-border-strong bg-white hover:border-brand'
      )}
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
    </button>
  );
}

/** Simple CSV export helper. Action columns (`meta`) are left out. */
export function exportToCsv<T>(filename: string, columns: Column<T>[], rows: T[]) {
  const exported = columns.filter((c) => !c.meta);
  const headers = exported.map((c) => c.header);
  const lines = rows.map((row) =>
    exported.map((c) => `"${String(c.accessor(row)).replace(/"/g, '""')}"`).join(',')
  );
  const csv = [headers.join(','), ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

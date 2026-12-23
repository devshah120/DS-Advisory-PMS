'use client';

import { useState } from 'react';
import { Button, Card, CardHeader, Input } from '@/components/ui';
import type { SheetGrid } from '@/lib/import/types';
import { cn } from '@/lib/utils';

const SHOWN = 40;

/** The top of the sheet as it is in the file, to point at the real header row. */
export function HeaderRowPicker({ sheet, current, onPick, onClose }: { sheet: SheetGrid; current: number; onPick: (row: number) => void; onClose: () => void }) {
  const [row, setRow] = useState(String(current + 1));
  const n = Number(row);
  const valid = Number.isInteger(n) && n >= 1 && n <= sheet.grid.length;
  // A header can sit below the first 40 rows; the table follows the number typed.
  const from = valid && n > SHOWN ? Math.max(0, n - 6) : 0;
  const width = Math.min(12, Math.max(1, ...sheet.grid.slice(from, from + SHOWN).map((r) => r.length)));

  return (
    <Card>
      <CardHeader title="Change Header Row" subtitle="Click the row that holds the column names, or type its number." />
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onPick(n - 1);
        }}
      >
        <Input label="Row number" type="number" min={1} max={sheet.grid.length} value={row} onChange={(e) => setRow(e.target.value)} containerClassName="w-32" />
        <Button type="submit" disabled={!valid}>{`Use Row #${valid ? n : '…'} as Header`}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
      </form>
      <div className="mt-3 max-h-[320px] overflow-auto rounded-[10px] border border-border">
        <table className="w-full text-xs">
          <tbody>
            {sheet.grid.slice(from, from + SHOWN).map((cells, i) => {
              const at = from + i;
              return (
                <tr
                  key={at}
                  onClick={() => setRow(String(at + 1))}
                  className={cn('cursor-pointer border-b border-border last:border-0', at + 1 === n ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-secondary hover:bg-surface-2')}
                >
                  <td className="w-10 px-2.5 py-1.5 text-right tabular-nums text-ink-tertiary">{at + 1}</td>
                  {Array.from({ length: width }, (_, c) => (
                    <td key={c} className="max-w-[180px] truncate whitespace-nowrap px-2.5 py-1.5" title={cells[c]}>{cells[c]}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

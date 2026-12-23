'use client';

import { X } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui';
import { IMPORT_FIELDS, isFeeHeader, sampleValues } from '@/lib/import/headers';
import { toDecimal, toNumber } from '@/lib/import/clean';
import type { ImportConfig, ImportField, ImportTable, NoActionRule } from '@/lib/import/types';
import { InlineSelect, checkbox, th } from './shared';

const GROUPS = ['Identifiers', 'Quantities, Prices & Taxes', 'Dates, Actions & Audit'] as const;

const NO_ACTION: Array<{ value: NoActionRule; label: string }> = [
  { value: 'SIGN', label: 'Negative quantity is a sale' },
  { value: 'BUY', label: 'Every row is a buy' },
  { value: 'SELL', label: 'Every row is a sell' },
  { value: 'DIVIDEND', label: 'Every row is a dividend' },
];

const Sample = ({ values }: { values: string[] }) =>
  values.length ? (
    <span className="block truncate text-[13px] text-ink-secondary" title={values.join('  |  ')}>
      {values.join('  |  ')}
    </span>
  ) : (
    <span className="text-[13px] text-ink-tertiary">—</span>
  );

export function ColumnMapper({ table, config, onChange }: { table: ImportTable; config: ImportConfig; onChange: (c: ImportConfig) => void }) {
  const set = (field: ImportField, value: string) => onChange({ ...config, columns: { ...config.columns, [field]: value === '' ? null : Number(value) } });
  const options = table.headers.map((h, i) => <option key={i} value={i}>{h}</option>);
  const transactions = config.mode === 'transactions';

  const required = (f: ImportField): boolean => {
    if (f === 'quantity') return config.noAction !== 'DIVIDEND';
    if (f === 'buyQty' || f === 'sellQty') return true;
    return transactions && f === 'date';
  };
  const fees = table.rows
    .map((r) => config.feeColumns.reduce((sum, i) => sum + Math.abs(toNumber(toDecimal(r.cells[i])) ?? 0), 0))
    .filter((n) => n > 0)
    .slice(0, 3)
    .map((n) => n.toFixed(2));

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="px-5 pb-3 pt-5">
        <CardHeader title="Column Mapping" subtitle="Match each Orbit360 field to a column in the file. Fields the file does not have can stay empty." />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed">
          <colgroup>
            <col className="w-[27%]" />
            <col className="w-[33%]" />
            <col />
          </colgroup>
          <thead>
            <tr className="border-y border-border bg-surface-2">
              <th className={`${th} pl-5`}>Orbit360 Field</th>
              <th className={th}>Column in File</th>
              <th className={th}>Live Sample</th>
            </tr>
          </thead>
          {GROUPS.map((group) => (
            <tbody key={group} className="border-b border-border last:border-0">
              <tr>
                <td colSpan={3} className="px-5 pb-1 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ink">{group}</span>
                    {group === 'Quantities, Prices & Taxes' && transactions && (
                      <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-secondary">
                        <input type="checkbox" className={checkbox} checked={config.splitQuantity} onChange={(e) => onChange({ ...config, splitQuantity: e.target.checked })} />
                        Split Quantity Columns (buy and sell in separate columns)
                      </label>
                    )}
                  </div>
                </td>
              </tr>
              {IMPORT_FIELDS.filter((f) => f.group === group && (!f.mode || f.mode === config.mode) && (f.split === undefined || f.split === (transactions && config.splitQuantity))).map((f) => {
                const col = config.columns[f.field];
                const askSide = f.field === 'action' && col === null && !config.splitQuantity;
                return (
                  <tr key={f.field}>
                    <td className="px-5 py-1.5 text-[13px] text-ink">
                      {f.label}
                      {required(f.field) && <span className="ml-0.5 text-danger">*</span>}
                    </td>
                    <td className="px-3 py-1.5">
                      <InlineSelect aria-label={f.label} invalid={required(f.field) && col === null} value={col === null ? '' : col} onChange={(e) => set(f.field, e.target.value)}>
                        <option value="">Not in file</option>
                        {options}
                      </InlineSelect>
                    </td>
                    <td className="px-3 py-1.5 pr-5">
                      {askSide ? (
                        <InlineSelect
                          aria-label="How the file tells a buy from a sell"
                          invalid={config.noAction === null}
                          value={config.noAction ?? ''}
                          onChange={(e) => onChange({ ...config, noAction: (e.target.value || null) as NoActionRule | null })}
                        >
                          <option value="">How to tell a buy from a sell…</option>
                          {NO_ACTION.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                        </InlineSelect>
                      ) : (
                        <Sample values={col === null ? [] : sampleValues(table, col)} />
                      )}
                    </td>
                  </tr>
                );
              })}
              {group === 'Quantities, Prices & Taxes' && transactions && (
                <tr>
                  <td className="px-5 py-1.5 align-top text-[13px] leading-9 text-ink">Charges & Taxes</td>
                  <td className="px-3 py-1.5">
                    <InlineSelect
                      aria-label="Add a charges column"
                      value=""
                      onChange={(e) => e.target.value !== '' && onChange({ ...config, feeColumns: [...config.feeColumns, Number(e.target.value)].sort((a, b) => a - b) })}
                    >
                      <option value="">Add a column to the sum…</option>
                      {/* Likely charges first, so a contract note's STT and GST are not hunted for. */}
                      {table.headers
                        .map((h, i) => ({ h, i }))
                        .filter(({ i }) => !config.feeColumns.includes(i))
                        .sort((a, b) => Number(isFeeHeader(b.h)) - Number(isFeeHeader(a.h)) || a.i - b.i)
                        .map(({ h, i }) => <option key={i} value={i}>{h}</option>)}
                    </InlineSelect>
                    {config.feeColumns.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {config.feeColumns.map((i) => (
                          <button
                            key={i}
                            type="button"
                            title="Remove from the sum"
                            onClick={() => onChange({ ...config, feeColumns: config.feeColumns.filter((x) => x !== i) })}
                            className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand hover:bg-surface-3"
                          >
                            {table.headers[i]}
                            <X className="h-3 w-3" aria-label="Remove" />
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-1.5 pr-5 align-top leading-9">
                    <Sample values={fees} />
                  </td>
                </tr>
              )}
            </tbody>
          ))}
        </table>
      </div>
    </Card>
  );
}

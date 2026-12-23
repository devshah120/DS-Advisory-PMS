'use client';

import { useEffect, useState } from 'react';
import { FileSpreadsheet, Rows3 } from 'lucide-react';
import { Button, Card, Input, Select, Tabs } from '@/components/ui';
import { CURRENCIES, DATE_FORMATS, type CurrencyCode, type DateFormat, type ImportConfig, type ImportTable, type ParseResult, type ReadFile, type UploadMode } from '@/lib/import/types';
import type { ImportPreset } from '@/lib/import/presets';
import { ColumnMapper } from './ColumnMapper';
import { HeaderRowPicker } from './HeaderRowPicker';
import { HealthCheck } from './HealthCheck';
import { ValueMapping } from './ValueMapping';
import { Notice, checkbox } from './shared';

const PRESET_NAMES = ['Zerodha Holdings', 'Zerodha Tradebook', 'Groww MF Statement', 'ICICIdirect Tradebook', 'Schwab History', 'Fidelity Positions', 'IBKR Trades'];

export interface SavePresetChoice {
  save: boolean;
  name: string;
}

export function MappingStep({
  file,
  sheet,
  tables,
  tableIndex,
  config,
  parsed,
  preset,
  savePreset,
  accounts,
  hasClient,
  blocked,
  loading,
  onSheet,
  onTable,
  onHeaderRow,
  onMode,
  onConfig,
  onSavePreset,
  onByAccount,
  onReplace,
  onProceed,
}: {
  file: ReadFile;
  sheet: number;
  tables: ImportTable[];
  tableIndex: number;
  config: ImportConfig;
  parsed: ParseResult;
  preset: ImportPreset | null;
  savePreset: SavePresetChoice;
  /** Distinct account identifiers in the file. */
  accounts: number;
  hasClient: boolean;
  blocked: string | null;
  loading: boolean;
  onSheet: (i: number) => void;
  onTable: (i: number) => void;
  onHeaderRow: (row: number) => void;
  onMode: (m: UploadMode) => void;
  onConfig: (c: ImportConfig) => void;
  onSavePreset: (s: SavePresetChoice) => void;
  onByAccount: () => void;
  onReplace: () => void;
  onProceed: () => void;
}) {
  const table = tables[tableIndex];
  const [editing, setEditing] = useState(!preset);
  const [pickingHeader, setPickingHeader] = useState(false);
  useEffect(() => setEditing(!preset), [preset]);

  const { dateOrder } = parsed;
  const datesMatter = config.columns.date !== null && config.dateFormat === 'AUTO';
  const example = dateOrder.order === 'DMY' ? '04/09/2026 is read as 4 September' : '04/09/2026 is read as 9 April';

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileSpreadsheet className="h-5 w-5 shrink-0 text-brand" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{file.fileName}</p>
              <p className="text-xs text-ink-secondary">
                Header on row {table.headerRow + 1}, {table.rows.length.toLocaleString('en-IN')} rows below it
                {file.encoding ? ` · ${file.encoding}, ${file.delimiter}` : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={config.mode}
              onChange={(v) => v !== config.mode && onMode(v as UploadMode)}
              tabs={[
                { value: 'holdings', label: 'Holdings Snapshot' },
                { value: 'transactions', label: 'Transaction History' },
              ]}
            />
            <Button variant="outline" leftIcon={<Rows3 className="h-4 w-4" />} onClick={() => setPickingHeader(!pickingHeader)}>Change Header Row</Button>
            <Button variant="ghost" onClick={onReplace}>Choose Another File</Button>
          </div>
        </div>
        {(file.sheets.length > 1 || tables.length > 1) && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {file.sheets.length > 1 && (
              <Select label="Sheet" value={sheet} onChange={(e) => onSheet(Number(e.target.value))}>
                {file.sheets.map((s, i) => <option key={i} value={i}>{s.name}</option>)}
              </Select>
            )}
            {tables.length > 1 && (
              <Select label="Section" value={tableIndex} onChange={(e) => onTable(Number(e.target.value))} helper="Each section of the file is imported on its own.">
                {tables.map((t, i) => <option key={t.id} value={i}>{t.section ?? `Table at row ${t.headerRow + 1}`} ({t.rows.length} rows)</option>)}
              </Select>
            )}
          </div>
        )}
      </Card>

      {pickingHeader && (
        <HeaderRowPicker
          key={sheet}
          sheet={file.sheets[sheet]}
          current={table.headerRow}
          onClose={() => setPickingHeader(false)}
          onPick={(r) => {
            setPickingHeader(false);
            onHeaderRow(r);
          }}
        />
      )}

      {preset && (
        <Notice
          tone="success"
          action={
            <>
              <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>{editing ? 'Hide Mapping' : 'Edit Mapping'}</Button>
              <Button size="sm" loading={loading} disabled={!!blocked || parsed.rows.length === 0} onClick={onProceed}>Proceed to Preview</Button>
            </>
          }
        >
          Matched preset: <strong>{preset.name}</strong>
        </Notice>
      )}
      {table.recognised === 0 && (
        <Notice tone="warning" action={<Button size="sm" variant="outline" onClick={() => setPickingHeader(true)}>Change Header Row</Button>}>
          No row with familiar column names was found, so row {table.headerRow + 1} is used as the header.
        </Notice>
      )}
      {accounts > 1 && hasClient && (
        <Notice tone="warning" action={<Button size="sm" variant="outline" onClick={onByAccount}>Match by Account</Button>}>
          This file holds {accounts} accounts, and every row will go to the one client chosen above.
        </Notice>
      )}

      {editing && (
        <>
          <Card>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_1.6fr]">
              <Select
                label="Default/Fallback Currency"
                helper="Used where a row names none."
                value={config.defaultCurrency}
                onChange={(e) => onConfig({ ...config, defaultCurrency: e.target.value as CurrencyCode })}
              >
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
              <Select
                label="Date Format"
                helper={datesMatter ? `${example}${dateOrder.ambiguous ? '. No date in the file settles it, so check this' : ''}.` : undefined}
                error={datesMatter && dateOrder.conflict ? 'The file mixes day-first and month-first dates.' : undefined}
                value={config.dateFormat}
                onChange={(e) => onConfig({ ...config, dateFormat: e.target.value as DateFormat })}
              >
                {DATE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </Select>
              <div className="space-y-1.5">
                <label className="flex h-[19px] cursor-pointer items-center gap-2 text-[13px] font-medium text-ink">
                  <input type="checkbox" className={checkbox} checked={savePreset.save} onChange={(e) => onSavePreset({ ...savePreset, save: e.target.checked })} />
                  {preset ? 'Update Preset' : 'Save as Preset'}
                </label>
                <Input
                  aria-label="Preset name"
                  list="import-preset-names"
                  placeholder="Preset name, e.g. Zerodha Holdings"
                  maxLength={80}
                  value={savePreset.name}
                  onChange={(e) => onSavePreset({ save: e.target.value.trim() !== '', name: e.target.value })}
                  helper="Files with the same headers will then map themselves."
                />
                <datalist id="import-preset-names">{PRESET_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
              </div>
            </div>
          </Card>
          <ColumnMapper table={table} config={config} onChange={onConfig} />
        </>
      )}
      {/* Shown even under a preset: a new kind of action can turn up in any file. */}
      {(editing || parsed.actions.some((a) => a.mapped === null) || parsed.currencies.some((c) => c.mapped === null)) && (
        <ValueMapping parsed={parsed} config={config} onChange={onConfig} />
      )}
      {parsed.skipped > 0 && (
        <p className="px-1 text-xs text-ink-secondary">Skipped {parsed.skipped} summary/empty row{parsed.skipped === 1 ? '' : 's'}</p>
      )}
      <HealthCheck table={table} config={config} parsed={parsed} blocked={blocked} loading={loading} onProceed={onProceed} />
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Badge, Button, Card, CardHeader } from '@/components/ui';
import { actionKey } from '@/lib/import/actions';
import { ACTION_LABEL, CANONICAL_ACTIONS, CURRENCIES, type CanonicalAction, type ImportConfig, type ParseResult } from '@/lib/import/types';
import { InlineSelect } from './shared';

/**
 * The file's own words for an action or a currency, and what each means.
 * Unrecognised ones are always listed; the rest can be opened and corrected.
 */
export function ValueMapping({ parsed, config, onChange }: { parsed: ParseResult; config: ImportConfig; onChange: (c: ImportConfig) => void }) {
  const [all, setAll] = useState(false);
  const total = parsed.actions.length + parsed.currencies.length;
  if (total === 0) return null;
  // A value stays listed once assigned here, so the choice can be seen and undone.
  const shown = <T extends { mapped: unknown; assigned: boolean }>(v: T) => all || v.mapped === null || v.assigned;
  const actions = parsed.actions.filter(shown);
  const currencies = parsed.currencies.filter(shown);
  const open = parsed.actions.filter((a) => a.mapped === null).length + parsed.currencies.filter((c) => c.mapped === null).length;
  const without = <T,>(m: Record<string, T>, key: string) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== key)) as Record<string, T>;

  return (
    <Card>
      <CardHeader
        title="Map Unrecognized Values"
        subtitle={open ? `${open} value${open === 1 ? '' : 's'} in this file ${open === 1 ? 'needs' : 'need'} a meaning. Until then ${open === 1 ? 'its' : 'their'} rows are left out.` : 'Every action and currency in this file is recognised.'}
        action={<Button size="sm" variant="outline" onClick={() => setAll(!all)}>{all ? 'Show Fewer' : `Review All ${total} Values`}</Button>}
      />
      {actions.length + currencies.length > 0 && (
        <ul className="mt-3 divide-y divide-border rounded-[10px] border border-border">
          {actions.map((a) => (
            <li key={`a:${a.raw}`} className="grid grid-cols-1 items-center gap-2 px-3 py-2 sm:grid-cols-[1fr_auto_230px]">
              <span className="min-w-0 truncate text-[13px] font-medium text-ink" title={a.raw}>{a.raw}</span>
              <span className="flex items-center gap-2 text-xs text-ink-secondary">
                {a.mapped === null && <Badge tone="warning">Unrecognised</Badge>}
                {a.count} row{a.count === 1 ? '' : 's'}
              </span>
              <InlineSelect
                aria-label={`Meaning of action ${a.raw}`}
                invalid={a.mapped === null}
                value={a.mapped ?? ''}
                onChange={(e) => {
                  const key = actionKey(a.raw);
                  onChange({ ...config, actionMap: e.target.value ? { ...config.actionMap, [key]: e.target.value as CanonicalAction } : without(config.actionMap, key) });
                }}
              >
                <option value="">Choose what it means…</option>
                {CANONICAL_ACTIONS.map((c) => <option key={c} value={c}>{ACTION_LABEL[c]}</option>)}
              </InlineSelect>
            </li>
          ))}
          {currencies.map((c) => (
            <li key={`c:${c.raw}`} className="grid grid-cols-1 items-center gap-2 px-3 py-2 sm:grid-cols-[1fr_auto_230px]">
              <span className="min-w-0 truncate text-[13px] font-medium text-ink">{c.raw}</span>
              <span className="flex items-center gap-2 text-xs text-ink-secondary">
                {c.mapped === null && <Badge tone="warning">Unrecognised</Badge>}
                Currency, {c.count} row{c.count === 1 ? '' : 's'}
              </span>
              <InlineSelect
                aria-label={`Meaning of currency ${c.raw}`}
                invalid={c.mapped === null}
                value={c.mapped ?? ''}
                onChange={(e) => onChange({ ...config, currencyMap: e.target.value ? { ...config.currencyMap, [c.raw]: e.target.value } : without(config.currencyMap, c.raw) })}
              >
                <option value="">Choose a currency…</option>
                {CURRENCIES.map((x) => <option key={x} value={x}>{x}</option>)}
                <option value="GBX">GBX (pence)</option>
              </InlineSelect>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

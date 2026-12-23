'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge, Button, Card, CardHeader } from '@/components/ui';
import type { ImportPreview, PreviewSecurity } from '@/lib/universal-import.api';
import type { Client } from '@/types';
import { InlineSelect } from './shared';

/** Which client each account in the file belongs to. */
export function AccountsPanel({ accounts, clients, loading, onAssign }: { accounts: ImportPreview['accounts']; clients: Client[]; loading: boolean; onAssign: (identifier: string, clientId: string) => void }) {
  if (accounts.length === 0) return null;
  const open = accounts.filter((a) => !a.clientId).length;
  return (
    <Card>
      <CardHeader title="Accounts in This File" subtitle={open ? `${open} of ${accounts.length} accounts ${open === 1 ? 'needs' : 'need'} a client. Rows without one stay out.` : 'Each account goes to the client shown.'} />
      <ul className="mt-3 divide-y divide-border rounded-[10px] border border-border">
        {accounts.map((a) => (
          <li key={a.identifier} className="grid grid-cols-1 items-center gap-2 px-3 py-2 sm:grid-cols-[1fr_auto_320px]">
            <span className="truncate text-[13px] font-medium text-ink">{a.identifier}</span>
            <span className="text-xs text-ink-secondary">{a.rows} row{a.rows === 1 ? '' : 's'}</span>
            <InlineSelect aria-label={`Client for account ${a.identifier}`} invalid={!a.clientId} disabled={loading} value={a.clientId ?? ''} onChange={(e) => e.target.value && onAssign(a.identifier, e.target.value)}>
              <option value="">Choose a client…</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.broker} {c.accountNumber}</option>)}
            </InlineSelect>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const NEEDS = new Set<PreviewSecurity['status']>(['NEEDS_LOOKUP', 'UNRESOLVED', 'UNCHECKED']);

/** Securities the masters could not settle, with a symbol for the user to confirm or type. */
export function SecuritiesPanel({
  securities,
  overrides,
  loading,
  onCheck,
}: {
  securities: PreviewSecurity[];
  overrides: Record<string, string>;
  loading: boolean;
  onCheck: (symbols: Record<string, string>) => void;
}) {
  const [typed, setTyped] = useState<Record<string, string>>({});
  const listed = securities.filter((s) => s.rows > 0 && (NEEDS.has(s.status) || overrides[s.key]));
  if (listed.length === 0) return null;
  const open = listed.filter((s) => NEEDS.has(s.status)).length;
  const valueOf = (s: PreviewSecurity) => typed[s.key] ?? overrides[s.key] ?? s.symbol ?? '';
  const entered = Object.fromEntries(listed.map((s) => [s.key, valueOf(s).trim().toUpperCase()]).filter(([, v]) => v));

  return (
    <Card>
      <CardHeader
        title="Securities to Confirm"
        subtitle={open ? `${open} securit${open === 1 ? 'y is' : 'ies are'} new to Orbit360. Check each symbol, then confirm.` : 'All confirmed.'}
        action={
          <Button size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} loading={loading} disabled={Object.keys(entered).length === 0} onClick={() => onCheck({ ...overrides, ...entered })}>
            Confirm Symbols
          </Button>
        }
      />
      <ul className="mt-3 max-h-[360px] divide-y divide-border overflow-y-auto rounded-[10px] border border-border">
        {listed.map((s) => (
          <li key={s.key} className="grid grid-cols-1 items-center gap-2 px-3 py-2 sm:grid-cols-[1fr_auto_240px]">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-ink">{s.name ?? s.key.slice(2)}</p>
              <p className="text-xs text-ink-secondary">
                {s.rows} row{s.rows === 1 ? '' : 's'}
                {s.note ? ` · ${s.note}` : ''}
              </p>
            </div>
            <Badge tone={NEEDS.has(s.status) ? 'warning' : 'success'}>{NEEDS.has(s.status) ? 'To confirm' : 'Confirmed'}</Badge>
            <div>
              <input
                aria-label={`Symbol for ${s.name ?? s.key.slice(2)}`}
                list={s.alternatives.length ? `alt-${s.key}` : undefined}
                value={valueOf(s)}
                maxLength={32}
                placeholder="Enter the symbol"
                onChange={(e) => setTyped({ ...typed, [s.key]: e.target.value })}
                className="h-9 w-full rounded-[9px] border border-border bg-white px-2.5 text-[13px] uppercase text-ink placeholder:normal-case placeholder:text-ink-tertiary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
              {s.alternatives.length > 0 && (
                <datalist id={`alt-${s.key}`}>{s.alternatives.map((a) => <option key={a.symbol} value={a.symbol}>{a.name}</option>)}</datalist>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

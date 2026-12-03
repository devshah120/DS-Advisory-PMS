'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Layers } from 'lucide-react';
import {
  ASSET_SCOPES,
  ASSET_SCOPE_OPTION,
  ASSET_SCOPE_STORAGE_KEY,
  type AssetScope,
  parseAssetScope,
} from '@/lib/asset-class';
import { Select } from '@/components/ui';
import { cn } from '@/lib/utils';

interface AssetScopeValue {
  scope: AssetScope;
  setScope: (scope: AssetScope) => void;
}

const AssetScopeContext = createContext<AssetScopeValue | null>(null);

/**
 * The Asset View: the whole book (cumulative), equities only, or mutual funds
 * only.
 *
 * Held above the router, like the book selector, so choosing "Mutual Funds
 * Only" on Holdings and then opening Performance shows the same slice — the
 * reviewer is asking one question across three pages. Persisted to
 * localStorage for the same reason the book is: it is a working preference,
 * not a property of a URL.
 */
export function AssetScopeProvider({ children }: { children: ReactNode }) {
  const [scope, setScopeState] = useState<AssetScope>('ALL');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ASSET_SCOPE_STORAGE_KEY);
      if (saved) setScopeState(parseAssetScope(saved));
    } catch {
      // Storage blocked: the default view, which is the whole book.
    }
  }, []);

  const setScope = useCallback((next: AssetScope) => {
    setScopeState(next);
    try {
      window.localStorage.setItem(ASSET_SCOPE_STORAGE_KEY, next);
    } catch {
      // Applies for this session only.
    }
  }, []);

  const value = useMemo(() => ({ scope, setScope }), [scope, setScope]);
  return <AssetScopeContext.Provider value={value}>{children}</AssetScopeContext.Provider>;
}

/** The selected view; the whole book outside a provider (a test, an export). */
export function useAssetScope(): AssetScopeValue {
  return useContext(AssetScopeContext) ?? { scope: 'ALL', setScope: () => undefined };
}

/** The Asset View dropdown, for a page header beside its client/household selector. */
export function AssetScopeSelect({ className }: { className?: string }) {
  const { scope, setScope } = useAssetScope();
  return (
    <div className={cn('relative', className)}>
      <Layers className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-tertiary" />
      <Select
        value={scope}
        onChange={(e) => setScope(parseAssetScope(e.target.value))}
        aria-label="Asset view"
        title="Asset view: the whole book, or one asset class"
        className="pl-9"
      >
        {ASSET_SCOPES.map((s) => (
          <option key={s} value={s}>
            {ASSET_SCOPE_OPTION[s]}
          </option>
        ))}
      </Select>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ArrowLeftCircle, UserCheck } from 'lucide-react';
import { apiClient, type Impersonation } from '@/lib/api';
import { formatDatetime } from '@/lib/utils';

/** Restores the Super Admin's own session and reloads, so every cached view resets. */
export function backToSuperAdmin() {
  window.location.href = apiClient.stopImpersonation();
}

/** Who the Super Admin is acting as, read once on mount. Null when they are themselves. */
export function useImpersonation(): Impersonation | null {
  const [current, setCurrent] = useState<Impersonation | null>(null);
  useEffect(() => setCurrent(apiClient.getImpersonation()), []);
  return current;
}

/**
 * The strip across the top of every page while a Super Admin is signed in as a
 * manager. It cannot be dismissed: forgetting whose account you are in is the
 * mistake it exists to prevent.
 */
export function ImpersonationBar() {
  const current = useImpersonation();
  if (!current) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-[#1e3a8a] px-4 py-2 text-[13px] text-white"
    >
      <span className="inline-flex items-center gap-2">
        <UserCheck className="h-4 w-4 shrink-0" />
        <span>
          Viewing as <strong className="font-semibold">{current.target.name}</strong>
          <span className="hidden text-[#bfdbfe] sm:inline"> · {current.target.email}</span>
        </span>
      </span>
      <span className="hidden text-[12px] text-[#bfdbfe] md:inline">Ends {formatDatetime(current.expiresAt)}</span>
      <button
        type="button"
        onClick={backToSuperAdmin}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-[12.5px] font-semibold text-[#1e3a8a] transition-colors hover:bg-[#dbeafe]"
      >
        <ArrowLeftCircle className="h-4 w-4" />
        Back to Super Admin
      </button>
    </div>
  );
}

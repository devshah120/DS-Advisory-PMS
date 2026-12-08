'use client';

import { useState } from 'react';
import { Clock, X } from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import { seatApi } from '@/lib/subscription.api';
import type { MySeat } from '@/types/subscription';
import { formatDate } from '@/lib/utils';
import { useSeatCheckout } from './useSeatCheckout';

/** How close to the end the warning appears. */
const WARN_DAYS = 7;

/**
 * A heads-up in the last week of a trial or paid period, so the lock never
 * arrives as a surprise. Dismissed for the day only: it comes back tomorrow
 * with one day fewer.
 */
export function SeatEndingBanner({ seat }: { seat: MySeat }) {
  const { toast } = useToast();
  const key = `atlas:seat-banner-dismissed:${new Date().toISOString().slice(0, 10)}`;
  const [hidden, setHidden] = useState(() => typeof window !== 'undefined' && localStorage.getItem(key) === '1');
  const [sending, setSending] = useState(false);
  const [requested, setRequested] = useState(!!seat.renewalRequestedAt);
  const { pay, paying } = useSeatCheckout();

  const days = seat.daysRemaining;
  if (hidden || days === null || days > WARN_DAYS || !seat.endedAt) return null;
  if (seat.status !== 'TRIALING' && seat.status !== 'ACTIVE') return null;

  const what = seat.status === 'TRIALING' ? 'Your free trial' : 'Your subscription';
  const when = days <= 1 ? 'ends today' : `ends in ${days} days`;

  const request = async () => {
    setSending(true);
    try {
      await seatApi.requestRenewal(seat.billingCycle ?? 'MONTHLY');
      setRequested(true);
      toast({ tone: 'success', title: 'Renewal requested', description: 'Your administrator has been told.' });
    } catch {
      toast({ tone: 'error', title: 'Could not send the request' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="status"
      className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-warning-soft bg-warning-soft px-4 py-3 text-[13px] text-ink"
    >
      <Clock className="h-4 w-4 shrink-0 text-warning" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">
          {what} {when}
        </span>{' '}
        <span className="text-ink-secondary">
          ({formatDate(seat.endedAt)}). After that the app is locked until it is renewed; nothing in it is lost. Renewing early adds to the time you have.
        </span>
      </p>
      {seat.checkout.enabled ? (
        <Button size="sm" onClick={() => pay(seat.billingCycle === 'YEARLY' && seat.plan.yearlyAmount > 0 ? 'YEARLY' : 'MONTHLY')} loading={paying}>
          Renew now
        </Button>
      ) : requested ? (
        <span className="text-[12px] font-medium text-ink-secondary">Renewal requested</span>
      ) : (
        <Button size="sm" onClick={request} loading={sending}>
          Request renewal
        </Button>
      )}
      <button
        type="button"
        aria-label="Hide for today"
        onClick={() => {
          localStorage.setItem(key, '1');
          setHidden(true);
        }}
        className="rounded-md p-1 text-ink-tertiary hover:bg-white hover:text-ink"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

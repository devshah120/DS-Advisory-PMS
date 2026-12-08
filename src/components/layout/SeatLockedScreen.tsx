'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, CreditCard, Lock, LogOut, Send, Settings } from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import { seatApi } from '@/lib/subscription.api';
import type { BillingCycle, MySeat } from '@/types/subscription';
import { cn, formatDate, formatDatetime } from '@/lib/utils';
import { useSession } from './SessionContext';
import { useSeatCheckout } from './useSeatCheckout';

/** While locked, the seat is read again this often, so a renewal opens the app by itself. */
const POLL_MS = 60_000;

const COPY: Record<'EXPIRED' | 'PAST_DUE' | 'CANCELLED', { eyebrow: string; title: string; ended: string }> = {
  EXPIRED: { eyebrow: 'Trial ended', title: 'Your free trial has ended', ended: 'Your trial ended on' },
  PAST_DUE: { eyebrow: 'Renewal due', title: 'Your subscription has lapsed', ended: 'Your paid period ended on' },
  CANCELLED: { eyebrow: 'Seat paused', title: 'Your seat has been paused', ended: 'Paused by your administrator' },
};

function price(amount: number, currency: string): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/**
 * What a Portfolio Manager or Research Analyst sees in place of every page once
 * their trial or paid period has run out, or their seat was cancelled.
 *
 * The app behind it is shown blurred, so it is clear nothing was lost, only
 * paused. The API refuses the same login regardless (SeatLockInterceptor);
 * this screen is the explanation, not the lock.
 */
export function SeatLockedScreen({ seat, onLogout }: { seat: MySeat; onLogout: () => void }) {
  const { refreshSeat, profile } = useSession();
  const { toast } = useToast();
  const { monthlyAmount, yearlyAmount, currency } = seat.plan;
  const offersYearly = yearlyAmount > 0;
  const [cycle, setCycle] = useState<BillingCycle>(seat.billingCycle === 'YEARLY' && offersYearly ? 'YEARLY' : 'MONTHLY');
  const [sending, setSending] = useState(false);
  const [requestedAt, setRequestedAt] = useState<string | null>(seat.renewalRequestedAt);
  const { pay, paying } = useSeatCheckout();
  const canPay = seat.checkout.enabled;
  const due = cycle === 'YEARLY' ? yearlyAmount : monthlyAmount;

  const copy = COPY[(seat.status as keyof typeof COPY) ?? 'EXPIRED'] ?? COPY.EXPIRED;
  const saving = useMemo(() => {
    if (!offersYearly || monthlyAmount <= 0) return 0;
    return Math.round((1 - yearlyAmount / (monthlyAmount * 12)) * 100);
  }, [offersYearly, monthlyAmount, yearlyAmount]);

  useEffect(() => setRequestedAt(seat.renewalRequestedAt), [seat.renewalRequestedAt]);

  // Reopens the app on its own once a Super Admin extends or marks the seat paid.
  useEffect(() => {
    const id = window.setInterval(() => void refreshSeat(), POLL_MS);
    const onFocus = () => void refreshSeat();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshSeat]);

  const request = async () => {
    setSending(true);
    try {
      const res = await seatApi.requestRenewal(cycle);
      setRequestedAt(res.requestedAt);
      toast({
        tone: 'success',
        title: res.repeated ? 'Already requested today' : 'Renewal requested',
        description: 'Your administrator has been told. The app opens again the moment your seat is renewed.',
      });
    } catch {
      toast({ tone: 'error', title: 'Could not send the request', description: 'Please try again in a minute.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative isolate min-h-[calc(100vh-10rem)] overflow-hidden rounded-2xl">
      <BlurredPreview />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(248,250,252,0.35),rgba(248,250,252,0.8)_50%,#f8fafc)]" aria-hidden />

      <div className="relative z-10 flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-10">
        <motion.section
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[560px] rounded-2xl border border-border bg-white/95 p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] backdrop-blur sm:p-8"
          aria-labelledby="seat-locked-title"
        >
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-soft" aria-hidden />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Lock className="h-5 w-5" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">{copy.eyebrow}</p>
              <h2 id="seat-locked-title" className="mt-1 text-[22px] font-semibold tracking-tight text-ink">
                {copy.title}
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-secondary">
                {seat.status === 'CANCELLED' || !seat.endedAt ? copy.ended : `${copy.ended} ${formatDate(seat.endedAt)}`}.
                {' '}Your clients, holdings, transactions and reports are kept exactly as you left them. Renew to pick up
                where you left off.
              </p>
            </div>
          </div>

          <fieldset className="mt-6">
            <legend className="mb-2 text-[12px] font-semibold text-ink-secondary">Choose a plan</legend>
            <div className={cn('grid gap-3', offersYearly ? 'sm:grid-cols-2' : 'grid-cols-1')}>
              <PlanOption
                selected={cycle === 'MONTHLY'}
                onSelect={() => setCycle('MONTHLY')}
                label="Monthly"
                amount={price(monthlyAmount, currency)}
                per="per month"
              />
              {offersYearly && (
                <PlanOption
                  selected={cycle === 'YEARLY'}
                  onSelect={() => setCycle('YEARLY')}
                  label="Yearly"
                  amount={price(yearlyAmount, currency)}
                  per="per year"
                  tag={saving > 0 ? `Save ${saving}%` : undefined}
                />
              )}
            </div>
          </fieldset>

          {requestedAt && !canPay ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-success-soft bg-success-soft px-4 py-3 text-[13px] text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <div>
                <p className="font-medium">Renewal requested {formatDatetime(requestedAt)}</p>
                <p className="mt-0.5 text-ink-secondary">
                  Your administrator confirms the payment. This page opens by itself once they do.
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {canPay ? (
              <Button
                size="lg"
                onClick={() => pay(cycle)}
                loading={paying}
                leftIcon={<CreditCard className="h-4 w-4" />}
                className="w-full justify-center sm:w-auto"
              >
                Pay {price(due, currency)} and continue
              </Button>
            ) : (
              <Button onClick={request} loading={sending} leftIcon={<Send className="h-4 w-4" />}>
                {requestedAt ? 'Request again' : 'Request renewal'}
              </Button>
            )}
            <Link href="/settings">
              <Button variant="secondary" leftIcon={<Settings className="h-4 w-4" />}>
                Account settings
              </Button>
            </Link>
            <Button variant="ghost" onClick={onLogout} leftIcon={<LogOut className="h-4 w-4" />}>
              Sign out
            </Button>
          </div>

          {canPay && (
            <p className="mt-3 text-[12px] text-ink-tertiary">
              Card, UPI, netbanking or wallet, through Razorpay. Access opens the moment the payment goes through.
              {seat.checkout.testMode && (
                <span className="ml-1 rounded bg-warning-soft px-1.5 py-0.5 font-medium text-warning">Test mode</span>
              )}{' '}
              Paying another way?{' '}
              <button
                type="button"
                onClick={request}
                disabled={sending}
                className="font-medium text-brand underline-offset-2 hover:underline disabled:opacity-60"
              >
                {requestedAt ? `Asked ${formatDate(requestedAt)}. Ask again` : 'Ask your administrator'}
              </button>
            </p>
          )}

          <p className="mt-5 border-t border-border pt-4 text-[12px] text-ink-tertiary">
            Signed in as {profile?.email ?? 'this account'}.{' '}
            {canPay
              ? 'Paid time starts today, or when time you already have runs out.'
              : 'Access returns the moment your seat is renewed.'}
          </p>
        </motion.section>
      </div>
    </div>
  );
}

function PlanOption({
  selected,
  onSelect,
  label,
  amount,
  per,
  tag,
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
  amount: string;
  per: string;
  tag?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'relative rounded-xl border px-4 py-3 text-left transition-all',
        selected
          ? 'border-brand bg-brand-soft ring-2 ring-brand-soft'
          : 'border-border bg-white hover:border-ink-tertiary hover:bg-surface-2',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-ink">{label}</span>
        {tag && (
          <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">{tag}</span>
        )}
      </div>
      <p className="mt-1 text-[20px] font-semibold tracking-tight text-ink">{amount}</p>
      <p className="text-[12px] text-ink-tertiary">{per}</p>
    </button>
  );
}

/** A stand-in for the dashboard, blurred: the shape of the app without any of its data. */
function BlurredPreview() {
  return (
    <div className="pointer-events-none absolute inset-0 select-none p-2 blur-[6px]" aria-hidden>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-white p-4">
            <div className="h-3 w-20 rounded bg-surface-3" />
            <div className="mt-3 h-6 w-28 rounded bg-[#cbd5e1]" />
            <div className={cn('mt-2 h-3 w-14 rounded', i % 2 ? 'bg-danger-soft' : 'bg-success-soft')} />
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-white p-4 lg:col-span-2">
          <div className="h-3 w-32 rounded bg-surface-3" />
          <svg viewBox="0 0 400 140" className="mt-4 h-40 w-full" preserveAspectRatio="none">
            <path
              d="M0 120 C40 110 60 90 100 95 S160 60 200 70 S260 30 300 40 S360 15 400 20 L400 140 L0 140 Z"
              className="fill-brand-soft"
            />
            <path
              d="M0 120 C40 110 60 90 100 95 S160 60 200 70 S260 30 300 40 S360 15 400 20"
              className="fill-none stroke-brand"
              strokeWidth={3}
            />
          </svg>
        </div>
        <div className="rounded-xl border border-border bg-white p-4">
          <div className="h-3 w-24 rounded bg-surface-3" />
          <div className="mx-auto mt-5 h-36 w-36 rounded-full border-[18px] border-brand-soft border-r-success-soft border-t-warning-soft" />
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-border bg-white p-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border py-3 last:border-0">
            <div className="h-3 w-40 rounded bg-[#e2e8f0]" />
            <div className="h-3 flex-1 rounded bg-surface-3" />
            <div className="h-3 w-16 rounded bg-[#e2e8f0]" />
            <div className={cn('h-3 w-12 rounded', i % 3 ? 'bg-success-soft' : 'bg-danger-soft')} />
          </div>
        ))}
      </div>
    </div>
  );
}

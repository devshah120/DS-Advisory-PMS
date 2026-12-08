'use client';

import { useCallback, useState } from 'react';
import { AxiosError } from 'axios';
import { useToast } from '@/components/ui';
import { seatApi } from '@/lib/subscription.api';
import type { BillingCycle } from '@/types/subscription';
import { useSession } from './SessionContext';

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpayReply {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', cb: (r: { error?: { description?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

/** Razorpay's Checkout script, loaded once, on the first click that needs it. */
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = SCRIPT_SRC;
    tag.async = true;
    tag.onload = () => resolve();
    tag.onerror = () => {
      loading = null;
      tag.remove();
      reject(new Error('Razorpay could not be loaded. Check the connection and try again.'));
    };
    document.body.appendChild(tag);
  });
  return loading;
}

const messageOf = (err: unknown) =>
  (err instanceof AxiosError && (err.response?.data as { message?: string } | undefined)?.message) ||
  (err instanceof Error ? err.message : 'Please try again.');

/**
 * Pays for the signed-in manager's seat: an order from the API, Razorpay
 * Checkout over the page, then the API confirms with Razorpay and opens the
 * app. Nothing here grants access; the browser only relays Razorpay's reply.
 */
export function useSeatCheckout() {
  const { toast } = useToast();
  const { refreshSeat } = useSession();
  const [paying, setPaying] = useState(false);

  const pay = useCallback(
    async (cycle: BillingCycle) => {
      setPaying(true);
      try {
        const [order] = await Promise.all([seatApi.startCheckout(cycle), loadCheckout()]);
        if (!window.Razorpay) throw new Error('Razorpay could not be loaded.');

        await new Promise<void>((resolve) => {
          const checkout = new window.Razorpay!({
            key: order.keyId,
            order_id: order.orderId,
            amount: order.amount,
            currency: order.currency,
            name: 'Giriraj Global Consultants',
            description: order.description,
            prefill: order.prefill,
            theme: { color: '#2563eb' },
            modal: { ondismiss: () => resolve() },
            handler: async (reply: RazorpayReply) => {
              try {
                await seatApi.confirmCheckout({
                  orderId: reply.razorpay_order_id,
                  paymentId: reply.razorpay_payment_id,
                  signature: reply.razorpay_signature,
                });
                toast({ tone: 'success', title: 'Payment received', description: 'Your seat is active. Welcome back.' });
              } catch (err) {
                toast({ tone: 'error', title: 'Payment not confirmed yet', description: messageOf(err) });
              } finally {
                await refreshSeat();
                resolve();
              }
            },
          });
          // Razorpay shows the failure in its own window and lets them retry,
          // so this only notes it; the window stays open.
          checkout.on('payment.failed', (r) => {
            toast({ tone: 'error', title: 'Payment failed', description: r.error?.description || 'No money was taken.' });
          });
          checkout.open();
        });
      } catch (err) {
        toast({ tone: 'error', title: 'Could not start the payment', description: messageOf(err) });
      } finally {
        setPaying(false);
      }
    },
    [toast, refreshSeat],
  );

  return { pay, paying };
}

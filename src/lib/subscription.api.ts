import { apiClient } from './api';
import type {
  AppSettings,
  BillingCycle,
  MySeat,
  SeatCheckout,
  Subscriber,
  SubscriptionStatus,
  UpdateSettingsInput,
} from '@/types/subscription';

/** The signed-in login's own seat. Open to every login, including a locked one. */
export const seatApi = {
  async mine(): Promise<MySeat> {
    const res = await apiClient.getClient().get<MySeat>('/subscription/me');
    return res.data;
  },

  async startCheckout(cycle: BillingCycle): Promise<SeatCheckout> {
    const res = await apiClient.getClient().post<SeatCheckout>('/subscription/me/checkout', { cycle });
    return res.data;
  },

  async confirmCheckout(input: { orderId: string; paymentId: string; signature: string }): Promise<MySeat> {
    const res = await apiClient.getClient().post<MySeat>('/subscription/me/checkout/confirm', input);
    return res.data;
  },

  async requestRenewal(cycle: BillingCycle): Promise<{ requestedAt: string; emailed: boolean; repeated: boolean }> {
    const res = await apiClient.getClient().post('/subscription/me/renewal-request', { cycle });
    return res.data;
  },
};

/** Fired by the API client when a request is refused because the seat lapsed. */
export const SEAT_LAPSED_EVENT = 'atlas:seat-lapsed';

/**
 * Every route below is SUPER_ADMIN-only server-side. The UI hides the screen
 * from other roles, but that is tidiness — the API is the boundary.
 */
export const subscriptionApi = {
  async getSettings(): Promise<AppSettings> {
    const res = await apiClient.getClient().get<AppSettings>('/subscription/settings');
    return res.data;
  },

  async updateSettings(input: UpdateSettingsInput): Promise<AppSettings> {
    const res = await apiClient
      .getClient()
      .patch<AppSettings>('/subscription/settings', input);
    return res.data;
  },

  async listSubscribers(): Promise<Subscriber[]> {
    const res = await apiClient.getClient().get<Subscriber[]>('/subscription/subscribers');
    return res.data;
  },

  async updateSubscriber(
    id: string,
    input: { status?: SubscriptionStatus; extendDays?: number }
  ): Promise<void> {
    await apiClient.getClient().patch(`/subscription/subscribers/${id}`, input);
  },
};

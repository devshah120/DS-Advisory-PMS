import { apiClient } from './api';

export interface FxRate {
  from: string;
  to: string;
  /** Units of `to` per one `from`. */
  rate: number;
  /** The session the rate is from (YYYY-MM-DD); the Friday, for a weekend trade date. */
  rateDate: string;
  status: 'live' | 'close' | 'stale';
}

export const fxApi = {
  /** The rate on `date` (YYYY-MM-DD), or the live one without it. Throws when there is none. */
  async rate(from: string, to: string, date?: string): Promise<FxRate> {
    const res = await apiClient.getClient().get<FxRate>('/fx/rate', { params: { from, to, ...(date ? { date } : {}) } });
    return res.data;
  },
};

import { AxiosError } from 'axios';
import { apiClient } from './api';
import {
  AccountingMethod,
  Client,
  PaginatedResponse,
  RiskProfile,
  ClientStatus,
} from '@/types';
import type { Market } from './market-scope';

export interface CreateClientInput {
  name: string;
  broker: string;
  accountNumber: string;
  /** Optional contact email. Omit when blank — the API rejects "". */
  email?: string;
  /**
   * Login password for the client's own account. Required on create; on edit,
   * omit to leave the existing password unchanged (the API treats absent/blank
   * as "no change").
   */
  password?: string;
  benchmark: string;
  riskProfile: RiskProfile;
  /** Required: decides how this client's XIRR is computed. No safe default. */
  accountingMethod: AccountingMethod;
  /** Required: annual management fee as a percent (e.g. 2 for 2%). 0 is a valid "no fee". */
  feeRatePercent: number;
  /** Required: ISO date string. The mandate's actual start date, not when the record was created. */
  inceptionDate: string;
  /**
   * Which book the mandate belongs to. Omitted means the US book (the server's
   * default); the add-client form sends the currently-selected market so a
   * client created while viewing India lands in the Indian book. The currency
   * follows from this on the server unless one is named explicitly.
   */
  market?: Market;
  currency?: string;
  /**
   * The household this mandate joins, if any. Send null to detach it. The
   * family must be in the same book as the client — the API rejects a mismatch
   * rather than summing two currencies into one total.
   */
  familyId?: string | null;
  /**
   * The manager this mandate is assigned to — the "Assigned Manager" field.
   *
   * Honoured only for a Super Admin. A Portfolio Manager always owns what they
   * create and cannot reassign, so the API resolves the owner from the session
   * and ignores this value for them; sending it is harmless but pointless.
   * Null means UNASSIGNED (Super-Admin-visible only).
   */
  ownerId?: string | null;
  /** RM / Analyst logins who work this mandate. Advisor / Super Admin only. */
  assignedUserIds?: string[];
  status?: ClientStatus;
  cashBalance?: number;
  portfolioValue?: number;
  notes?: string;
}

export type UpdateClientInput = Partial<CreateClientInput>;

/** Field-level errors keyed by form field, plus a form-level message. */
export interface ApiFieldErrors {
  message: string;
  fields: Record<string, string>;
}

/**
 * Turn an API failure into a form-level message plus inline field errors.
 *
 * The backend's ValidationPipe emits a structured `errors` map keyed by
 * property name; prefer that. Fall back to the default `message` string[]
 * for any endpoint that hasn't been migrated.
 */
export function parseApiError(err: unknown): ApiFieldErrors {
  const fallback = { message: 'Something went wrong. Please try again.', fields: {} };
  if (!(err instanceof AxiosError)) return fallback;

  if (!err.response) {
    return { message: 'Cannot reach the server. Check your connection.', fields: {} };
  }

  const { status, data } = err.response;

  if (status === 401) {
    return { message: 'Your session expired. Please sign in again.', fields: {} };
  }

  // Preferred: structured field map from validationExceptionFactory.
  if (data?.errors && typeof data.errors === 'object') {
    return {
      message: 'Please correct the highlighted fields.',
      fields: data.errors as Record<string, string>,
    };
  }

  const raw = data?.message;

  // Conflict / not-found / any single-string error.
  if (typeof raw === 'string') return { message: raw, fields: {} };

  // Legacy: "accountNumber must be shorter than 64 characters"
  if (Array.isArray(raw)) {
    const fields: Record<string, string> = {};
    for (const line of raw as string[]) {
      const key = line.split(' ')[0];
      if (key && !fields[key]) fields[key] = line;
    }
    return {
      message: raw.length === 1 ? raw[0] : 'Please correct the highlighted fields.',
      fields,
    };
  }

  return fallback;
}

/** A client as a picker or a cash total needs it: nothing priced, so it answers at once. */
export type RosterClient = Pick<
  Client,
  'id' | 'name' | 'broker' | 'accountNumber' | 'market' | 'currency' | 'status' | 'cashBalance' | 'family'
>;

export const clientsApi = {
  /** Every client of the book, unpriced. Use `list` where a value or a return is shown. */
  async roster(market?: Market) {
    const res = await apiClient.getClient().get<RosterClient[]>('/clients/roster', { params: { market } });
    return res.data;
  },

  /** `market` narrows the list to one book; omit it to list every client. */
  async list(params?: { page?: number; limit?: number; market?: Market }) {
    const res = await apiClient
      .getClient()
      .get<PaginatedResponse<Client> | Client[]>('/clients', { params });
    // Tolerate both the paginated envelope and a bare array (mock mode).
    return Array.isArray(res.data) ? res.data : res.data.data;
  },

  async get(id: string) {
    const res = await apiClient.getClient().get<Client>(`/clients/${id}`);
    return res.data;
  },

  async create(input: CreateClientInput) {
    const res = await apiClient.getClient().post<Client>('/clients', input);
    return res.data;
  },

  async update(id: string, input: UpdateClientInput) {
    const res = await apiClient.getClient().patch<Client>(`/clients/${id}`, input);
    return res.data;
  },

  async remove(id: string) {
    await apiClient.getClient().delete(`/clients/${id}`);
  },
};

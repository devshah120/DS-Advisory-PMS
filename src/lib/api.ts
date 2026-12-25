import axios, { AxiosError, AxiosInstance } from 'axios';
import { AuthToken } from '@/types';
import { mockClients, mockHoldings, mockTransactions } from './mockData';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Run the whole app without the backend/database. Defaults to ON; set
// NEXT_PUBLIC_USE_MOCK="false" to talk to the real API instead.
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== 'false';

const genId = () => 'mock-' + Math.random().toString(36).slice(2, 10);

// Resolves an axios-style request from in-memory mock data. Returns a value
// for handled routes, or `undefined` to let the real request proceed.
function handleMock(config: any): any | undefined {
  const method = (config.method || 'get').toLowerCase();
  const url: string = (config.url || '').split('?')[0];
  const body =
    typeof config.data === 'string'
      ? safeParse(config.data)
      : config.data || {};

  const ok = (data: any, status = 200) => ({
    data,
    status,
    statusText: status === 201 ? 'Created' : 'OK',
    headers: {},
    config,
  });

  // Reject with a real AxiosError so response interceptors and `parseApiError`
  // see the same shape they'd get from the network.
  const err = (
    status: number,
    message: string | string[],
    errors?: Record<string, string>
  ) => {
    const response = {
      data: { statusCode: status, message, ...(errors ? { errors } : {}) },
      status,
      statusText: status === 409 ? 'Conflict' : status === 404 ? 'Not Found' : 'Bad Request',
      headers: {},
      config,
    };
    return {
      __mockError: new AxiosError(
        Array.isArray(message) ? message[0] : message,
        String(status),
        config,
        null,
        response as any
      ),
    };
  };

  // --- Auth ---
  // Authentication always hits the real backend so credentials are validated
  // against the database and a real JWT is issued — never a fake token, even
  // when the rest of the app runs on mock data.

  // --- Users / Settings ---
  // Profile, preferences, notifications and password all read and write the
  // signed-in user's own row, keyed off the JWT. A fixture would make saves look
  // like they persisted when nothing was written, so — like /auth — these always
  // fall through to the real backend.

  // --- Dashboard ---
  // Overview and market-overview both need live market data (holdings P&L,
  // Yahoo quotes), so — like /watchlist and /market/* — these fall through
  // to the real backend instead of a static fixture.

  // --- Clients ---
  if (url.endsWith('/clients') && method === 'get') {
    return ok(mockClients);
  }
  if (url.endsWith('/clients/roster') && method === 'get') {
    return ok(mockClients.filter((c) => !config.params?.market || c.market === config.params.market));
  }
  if (url.endsWith('/clients') && method === 'post') {
    // Mirror the backend's validation so mock mode exercises the same paths.
    const required: Record<string, string> = {
      name: 'Client name is required',
      broker: 'Broker is required',
      accountNumber: 'Account number is required',
      benchmark: 'Benchmark is required',
    };
    const fieldErrors: Record<string, string> = {};
    for (const [field, msg] of Object.entries(required)) {
      if (!String(body[field] ?? '').trim()) fieldErrors[field] = msg;
    }
    if (Object.keys(fieldErrors).length) {
      return err(400, Object.values(fieldErrors), fieldErrors);
    }

    const duplicate = mockClients.some(
      (c) => c.broker === body.broker && c.accountNumber === body.accountNumber
    );
    if (duplicate) {
      return err(
        409,
        `Account ${body.accountNumber} already exists for broker ${body.broker}`
      );
    }

    const client = {
      id: genId(),
      currency: 'USD',
      status: 'active',
      cashBalance: 0,
      portfolioValue: 0,
      xirr: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...body,
    };
    mockClients.push(client as any);
    return ok(client, 201);
  }

  if (/\/clients\/[^/]+$/.test(url) && method === 'patch') {
    const id = url.split('/').pop();
    const idx = mockClients.findIndex((c) => c.id === id);
    if (idx < 0) return err(404, `Client ${id} not found`);
    // Merge the patch onto the stored client and hand the whole record back, the
    // same shape the real PATCH returns — this is what the Set Cash modal reads
    // to refresh every cash figure after a balance edit.
    const updated = { ...mockClients[idx], ...body };
    mockClients[idx] = updated as any;
    return ok(updated);
  }

  if (/\/clients\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop();
    const idx = mockClients.findIndex((c) => c.id === id);
    if (idx < 0) return err(404, `Client ${id} not found`);
    mockClients.splice(idx, 1);
    return ok({ success: true, id });
  }

  // --- Holdings ---
  // Sample template: without xlsx on the client, mock mode serves a CSV with
  // the same columns the real .xlsx template uses. It still imports fine.
  if (url.endsWith('/holdings/import/template') && method === 'get') {
    const headers = [
      'clientId', 'ticker', 'quantity', 'averageCost', 'currentPrice',
      'company', 'sector', 'industry', 'country', 'exchange',
      'theme', 'targetWeight', 'notes',
    ];
    const example = [
      'client-1', 'AAPL', '100', '150', '175',
      'Apple Inc.', 'Technology', 'Consumer Electronics', 'United States', 'NASDAQ',
      '', '5', 'Optional free-text note',
    ];
    const csv = `${headers.join(',')}\n${example.join(',')}\n`;
    return ok(new Blob([csv], { type: 'text/csv' }));
  }

  // Bulk import: the backend parses the file; mock mode can't (no xlsx on the
  // client), so it reports that it's mocked rather than pretending to import.
  if (url.endsWith('/holdings/import') && method === 'post') {
    return ok({
      total: 0,
      imported: 0,
      failed: 0,
      results: [],
      mock: true,
    });
  }

  if (url.endsWith('/holdings') && method === 'get') {
    return ok(mockHoldings);
  }
  if (url.endsWith('/holdings') && method === 'post') {
    const qty = Number(body.quantity) || 0;
    const price = Number(body.currentPrice ?? body.averageCost) || 0;
    const holding = {
      id: genId(),
      marketValue: qty * price,
      unrealizedPnL: 0,
      realizedPnL: 0,
      allocationPercent: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...body,
      client: mockClients.find((c) => c.id === body.clientId),
    };
    mockHoldings.push(holding as any);
    return ok(holding);
  }

  // --- Transactions ---
  if (url.endsWith('/transactions') && method === 'get') {
    return ok(mockTransactions);
  }

  // --- Watchlist ---
  // Prices and MTD/QTD/YTD returns require live market data, so — like
  // /market/lookup — every /watchlist route falls through to the real
  // backend instead of a static fixture.

  return undefined; // not mocked -> hit the network
}

function safeParse(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

/** Where a Super Admin's own session waits while they act as a manager. */
const IMPERSONATION_KEY = 'atlas:impersonation';

export interface Impersonation {
  admin: { accessToken: string; refreshToken: string };
  target: { id: string; name: string; email: string };
  expiresAt: string;
  /** The page "Back to Super Admin" returns to. */
  returnTo: string;
}

class APIClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use((config) => {
      if (this.accessToken) {
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }

      // Resolve from in-memory mock data without ever hitting the network.
      if (USE_MOCK) {
        const mocked = handleMock(config);
        if (mocked !== undefined) {
          // Short-circuit axios via its adapter so no request is sent.
          config.adapter = () =>
            mocked.__mockError
              ? Promise.reject(mocked.__mockError)
              : Promise.resolve(mocked);
        }
      }

      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // A 401 from the sign-in routes means "those credentials were wrong",
        // not "this session expired". Refreshing here would be nonsense — and
        // with a stale token still in localStorage it would redirect away from
        // the login page mid-attempt, wiping the error the user needs to see.
        const isAuthAttempt = /\/auth\/(login|refresh)/.test(
          originalRequest?.url || ''
        );

        // The impersonation token ended (it lasts two hours and cannot be
        // refreshed): go back to being the Super Admin rather than to sign-in.
        if (error.response?.status === 401 && !isAuthAttempt && this.getImpersonation()) {
          window.location.href = this.stopImpersonation();
          return Promise.reject(error);
        }

        if (
          error.response?.status === 401 &&
          !originalRequest._retry &&
          !isAuthAttempt
        ) {
          originalRequest._retry = true;

          if (this.refreshToken) {
            try {
              const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken: this.refreshToken,
              });

              this.setTokens(response.data);
              originalRequest.headers.Authorization = `Bearer ${this.accessToken}`;
              return this.client(originalRequest);
            } catch (refreshError) {
              this.clearTokens();
              window.location.href = '/auth/login';
            }
          }
        }

        // The seat lapsed while the app was open. The shell swaps the page for
        // the renewal screen; the event name matches SEAT_LAPSED_EVENT in
        // subscription.api.ts (not imported, as that module imports this one).
        if (
          error.response?.status === 402 &&
          error.response?.data?.code === 'SEAT_LAPSED' &&
          typeof window !== 'undefined'
        ) {
          window.dispatchEvent(new Event('atlas:seat-lapsed'));
        }

        return Promise.reject(error);
      }
    );

    this.loadTokens();
  }

  private loadTokens() {
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('accessToken');
      this.refreshToken = localStorage.getItem('refreshToken');
    }
  }

  setTokens(tokens: AuthToken) {
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;

    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
      // A real sign-in or refresh is always the person themselves. An
      // impersonation token has no refresh token, so it never comes through here.
      localStorage.removeItem(IMPERSONATION_KEY);
    }
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;

    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem(IMPERSONATION_KEY);
    }
  }

  /** Who a Super Admin is acting as, or null when they are themselves. */
  getImpersonation(): Impersonation | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(IMPERSONATION_KEY);
      return raw ? (JSON.parse(raw) as Impersonation) : null;
    } catch {
      return null;
    }
  }

  /**
   * Swaps to a manager's token, keeping the Super Admin's own pair aside so
   * "Back to Super Admin" can restore it. The manager's token has no refresh
   * token; when it ends, the 401 handler returns to the admin.
   */
  startImpersonation(
    accessToken: string,
    target: Impersonation['target'],
    expiresAt: string,
    returnTo: string
  ) {
    if (this.getImpersonation()) throw new Error('Already impersonating. Go back to Super Admin first.');
    const record: Impersonation = {
      admin: { accessToken: this.accessToken ?? '', refreshToken: this.refreshToken ?? '' },
      target,
      expiresAt,
      returnTo,
    };
    localStorage.setItem(IMPERSONATION_KEY, JSON.stringify(record));
    this.accessToken = accessToken;
    this.refreshToken = null;
    localStorage.setItem('accessToken', accessToken);
    localStorage.removeItem('refreshToken');
  }

  /** Restores the Super Admin's own session. Returns where to go back to. */
  stopImpersonation(): string {
    const record = this.getImpersonation();
    if (!record) return '/dashboard';
    localStorage.removeItem(IMPERSONATION_KEY);
    this.setTokens({ ...record.admin, expiresIn: 0 });
    return record.returnTo || '/users';
  }

  getClient() {
    return this.client;
  }

  /**
   * The refresh token identifying this device. Sent to the sessions endpoints
   * so the server can mark which row is "this device" and spare it from
   * "sign out everywhere" — it never authorizes a request on its own.
   */
  getRefreshToken() {
    return this.refreshToken;
  }
}

export const apiClient = new APIClient();

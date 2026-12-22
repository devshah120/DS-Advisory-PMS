import { apiClient } from './api';

/** One line of the append-only audit trail, as GET /audit-logs returns it. */
export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  clientId: string | null;
  clientName: string | null;
  userId: string | null;
  userName: string;
  actorRole: string | null;
  impersonatorName: string | null;
  summary: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ipAddress: string | null;
}

export interface AuditPage {
  total: number;
  page: number;
  limit: number;
  items: AuditEntry[];
}

export interface AuditFilters {
  action?: string;
  clientId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const auditApi = {
  /** Advisor / Principal (their book) and Super Admin (the firm) only. */
  async list(filters: AuditFilters = {}) {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''));
    const res = await apiClient.getClient().get<AuditPage>('/audit-logs', { params });
    return res.data;
  },
};

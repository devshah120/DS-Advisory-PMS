'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, ShieldCheck, Lock, UserCheck } from 'lucide-react';
import {
  usersApi,
  type StaffUser,
  type CreateUserInput,
  type AdminUpdateUserInput,
} from '@/lib/users.api';
import { parseApiError } from '@/lib/clients.api';
import { apiClient } from '@/lib/api';
import { ROLE_LABELS, isSuperAdmin, type UserRole } from '@/types';
import { usePageHeading } from '@/components/layout/PageHeaderContext';
import {
  Card,
  Badge,
  Button,
  DataTable,
  Modal,
  Input,
  Select,
  EmptyState,
  Skeleton,
  useToast,
  type Column,
} from '@/components/ui';

const roleTone: Record<UserRole, 'brand' | 'info' | 'neutral'> = {
  super_admin: 'brand',
  admin: 'brand',
  portfolio_manager: 'info',
  research_analyst: 'neutral',
  viewer: 'neutral',
};

/** The two staff roles this screen hands out. Super Admin is provisioned by script. */
const STAFF_ROLE_OPTIONS: Array<{ value: UserRole; label: string; helper: string }> = [
  {
    value: 'portfolio_manager',
    label: ROLE_LABELS.portfolio_manager,
    helper: 'Every client in their own book, approvals and full exports. Holds a paid seat.',
  },
  {
    value: 'research_analyst',
    label: ROLE_LABELS.research_analyst,
    helper:
      'Only the clients their Advisor assigns to them. Cannot delete clients, approve, or export the full book. No seat of their own.',
  },
];

/** Blank new-user form. Advisor / Principal is the default role. */
const EMPTY_FORM = {
  principalId: '',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  organization: '',
  role: 'portfolio_manager' as UserRole,
  active: true,
  books: 'BOTH' as BookChoice,
};

type FormState = typeof EMPTY_FORM;

/** The Books dropdown: which of the firm's books this login may work in. */
type BookChoice = 'BOTH' | 'INDIA' | 'US';

const BOOK_OPTIONS: Array<{ value: BookChoice; label: string }> = [
  { value: 'BOTH', label: 'India and US books' },
  { value: 'INDIA', label: 'India book only' },
  { value: 'US', label: 'US book only' },
];

/** Only the two staff roles can be switched here; the Super Admin and client logins cannot. */
const roleEditable = (u: StaffUser) =>
  !u.isClientLogin && (u.role === 'portfolio_manager' || u.role === 'research_analyst');

const toMarkets = (b: BookChoice): Array<'INDIA' | 'US'> => (b === 'BOTH' ? ['INDIA', 'US'] : [b]);
const toChoice = (m: Array<'INDIA' | 'US'> | undefined): BookChoice =>
  !m || m.length !== 1 ? 'BOTH' : m[0];

export default function UsersPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  // null = still resolving the caller's own role; false = not permitted.
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [meId, setMeId] = useState<string | null>(null);

  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<StaffUser | null>(null);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);

  // Signs in as the manager without their password. The admin's own session is
  // kept aside by the API client; the full reload resets every cached view so
  // nothing of the admin's leaks into the manager's screens.
  const impersonate = useCallback(
    async (user: StaffUser) => {
      setImpersonatingId(user.id);
      try {
        const res = await usersApi.impersonate(user.id);
        apiClient.startImpersonation(
          res.accessToken,
          { id: user.id, name: `${user.firstName} ${user.lastName}`.trim(), email: user.email },
          res.expiresAt,
          '/users'
        );
        window.location.href = '/dashboard';
      } catch (err) {
        toast({ tone: 'error', title: 'Could not impersonate', description: parseApiError(err).message });
        setImpersonatingId(null);
      }
    },
    [toast]
  );

  const openCreate = useCallback(() => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setEditing(null);
    setCreating(true);
  }, []);

  usePageHeading({
    title: 'Users & Roles',
    subtitle: 'Advisors, their RMs, and the books they run',
    actions: allowed ? (
      <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
        Add user
      </Button>
    ) : null,
  });

  // The Advisors an RM can be put under: active Advisor logins.
  const principals = useMemo(
    () => users.filter((u) => u.role === 'portfolio_manager' && u.active),
    [users],
  );

  // The route is only linked in the sidebar for a Super Admin, but a URL can be
  // typed. The list request would 403 on its own; resolving the role first lets
  // us show an explanation instead of a failed-to-load error.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const me = await usersApi.getProfile();
      setMeId(me.id);

      if (!isSuperAdmin(me.role)) {
        setAllowed(false);
        return;
      }

      setAllowed(true);
      // This screen lists the firm's PORTFOLIO MANAGERS. The API returns every
      // staff row, so the two kinds that are not managers are dropped here:
      //
      //   · VIEWER — client-portal logins. They belong to their Client record
      //     and are created and deleted with it (see ClientsService), so they
      //     were only ever read-only rows here.
      //   · SUPER_ADMIN / ADMIN — administrators, not a book of business. The
      //     tier is provisioned by script and cannot be created or edited from
      //     this screen anyway.
      //
      // Filtered at load rather than in `columns` so every consumer of `users`
      // — the table, the search, the row count — agrees on one list.
      const staff = await usersApi.listUsers();
      setUsers(staff.filter((u) => u.role === 'portfolio_manager' || u.role === 'research_analyst'));
    } catch (err) {
      toast({ tone: 'error', title: parseApiError(err).message });
      setAllowed(false);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (user: StaffUser) => {
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      // Blank means "leave the password alone" — this field is a reset, and an
      // edit that doesn't touch it must not clear the user's existing login.
      password: '',
      organization: user.organization ?? '',
      role: user.role,
      active: user.active,
      books: toChoice(user.markets),
      principalId: user.principalId ?? '',
    });
    setFormErrors({});
    setCreating(false);
    setEditing(user);
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const setF = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setFormErrors((e) => (e[k as string] ? { ...e, [k as string]: '' } : e));
  };

  /** Mirrors the DTO rules so obvious mistakes never make a round trip. */
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      errs.email = 'Enter a valid email address';

    // Required when creating; optional when editing, where blank means unchanged.
    if (creating && form.password.length < 8)
      errs.password = 'Password must be at least 8 characters';
    else if (!creating && form.password && form.password.length < 8)
      errs.password = 'Password must be at least 8 characters';
    if (form.role === 'research_analyst' && !form.principalId)
      errs.principalId = 'Choose the Advisor / Principal this RM works under';

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (creating) {
        const payload: CreateUserInput = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
          ...(form.role === 'research_analyst' && { principalId: form.principalId }),
          active: form.active,
          markets: toMarkets(form.books),
          ...(form.organization.trim() && { organization: form.organization.trim() }),
        };
        const created = await usersApi.createUser(payload);
        setUsers((prev) => [created, ...prev]);
        toast({
          tone: 'success',
          title: `${created.firstName} ${created.lastName} added as ${created.roleLabel}`,
        });
      } else if (editing) {
        // Send only what actually changed, so an untouched field can never be
        // rewritten by a stale value sitting in the form.
        const patch: AdminUpdateUserInput = {};
        if (form.firstName.trim() !== editing.firstName)
          patch.firstName = form.firstName.trim();
        if (form.lastName.trim() !== editing.lastName)
          patch.lastName = form.lastName.trim();
        if (form.email.trim().toLowerCase() !== editing.email)
          patch.email = form.email.trim().toLowerCase();
        if (form.organization.trim() !== (editing.organization ?? ''))
          patch.organization = form.organization.trim();
        // Role moves only between the two staff roles, and never for the
        // Super Admin or a client-portal login (their field is read-only), so
        // a stale form value cannot demote one or promote the other.
        if (roleEditable(editing) && form.role !== editing.role) patch.role = form.role;
        if (form.role === 'research_analyst' && form.principalId !== (editing.principalId ?? ''))
          patch.principalId = form.principalId;
        if (form.active !== editing.active) patch.active = form.active;
        if (form.books !== toChoice(editing.markets)) patch.markets = toMarkets(form.books);
        if (form.password) patch.password = form.password;

        if (Object.keys(patch).length === 0) {
          closeForm();
          return;
        }

        const updated = await usersApi.adminUpdateUser(editing.id, patch);
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        toast({ tone: 'success', title: 'User updated' });
      }
      closeForm();
    } catch (err) {
      const { message, fields } = parseApiError(err);
      if (fields && Object.keys(fields).length) setFormErrors(fields);
      else toast({ tone: 'error', title: message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    try {
      await usersApi.deleteUser(target.id);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      toast({ tone: 'success', title: `${target.firstName} ${target.lastName} removed` });
    } catch (err) {
      toast({ tone: 'error', title: parseApiError(err).message });
    }
  };

  const columns: Column<StaffUser>[] = useMemo(
    () => [
      {
        key: 'name',
        header: 'Name',
        accessor: (u) => `${u.firstName} ${u.lastName}`,
        render: (u) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">
              {u.firstName} {u.lastName}
              {u.id === meId && (
                <span className="ml-2 text-[12px] font-normal text-ink-tertiary">You</span>
              )}
            </p>
            <p className="truncate text-[12.5px] text-ink-tertiary">{u.email}</p>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        accessor: (u) => u.roleLabel,
        render: (u) => (
          <div className="min-w-0">
            <Badge tone={roleTone[u.role] ?? 'neutral'}>{u.roleLabel}</Badge>
            {u.role === 'research_analyst' && (
              <p className="mt-1 truncate text-[12px] text-ink-tertiary">
                {u.principalName ? `Under ${u.principalName}` : 'No Advisor set'}
              </p>
            )}
          </div>
        ),
      },
      {
        key: 'books',
        header: 'Books',
        accessor: (u) => (toChoice(u.markets) === 'BOTH' ? 'India, US' : toChoice(u.markets) === 'INDIA' ? 'India' : 'US'),
        render: (u) => {
          const c = toChoice(u.markets);
          return (
            <div className="flex flex-wrap gap-1">
              {(c === 'BOTH' || c === 'INDIA') && <Badge tone="neutral">India</Badge>}
              {(c === 'BOTH' || c === 'US') && <Badge tone="neutral">US</Badge>}
            </div>
          );
        },
      },
      {
        key: 'organization',
        header: 'Organization',
        accessor: (u) => u.organization ?? '—',
      },
      {
        key: 'status',
        header: 'Status',
        accessor: (u) => (u.active ? 'Active' : 'Deactivated'),
        render: (u) => (
          <Badge tone={u.active ? 'success' : 'neutral'} dot>
            {u.active ? 'Active' : 'Deactivated'}
          </Badge>
        ),
      },
      {
        key: 'impersonate',
        header: 'Impersonate',
        meta: true,
        align: 'center',
        accessor: () => '',
        render: (u) =>
          u.active && !u.isClientLogin && u.id !== meId ? (
            <Button
              size="sm"
              onClick={() => impersonate(u)}
              loading={impersonatingId === u.id}
              disabled={!!impersonatingId && impersonatingId !== u.id}
              leftIcon={<UserCheck className="h-3.5 w-3.5" />}
              title={`Sign in as ${u.firstName} ${u.lastName} without their password`}
            >
              Impersonate
            </Button>
          ) : (
            <span className="text-[12.5px] text-ink-tertiary" title={u.active ? undefined : 'Deactivated logins cannot be used'}>
              —
            </span>
          ),
      },
      {
        key: 'actions',
        header: '',
        meta: true,
        align: 'right',
        accessor: () => '',
        render: (u) =>
          u.isClientLogin ? (
            // Owned by the Client record that created it; editing it here would
            // desynchronise the two, so this screen only displays it.
            <span
              className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-tertiary"
              title="Client portal login — manage it from the client record"
            >
              <Lock className="h-3.5 w-3.5" />
              Client login
            </span>
          ) : (
            <div className="flex items-center justify-end gap-1">
              <button
                onClick={() => openEdit(u)}
                title="Edit user"
                className="rounded-lg p-2 text-ink-tertiary transition-colors hover:bg-surface-3 hover:text-ink"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => setConfirmDelete(u)}
                disabled={u.id === meId}
                title={u.id === meId ? 'You cannot delete your own account' : 'Delete user'}
                className="rounded-lg p-2 text-ink-tertiary transition-colors hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-tertiary"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meId, impersonatingId, impersonate]
  );

  if (loading || allowed === null) {
    return (
      <Card>
        <Skeleton className="h-8 w-48" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (!allowed) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title="Super Admin access required"
          description="Only a Super Admin can manage portfolio manager logins."
          action={
            <Button variant="secondary" onClick={() => router.push('/dashboard')}>
              Back to Dashboard
            </Button>
          }
        />
      </Card>
    );
  }

  const formOpen = creating || editing !== null;

  return (
    <>
      <Card>
        <DataTable
          columns={columns}
          data={users}
          rowKey={(u) => u.id}
          searchPlaceholder="Search users…"
          searchKeys={(u) => `${u.firstName} ${u.lastName} ${u.email} ${u.roleLabel} ${u.principalName ?? ''}`}
          emptyTitle="No users yet"
          emptyDescription="Add an Advisor / Principal to get started."
        />
      </Card>

      <Modal
        isOpen={formOpen}
        onClose={closeForm}
        size="xl"
        title={creating ? 'Add user' : 'Edit account'}
        description={
          creating
            ? 'An Advisor starts with an empty book: assign mandates from the client form. An RM sees only the clients their Advisor assigns to them.'
            : 'Update this account’s details or access.'
        }
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {creating ? `Create ${ROLE_LABELS[form.role]}` : 'Save changes'}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Input
            label="First Name"
            value={form.firstName}
            error={formErrors.firstName || undefined}
            onChange={(e) => setF('firstName', e.target.value)}
          />
          <Input
            label="Last Name"
            value={form.lastName}
            error={formErrors.lastName || undefined}
            onChange={(e) => setF('lastName', e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            error={formErrors.email || undefined}
            onChange={(e) => setF('email', e.target.value)}
          />
          <Input
            label="Organization"
            value={form.organization}
            error={formErrors.organization || undefined}
            onChange={(e) => setF('organization', e.target.value)}
          />
          <Input
            label={creating ? 'Password' : 'Reset password'}
            type="password"
            autoComplete="new-password"
            value={form.password}
            error={formErrors.password || undefined}
            helper={
              creating
                ? 'At least 8 characters.'
                : 'Leave blank to keep the current password.'
            }
            onChange={(e) => setF('password', e.target.value)}
          />
          {/*
            Role is fixed, not chosen. This screen creates Portfolio Managers and
            nothing else, so a selector would only offer ways to get it wrong —
            `form.role` stays 'portfolio_manager' from EMPTY_FORM and is sent as
            such. Read-only rather than hidden so an EDIT still shows the truth:
            the list also contains client-portal logins (Viewer) and the Super
            Admin, and a blank space there would read as "no role".

            Super Admin remains unassignable from any UI — the API's
            ASSIGNABLE_ROLES check rejects it regardless of what is posted.
          */}
          {editing && !roleEditable(editing) ? (
            <Input
              label="Role"
              value={editing.roleLabel}
              readOnly
              disabled
              helper={
                editing.isClientLogin
                  ? 'A client login is managed from its client record.'
                  : 'The Super Admin role is provisioned by script, not here.'
              }
            />
          ) : (
            <Select
              label="Role"
              value={form.role}
              onChange={(e) => setF('role', e.target.value as UserRole)}
              helper={STAFF_ROLE_OPTIONS.find((o) => o.value === form.role)?.helper}
            >
              {STAFF_ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
          {form.role === 'research_analyst' && (!editing || roleEditable(editing)) && (
            <Select
              label="Advisor / Principal"
              value={form.principalId}
              onChange={(e) => setF('principalId', e.target.value)}
              error={formErrors.principalId || undefined}
              helper="The Advisor whose clients this RM works. Their access follows that Advisor's seat."
            >
              <option value="">Choose an Advisor…</option>
              {principals
                .filter((p) => p.id !== editing?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                    {p.organization ? ` · ${p.organization}` : ''}
                  </option>
                ))}
            </Select>
          )}

          <Select
            label="Books"
            value={form.books}
            onChange={(e) => setF('books', e.target.value as BookChoice)}
            error={formErrors.markets || undefined}
            helper={
              form.books === 'BOTH'
                ? 'They can switch between the India and US books.'
                : `They only see the ${form.books === 'INDIA' ? 'India' : 'US'} book, and only its clients can be assigned to them.`
            }
          >
            {BOOK_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>

          <div className="md:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-border p-3.5 transition-colors hover:bg-surface-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setF('active', e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-brand focus:ring-brand/25"
              />
              <span className="min-w-0">
                <span className="block text-[13.5px] font-medium text-ink">
                  Account active
                </span>
                <span className="block text-[12.5px] text-ink-tertiary">
                  Deactivating signs the user out and blocks them from signing in
                  again, without deleting their history.
                </span>
              </span>
            </label>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        size="sm"
        title="Delete user"
        description={
          confirmDelete
            ? `${confirmDelete.firstName} ${confirmDelete.lastName} will lose access immediately. This cannot be undone.`
            : undefined
        }
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete user
            </Button>
          </div>
        }
      >
        <p className="text-[13.5px] text-ink-secondary">
          Consider deactivating the account instead — it revokes access just as
          quickly but keeps the record intact.
        </p>
      </Modal>
    </>
  );
}

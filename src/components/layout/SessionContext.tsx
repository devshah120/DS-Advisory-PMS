'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usersApi, type UserProfile } from '@/lib/users.api';
import { SEAT_LAPSED_EVENT, seatApi } from '@/lib/subscription.api';
import type { MySeat } from '@/types/subscription';
import { ROLE_PERMISSIONS, isSuperAdmin, type Permission, type UserRole } from '@/types';

/**
 * The signed-in user, fetched once for the whole shell.
 *
 * Both the Header (avatar, initials) and the Sidebar (which nav items to show)
 * need the profile, and the Sidebar needs the role specifically to decide
 * whether the Users item appears. Holding it here keeps that to one request
 * instead of one per consumer, and keeps the two in agreement.
 *
 * Hiding a nav item is presentation only — every restricted route is enforced
 * by the API and re-checked by the page itself.
 */
interface SessionValue {
  profile: UserProfile | null;
  role: UserRole | null;
  /** False until the first fetch settles, so consumers can avoid flicker. */
  ready: boolean;
  isSuperAdmin: boolean;
  /** The login's own seat. Null until fetched, or when the fetch failed. */
  seat: MySeat | null;
  /** True when the API refuses this login until its seat is renewed. */
  locked: boolean;
  /** Whether this login holds a permission (see types ROLE_PERMISSIONS). False until loaded. */
  can: (permission: Permission) => boolean;
  refresh: () => Promise<void>;
  refreshSeat: () => Promise<void>;
}

const SessionContext = createContext<SessionValue>({
  profile: null,
  role: null,
  ready: false,
  isSuperAdmin: false,
  seat: null,
  locked: false,
  can: () => false,
  refresh: async () => {},
  refreshSeat: async () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [seat, setSeat] = useState<MySeat | null>(null);

  // A failed read keeps the last answer: a network blip must neither lock an
  // open app nor open a locked one. The API enforces the lock regardless.
  const refreshSeat = useCallback(async () => {
    try {
      setSeat(await seatApi.mine());
    } catch {
      // Kept as it was.
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [p] = await Promise.all([usersApi.getProfile(), refreshSeat()]);
      setProfile(p);
    } catch {
      // Left null: the shell still renders, the avatar falls back to a
      // placeholder, and role-gated items simply stay hidden. A toast here
      // would fire on every page that mounts the shell.
      setProfile(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // A request refused mid-session means the seat lapsed while the app was open.
  useEffect(() => {
    const onLapsed = () => void refreshSeat();
    window.addEventListener(SEAT_LAPSED_EVENT, onLapsed);
    return () => window.removeEventListener(SEAT_LAPSED_EVENT, onLapsed);
  }, [refreshSeat]);

  const value = useMemo<SessionValue>(
    () => ({
      profile,
      role: profile?.role ?? null,
      ready,
      isSuperAdmin: isSuperAdmin(profile?.role),
      seat,
      locked: !!seat?.locked,
      can: (permission: Permission) => {
        const list = profile?.permissions ?? (profile?.role ? ROLE_PERMISSIONS[profile.role] : []);
        return !!list?.includes(permission);
      },
      refresh,
      refreshSeat,
    }),
    [profile, ready, refresh, seat, refreshSeat]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

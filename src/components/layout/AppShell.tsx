'use client';

import { ReactNode, useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { apiClient } from '@/lib/api';
import Sidebar from './Sidebar';
import Header from './Header';
import { CommandPalette } from './CommandPalette';
import { PageHeaderProvider, usePageHeader } from './PageHeaderContext';
import { MarketProvider, useMarket } from './MarketContext';
import { GlobalBookPrompt } from './GlobalBookPrompt';
import { isBookOnlyRoute } from '@/lib/market-scope';
import { isClientLoginPath } from '@/lib/navigation';
import { SessionProvider, useSession } from './SessionContext';
import { SeatLockedScreen } from './SeatLockedScreen';
import { SeatEndingBanner } from './SeatEndingBanner';
import { ImpersonationBar, backToSuperAdmin } from './ImpersonationBar';

import { AssetScopeProvider } from './AssetScopeContext';
/**
 * The persistent application chrome: sidebar, header, command palette.
 *
 * Rendered once by the (app) route-group layout and kept mounted across
 * navigation, so the Header no longer refetches the profile and client list on
 * every menu click. Pages declare their own heading with `usePageHeading`
 * instead of wrapping themselves in this component.
 */
export default function AppShell({
  children,
  requireAuth = true,
}: {
  children: ReactNode;
  requireAuth?: boolean;
}) {
  // MarketProvider sits outside PageHeaderProvider so the selected book is in
  // scope for the Header (which renders the selector) and for every page at
  // once — the selection has to outlive navigation between them.
  // SessionProvider is outermost: the signed-in user's role decides which nav
  // items the Sidebar renders, and both it and the Header read the same profile.
  return (
    <SessionProvider>
      <MarketProvider>
        <AssetScopeProvider>
          <PageHeaderProvider>
            <AppShellInner requireAuth={requireAuth}>{children}</AppShellInner>
          </PageHeaderProvider>
        </AssetScopeProvider>
      </MarketProvider>
    </SessionProvider>
  );
}

function AppShellInner({
  children,
  requireAuth,
}: {
  children: ReactNode;
  requireAuth: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // `title`/`subtitle` come from state so a change re-renders the shell;
  // `actions` is read live so the buttons always hold the page's current
  // handlers rather than the ones captured when the heading last changed.
  const { title, subtitle, ref: headingRef } = usePageHeader();
  const actions = headingRef.current.actions;
  const { seat, ready: sessionReady, role } = useSession();
  // Client (Read-Only) logins see their household's dashboard and reports and
  // nothing else; a typed or bookmarked staff URL lands them back home.
  useEffect(() => {
    if (sessionReady && role === 'viewer' && !isClientLoginPath(pathname)) router.replace('/dashboard');
  }, [sessionReady, role, pathname, router]);
  // A lapsed seat sees the renewal screen in place of every page except its
  // own account settings. The API refuses those pages' data anyway.
  const seatLocked = !!seat?.locked && !pathname.startsWith('/settings');
  // A one-book page while Global is on asks for a book rather than loading one.
  const { isGlobal } = useMarket();
  const globalBlocked = isGlobal && isBookOnlyRoute(pathname);
  const [ready, setReady] = useState(!requireAuth);
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  // Picking a page from the mobile drawer navigates; the drawer should not
  // still be covering the page that just loaded.
  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!requireAuth) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      router.replace('/auth/login');
      return;
    }
    setReady(true);
  }, [requireAuth, router]);

  // ⌘K / Ctrl+K command palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Restore collapse preference.
  // The 'atlas:' prefix is a leftover from the interim product name, kept on
  // purpose — it is already written into users' browsers, and renaming it would
  // reset everyone's sidebar. Never displayed.
  useEffect(() => {
    const saved = localStorage.getItem('atlas:sidebar-collapsed');
    if (saved) setCollapsed(saved === '1');
  }, []);

  const toggleCollapse = () => {
    setCollapsed((c) => {
      localStorage.setItem('atlas:sidebar-collapsed', c ? '0' : '1');
      return !c;
    });
  };

  const handleLogout = async () => {
    // While acting as a manager, "Sign out" means leave their account, not
    // end the Super Admin's own session.
    if (apiClient.getImpersonation()) {
      backToSuperAdmin();
      return;
    }
    // Drop the server-side session first, so this device stops appearing under
    // Settings > Security > Active Sessions. Best-effort: if the call fails we
    // still sign out locally rather than trapping the user in the app.
    const refreshToken = apiClient.getRefreshToken();
    if (refreshToken) {
      try {
        await apiClient.getClient().post('/auth/logout', { refreshToken });
      } catch {
        // Ignore — clearing the tokens below is what the user asked for.
      }
    }

    apiClient.clearTokens();
    router.push('/auth/login');
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-brand" />
          <p className="text-[13px] text-ink-tertiary">Loading Giriraj Global Consultants…</p>
        </div>
      </div>
    );
  }

  return (
    <>
    <ImpersonationBar />
    <div className="flex min-h-screen w-full bg-app">
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapse}
        mobileOpen={mobileNavOpen}
        onMobileClose={closeMobileNav}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenCommand={() => setCmdOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onLogout={handleLogout}
        />

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
            {seat && !seat.locked && <SeatEndingBanner seat={seat} />}
            {/* Pages wait for the seat to be known, so a locked login never
                fires their requests only to have every one refused. */}
            {!sessionReady ? (
              <div className="flex min-h-[40vh] items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-brand" />
              </div>
            ) : seatLocked && seat ? (
              <SeatLockedScreen seat={seat} />
            ) : globalBlocked ? (
              <GlobalBookPrompt />
            ) : (
            <>
            {(title || actions) && (
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7 sm:gap-4">
                <div className="min-w-0">
                  {title && (
                    <h1 className="text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">{title}</h1>
                  )}
                  {subtitle && (
                    <p className="mt-1 text-[13px] text-ink-secondary sm:text-[14px]">{subtitle}</p>
                  )}
                </div>
                {actions && <div className="flex flex-wrap items-center gap-2 sm:gap-3">{actions}</div>}
              </div>
            )}
            {/* Keyed on the route so the enter animation replays per page — it
                used to come free with the remount this layout now avoids. */}
            <motion.div
              key={pathname}
              className="min-w-0"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
            </>
            )}
          </div>
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
    </>
  );
}

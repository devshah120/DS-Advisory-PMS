'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  Plus,
  Check,
  CircleDollarSign,
  TrendingUp,
  CalendarClock,
  UserPlus,
  Settings,
  LogOut,
  Menu,
  Globe2,
} from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { FlagIcon } from '@/components/ui/FlagIcon';
import { type UserProfile } from '@/lib/users.api';
import { useSession } from './SessionContext';
import { useImpersonation } from './ImpersonationBar';
import { cn } from '@/lib/utils';
import { useMarket } from './MarketContext';
import { BASE_CURRENCIES, MARKET_META, type BaseCurrency } from '@/lib/market-scope';

const BASE_LABEL: Record<BaseCurrency, string> = {
  INR: 'Global · Base INR',
  USD: 'Global · Base USD',
};

interface HeaderProps {
  onOpenCommand: () => void;
  /** Opens the sidebar drawer — the only way to the nav below `lg`. */
  onOpenMobileNav: () => void;
  onLogout: () => void;
}

const crumbLabels: Record<string, string> = {
  dashboard: 'Dashboard',
  holdings: 'Holdings & Allocations',
  clients: 'Clients',
  add: 'New',
  symbols: 'Symbols',
  auth: 'Account',
  // The route is still /users; only what it is called changed.
  users: 'Portfolio Managers',
  'market-scanner': 'Market Scanner',
  reconciliation: 'Reconcile Holdings',
  zerodha: 'Broker API Sync',
};

/**
 * Avatar initials for the signed-in user — "Dev Shah" becomes "DS".
 *
 * Falls back to the email's first letter for accounts whose names haven't been
 * filled in, and to a neutral dash while the profile is still loading, so the
 * avatar never briefly displays someone else's initials.
 */
function initials(profile: UserProfile | null) {
  if (!profile) return '—';

  const letters = [profile.firstName, profile.lastName]
    .map((part) => part?.trim()?.[0] ?? '')
    .join('');

  return (letters || profile.email?.[0] || '?').toUpperCase();
}

const notifications = [
  { icon: TrendingUp, tone: 'text-success', title: 'NVDA up 4.2% today', time: '12m ago' },
  { icon: CircleDollarSign, tone: 'text-brand', title: 'Dividend credited — $3,200', time: '1h ago' },
  { icon: CalendarClock, tone: 'text-warning', title: 'Quarterly review due Friday', time: '3h ago' },
];

export default function Header({ onOpenCommand, onOpenMobileNav, onLogout }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const impersonating = !!useImpersonation();
  const { market, meta, setMarket, allowedMarkets, isGlobal, baseCurrency, canUseGlobal, setGlobal } = useMarket();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close on any press outside the panel. A full-screen fixed backdrop can't do
  // this from in here: the header's backdrop-filter makes it the containing
  // block for fixed children, so such a backdrop only ever covered the header.
  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [notifOpen]);
  // Shared with the Sidebar via SessionProvider, so the profile is fetched once
  // for the shell rather than once per consumer. A failed load leaves this null
  // and the avatar falls back to a neutral placeholder.
  const { profile } = useSession();

  const segments = pathname.split('/').filter(Boolean);
  const crumbFor = (seg: string) => crumbLabels[seg] ?? seg.charAt(0).toUpperCase() + seg.slice(1);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-border glass px-2 sm:h-16 sm:gap-3 sm:px-6 md:gap-4">
      {/* Mobile nav toggle — the sidebar is a drawer below lg. */}
      <button
        onClick={onOpenMobileNav}
        aria-label="Open menu"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-ink-secondary transition-colors hover:bg-surface-3 hover:text-ink lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Small screens get only the current page; the full trail would wrap
          the firm name across three lines and push the controls off-screen. */}
      <p className="ml-1 min-w-0 truncate text-[14px] font-semibold text-ink md:hidden">
        {segments.length ? crumbFor(segments[segments.length - 1]) : 'Dashboard'}
      </p>

      {/* Breadcrumbs */}
      <nav className="hidden min-w-0 items-center gap-1.5 text-[13px] md:flex">
        <Link href="/dashboard" className="font-medium text-ink-tertiary hover:text-ink">
          <span className="hidden lg:inline">Giriraj Global Consultants</span>
          <span className="lg:hidden">GGC</span>
        </Link>
        {segments.map((seg, i) => {
          const last = i === segments.length - 1;
          return (
            <span key={i} className="flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-ink-tertiary" />
              <span
                className={cn(
                  'truncate',
                  last ? 'font-semibold text-ink' : 'font-medium text-ink-tertiary'
                )}
              >
                {crumbFor(seg)}
              </span>
            </span>
          );
        })}
      </nav>

      <div className="flex-1" />

      {/* Search on small screens — the palette is also the quickest way to a
          client or symbol when there is no room for the full search field. */}
      <button
        onClick={onOpenCommand}
        aria-label="Search"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-ink-secondary transition-colors hover:bg-surface-3 hover:text-ink md:hidden"
      >
        <Search className="h-[18px] w-[18px]" />
      </button>

      {/* Global search trigger */}
      <button
        onClick={onOpenCommand}
        className="hidden h-9 items-center gap-2 rounded-[10px] border border-border bg-surface-2 px-3 text-[13px] text-ink-tertiary transition-colors hover:border-border-strong hover:text-ink-secondary md:flex"
      >
        <Search className="h-4 w-4" />
        <span>Search…</span>
        <kbd className="ml-2 rounded-[6px] border border-border bg-white px-1.5 py-0.5 text-2xs font-medium text-ink-tertiary">
          ⌘K
        </kbd>
      </button>

      {/* Country / book selector — scopes every figure in the app to one market.
          A login limited to one book sees which one, with nothing to switch. */}
      {allowedMarkets.length === 1 ? (
        <span
          className="flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-white px-2 text-[13px] font-medium text-ink sm:gap-2 sm:px-3"
          title={`Your login works in the ${meta.label} book (${meta.currency})`}
        >
          <FlagIcon market={market} />
          <span className="hidden sm:inline">{meta.shortLabel}</span>
        </span>
      ) : (
      <Dropdown
        width={232}
        items={[
          ...allowedMarkets.map((code) => {
            const m = MARKET_META[code];
            return {
              label: (
                <span className="flex items-center gap-2.5">
                  <FlagIcon market={code} />
                  {m.label} ({m.currency})
                </span>
              ),
              icon:
                !isGlobal && code === market ? (
                  <Check className="h-4 w-4 text-brand" />
                ) : (
                  <span className="h-4 w-4" />
                ),
              onClick: () => setMarket(code),
            };
          }),
          // Both books at once, converted at the USD/INR spot rate. Dashboard,
          // Holdings and Performance consolidate; other pages ask for a book.
          ...(canUseGlobal
            ? [
                { label: '', divider: true },
                ...BASE_CURRENCIES.map((base) => ({
                  label: (
                    <span className="flex items-center gap-2.5">
                      <Globe2 className="h-4 w-4 text-brand" />
                      {BASE_LABEL[base]}
                    </span>
                  ),
                  icon:
                    isGlobal && baseCurrency === base ? (
                      <Check className="h-4 w-4 text-brand" />
                    ) : (
                      <span className="h-4 w-4" />
                    ),
                  onClick: () => setGlobal(base),
                })),
              ]
            : []),
        ]}
        trigger={
          <button
            className="flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-white px-2 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2 sm:gap-2 sm:px-3"
            title={
              isGlobal
                ? `Global Consolidated: both books in ${baseCurrency} at the USD/INR spot rate`
                : `Showing the ${meta.label} book (${meta.currency})`
            }
          >
            {isGlobal ? <Globe2 className="h-4 w-4 text-brand" /> : <FlagIcon market={market} />}
            <span className="hidden sm:inline">{isGlobal ? `Global (${baseCurrency})` : meta.shortLabel}</span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-ink-tertiary sm:block" />
          </button>
        }
      />
      )}

      {/* Quick action */}
      <Dropdown
        width={210}
        items={[
          { label: 'Add Client', icon: <UserPlus className="h-4 w-4" />, onClick: () => router.push('/clients/add') },
          { label: 'Add Holding', icon: <Plus className="h-4 w-4" />, onClick: () => router.push('/symbols/add') },
        ]}
        trigger={
          <button className="flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-brand px-2.5 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-brand-hover">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New</span>
          </button>
        }
      />

      {/* Notifications */}
      <div ref={notifRef} className="relative">
        <button
          onClick={() => setNotifOpen((v) => !v)}
          className="relative flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-secondary transition-colors hover:bg-surface-3 hover:text-ink"
        >
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-white" />
        </button>
        <AnimatePresence>
          {notifOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-[14px] border border-border bg-white shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-sm font-semibold text-ink">Notifications</p>
                <span className="chip bg-brand-soft text-brand">3 new</span>
              </div>
              <div className="divide-y divide-border">
                {notifications.map((n, i) => {
                  const Icon = n.icon;
                  return (
                    <div key={i} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2">
                      <span className={cn('mt-0.5', n.tone)}>
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-ink">{n.title}</p>
                        <p className="text-xs text-ink-tertiary">{n.time}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <button className="w-full border-t border-border py-2.5 text-[13px] font-medium text-brand transition-colors hover:bg-surface-2">
                View all activity
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Profile */}
      <Dropdown
        width={220}
        items={[
          {
            label: 'Profile settings',
            icon: <Settings className="h-4 w-4" />,
            onClick: () => router.push('/settings'),
          },
          { divider: true, label: '' },
          impersonating
            ? { label: 'Back to Super Admin', icon: <LogOut className="h-4 w-4" />, onClick: onLogout }
            : { label: 'Sign out', icon: <LogOut className="h-4 w-4" />, tone: 'danger', onClick: onLogout },
        ]}
        trigger={
          <button
            className="flex items-center gap-2 rounded-[10px] p-1 pr-1.5 transition-colors hover:bg-surface-3"
            title={profile ? `${profile.firstName} ${profile.lastName}` : undefined}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-active text-[13px] font-semibold text-white">
              {initials(profile)}
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-ink-tertiary sm:block" />
          </button>
        }
      />
    </header>
  );
}

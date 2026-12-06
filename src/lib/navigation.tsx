import {
  LayoutDashboard,
  Briefcase,
  Users,
  UserCog,
  ArrowLeftRight,
  LineChart,
  Eye,
  ListChecks,
  CalendarClock,
  FileText,
  Settings,
  Gauge,
  Newspaper,
  Radar,
  CreditCard,
  ClipboardCheck,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import { isSuperAdmin, type UserRole } from '@/types';

// Client-portal logins are role `viewer` (see users/page.tsx). They land on
// their own book already, so a screen for managing every client in the firm
// has nothing for them to do there.
const isNotClientLogin = (role: UserRole | null | undefined) => role !== 'viewer';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /**
   * When set, the item is shown only if this returns true for the signed-in
   * user's role. Purely presentational — the API enforces the same rule, so a
   * hidden item is a tidier UI, never the security boundary.
   */
  visible?: (role: UserRole | null | undefined) => boolean;
  /** Pages opened from this one that have no sidebar row; it stays highlighted on them. */
  childPaths?: string[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Holdings', href: '/holdings', icon: Briefcase, childPaths: ['/reconciliation', '/zerodha'] },
    ],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Clients', href: '/clients', icon: Users, visible: isNotClientLogin },
      { label: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
      // Route stays /users — renaming the path would break bookmarks and the
      // API's own /users endpoints for no gain. Only the label changed.
      { label: 'Portfolio Managers', href: '/users', icon: UserCog, visible: isSuperAdmin },
      // What managers pay the firm for their seat — trial length, plan prices
      // and the Razorpay keys. Sits next to Portfolio Managers because it
      // governs those same logins. Super Admin only, matching the API.
      { label: 'Subscription', href: '/subscription', icon: CreditCard, visible: isSuperAdmin },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Watchlist', href: '/watchlist', icon: Eye },
      // Generated from a client's book rather than typed in; a client login has
      // only its own book, which Holdings already shows.
      { label: 'Client Watchlist', href: '/watchlist/portfolio', icon: ListChecks, visible: isNotClientLogin },
      { label: 'Event Center', href: '/events', icon: CalendarClock },
      { label: 'News Center', href: '/news', icon: Newspaper },
      { label: 'Market Scanner', href: '/market-scanner', icon: Radar },
      { label: 'Fundamentals', href: '/fundamentals', icon: Gauge },
      { label: 'Performance', href: '/performance', icon: LineChart },
      { label: 'Reports', href: '/reports', icon: FileText },
    ],
  },
];

export const settingsItem: NavItem = {
  label: 'Settings',
  href: '/settings',
  icon: Settings,
};

/**
 * Opened from buttons on the Holdings page rather than the sidebar, and still
 * searchable. Staff-only, like the API behind them: both end in booking trades,
 * which a client login must not do to its own book.
 */
const holdingsTools: NavItem[] = [
  { label: 'Reconcile Holdings', href: '/reconciliation', icon: ClipboardCheck, visible: isNotClientLogin },
  { label: 'Broker API Sync (Zerodha)', href: '/zerodha', icon: RefreshCw, visible: isNotClientLogin },
];

/** Flat list for command palette / search. */
export const allNavItems: NavItem[] = [
  ...navSections.flatMap((s) => s.items),
  ...holdingsTools,
  settingsItem,
];

/** Drops the items this role isn't meant to see. */
export const visibleFor = (
  items: NavItem[],
  role: UserRole | null | undefined
): NavItem[] => items.filter((i) => !i.visible || i.visible(role));

/** Sections with their hidden items removed, and any section left empty dropped. */
export const navSectionsFor = (role: UserRole | null | undefined): NavSection[] =>
  navSections
    .map((s) => ({ ...s, items: visibleFor(s.items, role) }))
    .filter((s) => s.items.length > 0);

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
  FileUp,
  History,
  Settings,
  Newspaper,
  Radar,
  CreditCard,
  ClipboardCheck,
  RefreshCw,
  ScrollText,
  Split,
  type LucideIcon,
} from 'lucide-react';
import { isSuperAdmin, type UserRole } from '@/types';

// Client-portal logins are role `viewer`: Client (Read-Only). They see their
// own household's dashboard and download its reports, nothing else, so every
// screen beyond those is staff-only.
const isNotClientLogin = (role: UserRole | null | undefined) => role !== 'viewer';

/**
 * Where a client login may go. Anything else redirects to the dashboard (see
 * the app layout); the API refuses their writes regardless.
 */
export const CLIENT_LOGIN_PATHS = ['/dashboard', '/holdings', '/performance', '/reports', '/settings'];
export const isClientLoginPath = (pathname: string) =>
  CLIENT_LOGIN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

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
      { label: 'Holdings', href: '/holdings', icon: Briefcase, childPaths: ['/imports', '/imports/history', '/reconciliation', '/zerodha'] },
    ],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Clients', href: '/clients', icon: Users, visible: isNotClientLogin },
      { label: 'Transactions', href: '/transactions', icon: ArrowLeftRight, visible: isNotClientLogin },
      // Route stays /users — renaming the path would break bookmarks and the
      // API's own /users endpoints for no gain. Only the label changed.
      { label: 'Users & Roles', href: '/users', icon: UserCog, visible: isSuperAdmin },
      // Who changed a price, a trade or a client, and when. Super Admin only
      // (user decision 2026-12-22), matching the API.
      { label: 'Audit Trail', href: '/audit', icon: ScrollText, visible: isSuperAdmin },
      // What managers pay the firm for their seat — trial length, plan prices
      // and the Razorpay keys. Sits next to Portfolio Managers because it
      // governs those same logins. Super Admin only, matching the API.
      { label: 'Subscription', href: '/subscription', icon: CreditCard, visible: isSuperAdmin },
    ],
  },
  {
    title: 'Insights',
    items: [
      { label: 'Watchlist', href: '/watchlist', icon: Eye, visible: isNotClientLogin },
      // Generated from a client's book rather than typed in; a client login has
      // only its own book, which Holdings already shows.
      { label: 'Client Watchlist', href: '/watchlist/portfolio', icon: ListChecks, visible: isNotClientLogin },
      { label: 'Event Center', href: '/events', icon: CalendarClock, visible: isNotClientLogin },
      // Splits, bonuses, dividends and demergers waiting for approval. One action
      // is booked for every manager's clients, so firm-wide roles only.
      { label: 'Corporate Actions', href: '/corporate-actions', icon: Split, visible: (role) => role === 'super_admin' || role === 'admin' },
      { label: 'News Center', href: '/news', icon: Newspaper, visible: isNotClientLogin },
      { label: 'Market Scanner', href: '/market-scanner', icon: Radar, visible: isNotClientLogin },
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
  { label: 'File Import', href: '/imports', icon: FileUp, visible: isNotClientLogin },
  { label: 'Upload History', href: '/imports/history', icon: History, visible: isNotClientLogin },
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

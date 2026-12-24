'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';
import { DASHBOARD_URL, DEMO_URL, NAV, SIGN_IN_URL, type NavGroup } from '@/lib/site/config';
import { Wordmark } from '@/components/site/ui/Wordmark';
import { ButtonLink } from '@/components/site/ui/Button';
import { Glyph } from '@/components/site/ui/Glyph';

const ease = [0.16, 1, 0.3, 1] as const;

function isActive(g: NavGroup, pathname: string) {
  if (g.href) return g.href === '/platform' ? pathname === '/platform' || pathname === '/platform/' : pathname.startsWith(g.href);
  return (g.items ?? []).some((i) => pathname.startsWith(i.href));
}

/**
 * A visitor who is already signed in to the application gets a way back to
 * it instead of a second sign-in prompt. Read after mount: the static export
 * has no session, so the server render always shows "Login".
 */
function useAccountLink() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    try {
      setSignedIn(Boolean(localStorage.getItem('accessToken')));
    } catch {
      setSignedIn(false);
    }
  }, []);
  return signedIn ? { href: DASHBOARD_URL, label: 'Dashboard' } : { href: SIGN_IN_URL, label: 'Login' };
}

export function Nav() {
  const pathname = usePathname() || '/';
  const account = useAccountLink();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close everything on navigation.
  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);

  // Escape and outside click close the desktop menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggers.current[open]?.focus();
        setOpen(null);
      }
    };
    // A click outside, or tabbing on into the page, closes the panel.
    const onAway = (e: Event) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onAway);
    document.addEventListener('focusin', onAway);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onAway);
      document.removeEventListener('focusin', onAway);
    };
  }, [open]);

  const enter = useCallback((label: string | null) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(label);
  }, []);
  const leave = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  }, []);
  const closeMobile = useCallback(() => {
    setMobile(false);
    menuButton.current?.focus();
  }, []);

  const group = NAV.find((g) => g.label === open);

  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-md bg-deep-900 px-4 py-2 text-sm font-bold text-white transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5" onMouseLeave={leave}>
        <div
          className={cn(
            'relative mx-auto max-w-[82rem] rounded-2xl border bg-white transition-[box-shadow,border-color] duration-300',
            scrolled || open ? 'border-line shadow-[0_1px_2px_rgba(16,27,45,0.05),0_18px_40px_-24px_rgba(16,27,45,0.35)]' : 'border-white/0 shadow-[0_1px_2px_rgba(16,27,45,0.04)]',
          )}
        >
          <nav aria-label="Main" className="flex h-16 items-center justify-between gap-4 pl-5 pr-3">
            <Link href="/" aria-label="Orbit 360 home" className="rounded-md">
              <Wordmark />
            </Link>

            <ul className="hidden items-center lg:flex">
              {NAV.map((g) => {
                const active = isActive(g, pathname);
                const cls = cn(
                  'relative flex h-11 items-center gap-1 rounded-lg px-3.5 text-[0.9375rem] font-semibold tracking-[-0.01em] transition-colors',
                  open === g.label || active ? 'text-azure-deep' : 'text-copy hover:text-deep-900',
                );
                return g.items ? (
                  <li key={g.label} onMouseEnter={() => enter(g.label)}>
                    <button
                      ref={(el) => {
                        triggers.current[g.label] = el;
                      }}
                      type="button"
                      aria-expanded={open === g.label}
                      aria-controls="mega-menu"
                      onClick={() => setOpen(open === g.label ? null : g.label)}
                      onKeyDown={(e) => {
                        // Down goes straight into the panel, past the rest of the bar.
                        if (e.key !== 'ArrowDown') return;
                        e.preventDefault();
                        setOpen(g.label);
                        setTimeout(() => headerRef.current?.querySelector<HTMLElement>('#mega-menu a')?.focus(), 60);
                      }}
                      className={cn(cls, 'cursor-pointer')}
                    >
                      {g.label}
                      <ChevronDown className={cn('h-3.5 w-3.5 opacity-60 transition-transform duration-200', open === g.label && 'rotate-180')} aria-hidden="true" />
                    </button>
                  </li>
                ) : (
                  <li key={g.label} onMouseEnter={() => enter(null)}>
                    <Link href={g.href!} aria-current={active ? 'page' : undefined} className={cls}>
                      {g.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="hidden items-center gap-1 lg:flex">
              <Link href={account.href} className="flex h-11 items-center rounded-lg px-3.5 text-[0.9375rem] font-semibold tracking-[-0.01em] text-copy transition-colors hover:text-deep-900">
                {account.label}
              </Link>
              <ButtonLink href={DEMO_URL} size="sm">
                Request a Demo
              </ButtonLink>
            </div>

            <button
              ref={menuButton}
              type="button"
              className="group grid h-11 w-11 cursor-pointer place-items-center rounded-lg text-deep-900 lg:hidden"
              aria-label="Open menu"
              aria-expanded={mobile}
              aria-controls="mobile-menu"
              onClick={() => setMobile(true)}
            >
              <span aria-hidden="true" className="grid gap-[6px]">
                <span className="h-[2px] w-5 rounded bg-current" />
                <span className="h-[2px] w-3.5 rounded bg-current transition-[width] group-hover:w-5" />
              </span>
            </button>
          </nav>

          <AnimatePresence>
            {group && (
              <motion.div
                id="mega-menu"
                className="absolute inset-x-0 top-[calc(100%+0.5rem)] origin-top"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                transition={{ duration: 0.26, ease }}
                onMouseEnter={() => enter(group.label)}
              >
                <MegaPanel group={group} pathname={pathname} onNavigate={() => setOpen(null)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
      <MobileMenu open={mobile} onClose={closeMobile} pathname={pathname} account={account} />
    </>
  );
}

/** One panel for both menus. The drawing on the right follows the item under the pointer. */
function MegaPanel({ group, pathname, onNavigate }: { group: NavGroup; pathname: string; onNavigate: () => void }) {
  const items = group.items!;
  const [focus, setFocus] = useState(0);
  useEffect(() => setFocus(0), [group.label]);
  const current = items[Math.min(focus, items.length - 1)];
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-float">
      <div className="grid grid-cols-[1fr_20rem]">
        <ul className="grid grid-cols-2 content-start gap-1 p-3">
          {items.map((item, i) => {
            const here = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  onMouseEnter={() => setFocus(i)}
                  onFocus={() => setFocus(i)}
                  aria-current={here ? 'page' : undefined}
                  className={cn('group flex h-full items-start gap-4 rounded-xl p-4 transition-colors duration-200', focus === i ? 'bg-mist' : 'bg-transparent')}
                >
                  <Glyph name={item.glyph} className={cn('mt-0.5 h-10 w-10 transition-colors', focus === i ? 'text-azure' : 'text-deep-600')} />
                  <span>
                    <span className="flex items-center gap-2 font-bold tracking-[-0.015em] text-deep-900">
                      {item.label}
                      <ArrowRight className={cn('h-4 w-4 text-azure transition-[opacity,transform] duration-200', focus === i ? 'translate-x-0 opacity-100' : '-translate-x-1.5 opacity-0')} aria-hidden="true" />
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-muted">{item.description}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="relative overflow-hidden bg-deep-900" aria-hidden="true">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={current.href}
              className="absolute inset-0 grid place-items-center text-ice [--glyph-fill:#A9C2FA]"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.32, ease }}
            >
              <Glyph name={current.glyph} className="h-40 w-40" />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {group.footer && (
        <div className="flex items-center justify-between border-t border-line px-7 py-4 text-sm text-muted">
          <span>{group.footer.text}</span>
          <Link href={group.footer.href} onClick={onNavigate} className="font-bold text-azure-deep transition-colors hover:text-deep-900">
            {group.footer.cta}
          </Link>
        </div>
      )}
    </div>
  );
}

function MobileMenu({ open, onClose, pathname, account }: { open: boolean; onClose: () => void; pathname: string; account: { href: string; label: string } }) {
  const [expanded, setExpanded] = useState<string | null>('Solutions');
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panelRef.current) {
        const els = [...panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter((el) => !el.closest('[inert]'));
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[60] flex flex-col bg-white lg:hidden"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12, transition: { duration: 0.16 } }}
          transition={{ duration: 0.3, ease }}
        >
          <div className="flex h-[5.5rem] items-center justify-between px-8 max-sm:px-6">
            <Link href="/" onClick={onClose} aria-label="Orbit 360 home">
              <Wordmark />
            </Link>
            <button type="button" onClick={onClose} className="-mr-2 grid h-11 w-11 cursor-pointer place-items-center rounded-lg text-deep-900 hover:bg-mist" aria-label="Close menu">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 pb-6 sm:px-8">
            <ul className="border-t border-line">
              {NAV.map((g, gi) => {
                const row = 'flex min-h-[3.75rem] w-full items-center justify-between text-left text-[1.375rem] font-bold tracking-[-0.03em] text-deep-900';
                if (g.href) {
                  return (
                    <motion.li key={g.label} className="border-b border-line" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, delay: 0.05 + gi * 0.04, ease }}>
                      <Link href={g.href} onClick={onClose} aria-current={isActive(g, pathname) ? 'page' : undefined} className={cn(row, isActive(g, pathname) && 'text-azure-deep')}>
                        {g.label}
                      </Link>
                    </motion.li>
                  );
                }
                const isOpen = expanded === g.label;
                return (
                  <motion.li key={g.label} className="border-b border-line" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, delay: 0.05 + gi * 0.04, ease }}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : g.label)} className={cn(row, 'cursor-pointer')}>
                      {g.label}
                      <ChevronDown className={cn('h-5 w-5 text-muted transition-transform duration-200', isOpen && 'rotate-180')} aria-hidden="true" />
                    </button>
                    <div className={cn('grid transition-[grid-template-rows] duration-300 ease-out', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                      <ul className="overflow-hidden" inert={!isOpen}>
                        {g.items!.map((i) => (
                          <li key={i.href} className="last:pb-4">
                            <Link href={i.href} onClick={onClose} aria-current={pathname.startsWith(i.href) ? 'page' : undefined} className="flex min-h-12 items-center gap-3.5 rounded-lg py-1.5 font-semibold text-copy active:bg-mist">
                              <Glyph name={i.glyph} className="h-8 w-8 text-azure" />
                              {i.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          </nav>
          <div className="grid grid-cols-[1fr_auto] gap-3 border-t border-line px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-8">
            <ButtonLink href={DEMO_URL} size="lg">
              Request a Demo
            </ButtonLink>
            <ButtonLink href={account.href} size="lg" variant="secondary">
              {account.label}
            </ButtonLink>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

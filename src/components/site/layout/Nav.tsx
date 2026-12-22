'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';
import { DASHBOARD_URL, NAV, SIGN_IN_URL, type NavGroup } from '@/lib/site/config';
import { Wordmark } from '@/components/site/ui/Wordmark';
import { Rosette } from '@/components/site/ui/Rosette';
import { ButtonLink } from '@/components/site/ui/Button';

const ease = [0.16, 1, 0.3, 1] as const;

const pathOf = (href: string) => href.split('#')[0];

function groupIsActive(g: NavGroup, pathname: string) {
  if (g.href) return !g.href.includes('#') && pathname.startsWith(pathOf(g.href));
  return (g.items ?? []).some((i) => {
    const p = pathOf(i.href);
    return p !== '/' && pathname.startsWith(p);
  });
}

/**
 * A visitor who is already signed in to the application gets a way back to
 * it instead of a second sign-in prompt. Read after mount: the static export
 * has no session, so the server render always shows "Sign In".
 */
function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    try {
      setSignedIn(Boolean(localStorage.getItem('accessToken')));
    } catch {
      setSignedIn(false);
    }
  }, []);
  return signedIn;
}

export function Nav() {
  const pathname = usePathname() || '/';
  const signedIn = useSignedIn();
  const account = signedIn ? { href: DASHBOARD_URL, label: 'Go to Dashboard' } : { href: SIGN_IN_URL, label: 'Sign In' };
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close everything on navigation.
  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);

  // Escape and outside click close the desktop dropdown.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggers.current[open]?.focus();
        setOpen(null);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const enter = useCallback((label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(label);
  }, []);
  const leave = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 140);
  }, []);

  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-md bg-deep-900 px-4 py-2 text-sm font-semibold text-white transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <header
        ref={navRef}
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300',
          scrolled || open ? 'border-b border-line bg-white' : 'border-b border-transparent',
        )}
      >
        <nav aria-label="Main" className="shell flex h-[var(--nav-h)] items-center justify-between gap-6">
          <Link href="/" aria-label="Orbit360 home" className="rounded-md">
            <Wordmark />
          </Link>

          <ul className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((g, gi) => {
              const active = groupIsActive(g, pathname);
              const anchor = gi === 0 ? 'left' : gi >= NAV.length - 2 ? 'right' : 'center';
              if (g.href) {
                return (
                  <li key={g.label}>
                    <Link
                      href={g.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex h-10 items-center rounded-md px-3 text-[0.9375rem] font-medium transition-colors',
                        active ? 'text-azure' : 'text-copy hover:text-azure',
                      )}
                    >
                      {g.label}
                    </Link>
                  </li>
                );
              }
              const isOpen = open === g.label;
              const panelId = `nav-panel-${g.label.toLowerCase()}`;
              return (
                <li key={g.label} className="relative" onMouseEnter={() => enter(g.label)} onMouseLeave={leave}>
                  <button
                    ref={(el) => {
                      triggers.current[g.label] = el;
                    }}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : g.label)}
                    className={cn(
                      'relative flex h-10 cursor-pointer items-center gap-1 rounded-md px-3 text-[0.9375rem] font-medium transition-colors',
                      isOpen || active ? 'text-azure' : 'text-copy hover:text-azure',
                    )}
                  >
                    {g.label}
                    <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', isOpen && 'rotate-180')} aria-hidden="true" />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        style={anchor === 'center' ? { x: '-50%' } : undefined}
                        initial={{ opacity: 0, y: 6, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.22, ease }}
                        className={cn(
                          'absolute top-[calc(100%+0.75rem)] origin-top',
                          anchor === 'left' && 'left-0',
                          anchor === 'right' && 'right-0',
                          anchor === 'center' && 'left-1/2',
                          g.feature ? 'w-[40rem]' : 'w-[22rem]',
                        )}
                      >
                        <div className="overflow-hidden rounded-lg border border-line bg-white shadow-float">
                          <div className={cn('grid', g.feature && 'grid-cols-[1.25fr_1fr]')}>
                            <ul className="p-2">
                              {g.items!.map((item) => (
                                <li key={item.href}>
                                  <Link
                                    href={item.href}
                                    onClick={() => setOpen(null)}
                                    className="group block rounded-lg px-3.5 py-3 transition-colors hover:bg-paper focus-visible:bg-paper"
                                  >
                                    <span className="flex items-center justify-between text-sm font-semibold text-deep-900">
                                      {item.label}
                                      <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                                    </span>
                                    {item.description && <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted">{item.description}</span>}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                            {g.feature && (
                              <Link
                                href={g.feature.href}
                                onClick={() => setOpen(null)}
                                className="group relative m-2 flex flex-col justify-end overflow-hidden rounded-lg bg-deep-900 p-5 text-white"
                              >
                                <Rosette seal="ledger" still className="absolute -right-24 -top-24 w-72 text-ice/60" />
                                <span className="relative font-display text-base font-semibold">{g.feature.title}</span>
                                <span className="relative mt-1.5 text-[0.8125rem] leading-snug text-white/70">{g.feature.body}</span>
                                <span className="relative mt-4 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ice">
                                  {g.feature.cta}
                                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                                </span>
                              </Link>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Link href={account.href} className={cn('flex h-10 items-center rounded-md px-3 text-[0.9375rem] font-medium transition-colors', 'text-copy hover:text-azure')}>
              {account.label}
            </Link>
            <ButtonLink href="/contact" size="sm" className="h-10 px-4">
              Request a demo
            </ButtonLink>
          </div>

          <button
            type="button"
            className={cn('grid h-11 w-11 cursor-pointer place-items-center lg:hidden', 'text-deep-900')}
            aria-label="Open menu"
            aria-expanded={mobile}
            aria-controls="mobile-menu"
            onClick={() => setMobile(true)}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </nav>
      </header>
      <MobileMenu open={mobile} onClose={() => setMobile(false)} pathname={pathname} account={account} />
    </>
  );
}

function MobileMenu({ open, onClose, pathname, account }: { open: boolean; onClose: () => void; pathname: string; account: { href: string; label: string } }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = panelRef.current?.querySelector<HTMLElement>('button, a');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panelRef.current) {
        const els = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        const f = els[0];
        const l = els[els.length - 1];
        if (e.shiftKey && document.activeElement === f) {
          e.preventDefault();
          l.focus();
        } else if (!e.shiftKey && document.activeElement === l) {
          e.preventDefault();
          f.focus();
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
        <div className="fixed inset-0 z-[60] lg:hidden" id="mobile-menu">
          <motion.div
            className="absolute inset-0 bg-deep-950/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-paper shadow-float"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%', transition: { duration: 0.2 } }}
            transition={{ duration: 0.32, ease }}
          >
            <div className="flex h-[var(--nav-h)] items-center justify-between border-b border-line px-5">
              <Link href="/" onClick={onClose} aria-label="Orbit360 home">
                <Wordmark />
              </Link>
              <button type="button" onClick={onClose} className="grid h-11 w-11 cursor-pointer place-items-center rounded-lg hover:bg-deep-900/5" aria-label="Close menu">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-3">
              <ul>
                {NAV.map((g) => {
                  if (g.href) {
                    return (
                      <li key={g.label}>
                        <Link
                          href={g.href}
                          onClick={onClose}
                          aria-current={groupIsActive(g, pathname) ? 'page' : undefined}
                          className="flex h-12 items-center rounded-lg px-3 font-display text-base font-semibold text-deep-900 hover:bg-white"
                        >
                          {g.label}
                        </Link>
                      </li>
                    );
                  }
                  const isOpen = expanded === g.label;
                  return (
                    <li key={g.label}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpanded(isOpen ? null : g.label)}
                        className="flex h-12 w-full cursor-pointer items-center justify-between rounded-lg px-3 font-display text-base font-semibold text-deep-900 hover:bg-white"
                      >
                        {g.label}
                        <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', isOpen && 'rotate-180')} aria-hidden="true" />
                      </button>
                      <div className={cn('grid transition-[grid-template-rows] duration-300 ease-out', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                        <ul className="overflow-hidden" inert={!isOpen}>
                          {[...(g.feature ? [{ label: g.feature.cta, href: g.feature.href }] : []), ...g.items!].map((i) => (
                            <li key={i.href}>
                              <Link href={i.href} onClick={onClose} className="flex min-h-11 items-center rounded-lg py-2 pl-6 pr-3 text-[0.9375rem] text-copy/80 hover:bg-white hover:text-deep-900">
                                {i.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="grid gap-2 border-t border-line p-5">
              <ButtonLink href="/contact" size="lg" arrow>
                Request a demo
              </ButtonLink>
              <Link href={account.href} onClick={onClose} className="flex h-12 items-center justify-center rounded-lg border border-line-strong font-semibold text-deep-900">
                {account.label}
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

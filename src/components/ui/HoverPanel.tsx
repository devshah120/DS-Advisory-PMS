'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

const MARGIN = 8;

/**
 * A dotted-underlined label that shows a panel beside it on hover or keyboard
 * focus: the "4 clients" cells.
 *
 * Rendered through a portal onto document.body rather than inside the cell:
 * DataTable wraps its table in `overflow-hidden` and `overflow-x-auto`, either
 * of which would clip a panel positioned within the row.
 *
 * The anchor is measured on open rather than on render, because the table
 * scrolls and paginates underneath. The panel flips up when it would cross the
 * viewport bottom, which is what keeps it right on the last rows of a page.
 *
 * `pinOnClick` also makes the label a button that keeps the panel open until
 * the next click, for tables whose rows open something else when clicked.
 */
export function HoverPanel({
  label,
  children,
  width = 340,
  estimatedHeight,
  pinOnClick = false,
}: {
  label: string;
  children: ReactNode;
  width?: number;
  /** Drives only the flip decision; being a little off shifts the panel, it does not break it. */
  estimatedHeight: number;
  pinOnClick?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [pinned, setPinned] = useState(false);

  const open = useCallback(() => {
    if (ref.current) setAnchor(ref.current.getBoundingClientRect());
  }, []);
  const close = useCallback(() => {
    setAnchor(null);
    setPinned(false);
  }, []);

  // A scroll or resize while the panel is open would leave it floating beside
  // nothing, so it closes rather than trying to track the trigger.
  useEffect(() => {
    if (!anchor) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onPointer = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [anchor, close]);

  const leave = () => {
    if (!pinned) close();
  };
  const toggle = () => {
    if (pinned) return close();
    open();
    setPinned(true);
  };

  const flipUp = anchor ? anchor.bottom + estimatedHeight + MARGIN > window.innerHeight : false;

  return (
    <span
      ref={ref}
      className={cn(
        'relative inline-block tabular-nums text-ink-secondary underline decoration-dotted underline-offset-4',
        pinOnClick ? 'cursor-pointer hover:text-ink' : 'cursor-help',
      )}
      tabIndex={0}
      role={pinOnClick ? 'button' : undefined}
      aria-expanded={pinOnClick ? !!anchor : undefined}
      onMouseEnter={open}
      onMouseLeave={leave}
      onFocus={open}
      onBlur={close}
      onClick={
        pinOnClick
          ? (e) => {
              e.stopPropagation();
              toggle();
            }
          : undefined
      }
      onKeyDown={
        pinOnClick
          ? (e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              e.stopPropagation();
              toggle();
            }
          : undefined
      }
    >
      {label}
      {anchor &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50"
            style={{
              top: flipUp ? anchor.top - MARGIN : anchor.bottom + MARGIN,
              // Right-aligned to the trigger, clamped so a narrow viewport never
              // pushes the panel off the left edge.
              left: Math.max(MARGIN, Math.min(anchor.right - width, window.innerWidth - width - MARGIN)),
              width,
              maxWidth: `calc(100vw - ${MARGIN * 2}px)`,
              transform: flipUp ? 'translateY(-100%)' : undefined,
            }}
            role="tooltip"
          >
            {children}
          </div>,
          document.body,
        )}
    </span>
  );
}

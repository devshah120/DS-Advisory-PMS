import { cn } from '@/lib/site/cn';

/**
 * The ORBIT 360 mark: a full circle whose stroke swells and thins as an orbit's
 * path does, closed by a degree sign. The ring is the 360, the dot is the "°",
 * and the thinnest point is where every orbit on the site meets.
 *
 * Ring: outer circle r 13 at (15,17), inner circle r 9.6 shifted 2.3 along the
 * diagonal, so the stroke runs from 5.7 down to 1.1. The dot sits on that
 * diagonal and the ring is cut back around it.
 */
export function Mark({ className, inverted = false, mono = false }: { className?: string; inverted?: boolean; mono?: boolean }) {
  const ring = inverted ? '#FFFFFF' : '#101B2D';
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('shrink-0', className)}>
      <path fillRule="evenodd" clipRule="evenodd" fill={ring} d={MARK_RING} />
      <circle cx="25.4" cy="6.6" r="3.6" fill={mono ? ring : '#23B6A5'} />
    </svg>
  );
}

/**
 * Outer arc from the cut-back at the top, round the long way to the cut-back
 * at the right, then back along the inner arc. Points are the intersections of
 * each circle with the r 5.6 clearance around the dot.
 */
export const MARK_RING = ringPath();

function ringPath() {
  const dot = { x: 25.4, y: 6.6, r: 5.5 };
  const outer = { x: 15, y: 17, r: 13 };
  const s = 2.3 / Math.SQRT2;
  const inner = { x: 15 + s, y: 17 - s, r: 9.6 };
  const meet = (c: { x: number; y: number; r: number }) => {
    const dx = dot.x - c.x;
    const dy = dot.y - c.y;
    const d = Math.hypot(dx, dy);
    const a = (c.r * c.r - dot.r * dot.r + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, c.r * c.r - a * a));
    const mx = c.x + (a * dx) / d;
    const my = c.y + (a * dy) / d;
    const p1 = { x: mx + (h * dy) / d, y: my - (h * dx) / d };
    const p2 = { x: mx - (h * dy) / d, y: my + (h * dx) / d };
    // Upper-left point first, lower-right second.
    return p1.x < p2.x ? [p1, p2] : [p2, p1];
  };
  const f = (n: number) => n.toFixed(2);
  const [oa, ob] = meet(outer);
  const [ia, ib] = meet(inner);
  return `M${f(oa.x)} ${f(oa.y)}A${outer.r} ${outer.r} 0 1 0 ${f(ob.x)} ${f(ob.y)}A${dot.r} ${dot.r} 0 0 1 ${f(ib.x)} ${f(ib.y)}A${inner.r} ${inner.r} 0 1 1 ${f(ia.x)} ${f(ia.y)}A${dot.r} ${dot.r} 0 0 1 ${f(oa.x)} ${f(oa.y)}Z`;
}

export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Mark className="h-[1.875rem] w-[1.875rem]" inverted={inverted} />
      <span className={cn('font-display text-[1.1875rem] font-extrabold leading-none tracking-[-0.02em]', inverted ? 'text-white' : 'text-deep-900')}>
        ORBIT <span className="font-medium">360</span>
      </span>
    </span>
  );
}

/** The mark in a tile, for the application rail in product previews. */
export function Monogram({ className }: { className?: string; inverted?: boolean }) {
  return <Mark className={className} />;
}

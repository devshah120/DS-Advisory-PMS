import type { CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';

/**
 * The site's motif: circles of different sizes that all touch at one point.
 * Each circle is an account; the shared point is the one view of all of them.
 *
 * Satellites travel their own orbit at their own pace. Every period is a
 * divisor of the same cycle, so they set off together from the shared point
 * and meet there again.
 */
export type OrbitsProps = {
  className?: string;
  /** Radii as fractions of the outermost circle, largest first. */
  radii?: number[];
  /** Where the circles touch, in degrees clockwise from three o'clock. */
  meet?: number;
  /** Which circles carry a satellite, and how long one trip takes (seconds). */
  satellites?: { orbit: number; period: number; accent?: boolean }[];
  /** Line weight in screen pixels. */
  weight?: number;
  /** Satellite size in screen pixels. */
  dot?: number;
  /** Seconds into the cycle at which the drawing starts. */
  phase?: number;
  /** Draws the shared point itself. */
  point?: boolean;
  /** Fades the smaller orbits up in strength. */
  graded?: boolean;
};

const R = 200;
const DEFAULT_RADII = [1, 0.86, 0.73, 0.61, 0.5, 0.4, 0.31, 0.23, 0.16];
const r2 = (n: number) => Math.round(n * 100) / 100;

export function orbitGeometry(radii: number[], meet: number) {
  const a = (meet * Math.PI) / 180;
  const u = { x: Math.cos(a), y: Math.sin(a) };
  return radii.map((f) => {
    const r = R * f;
    return { r: r2(r), cx: r2((R - r) * u.x), cy: r2((R - r) * u.y), px: r2(R * u.x), py: r2(R * u.y), dx: r2(r * u.x), dy: r2(r * u.y) };
  });
}

export function Orbits({ className, radii = DEFAULT_RADII, meet = -45, satellites = [], weight = 1, dot = 10, phase = 14, point = false, graded = true }: OrbitsProps) {
  const orbits = orbitGeometry(radii, meet);
  return (
    <svg viewBox="-208 -208 416 416" className={cn('pointer-events-none overflow-visible', className)} aria-hidden="true">
      {orbits.map((o, i) => (
        <circle
          key={i}
          cx={o.cx}
          cy={o.cy}
          r={o.r}
          fill="none"
          stroke="currentColor"
          strokeWidth={weight}
          strokeOpacity={graded ? r2(0.35 + (0.65 * i) / Math.max(1, orbits.length - 1)) : 1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {satellites.map((s) => {
        const o = orbits[s.orbit];
        const ink = s.accent ? '#23B6A5' : '#5B87F0';
        // Everything here keeps its size on screen however large the drawing is.
        const at = (deg: number) => {
          const a = (deg * Math.PI) / 180;
          return `${r2(o.r * Math.cos(a))} ${r2(o.r * Math.sin(a))}`;
        };
        return (
          <g key={s.orbit} transform={`translate(${o.cx} ${o.cy})`}>
            <g className="orbit-spin" style={{ '--period': `${s.period}s`, animationDelay: `-${phase}s` } as CSSProperties}>
              {/* The wake: three short arcs behind the satellite, fading out. */}
              {[0, 1, 2].map((k) => (
                <path
                  key={k}
                  d={`M${at(meet - 9 * (k + 1))}A${o.r} ${o.r} 0 0 1 ${at(meet - 9 * k)}`}
                  fill="none"
                  stroke={ink}
                  strokeWidth={weight * 2}
                  strokeOpacity={[0.8, 0.4, 0.15][k]}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <path d={`M${o.dx} ${o.dy}h0.01`} stroke={ink} strokeWidth={dot} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
          </g>
        );
      })}
      {point && <path d={`M${orbits[0].px} ${orbits[0].py}h0.01`} stroke="#23B6A5" strokeWidth={dot * 1.4} strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

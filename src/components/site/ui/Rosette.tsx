import { useId, type CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';

/**
 * Engraved rosette, the pattern printed on banknotes and share certificates,
 * and the site's one recurring motif. Each band is a single closed orbit drawn
 * many times, turned by a fraction of a petal each time; the crossings make
 * the net. One path plus <use>, so a rosette costs about 10 KB before gzip.
 */
type Band = { petals: number; radius: number; depth: number; lines: number; harmonic?: number };

function orbit({ petals, radius, depth, harmonic = 0 }: Band) {
  const steps = petals * 14;
  let d = '';
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = radius + depth * Math.cos(a * petals) + harmonic * Math.cos(a * petals * 2);
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
}

export const SEALS = {
  /** ₹ book: twelve broad petals. */
  rupee: [
    { petals: 36, radius: 183, depth: 11, lines: 10 },
    { petals: 12, radius: 138, depth: 30, lines: 20, harmonic: 6 },
    { petals: 12, radius: 82, depth: 20, lines: 14 },
  ],
  /** $ book: tighter, sixteen-fold. */
  dollar: [
    { petals: 48, radius: 186, depth: 8, lines: 8 },
    { petals: 16, radius: 142, depth: 32, lines: 18 },
    { petals: 8, radius: 84, depth: 22, lines: 18, harmonic: 7 },
  ],
  ledger: [
    { petals: 60, radius: 188, depth: 7, lines: 8 },
    { petals: 20, radius: 150, depth: 26, lines: 16 },
    { petals: 10, radius: 92, depth: 28, lines: 20 },
  ],
  returns: [
    { petals: 9, radius: 148, depth: 46, lines: 34 },
    { petals: 18, radius: 76, depth: 18, lines: 14 },
  ],
  actions: [
    { petals: 6, radius: 150, depth: 44, lines: 40, harmonic: 8 },
    { petals: 24, radius: 80, depth: 14, lines: 10 },
  ],
  reports: [
    { petals: 40, radius: 184, depth: 10, lines: 10 },
    { petals: 5, radius: 126, depth: 40, lines: 44 },
  ],
  market: [
    { petals: 14, radius: 152, depth: 42, lines: 24 },
    { petals: 28, radius: 88, depth: 14, lines: 10 },
  ],
  family: [
    { petals: 4, radius: 146, depth: 46, lines: 54 },
    { petals: 32, radius: 78, depth: 12, lines: 10 },
  ],
} satisfies Record<string, Band[]>;

export type SealName = keyof typeof SEALS;

export function Rosette({ seal, glyph, className, weight = 0.55, still = false }: { seal: SealName; glyph?: string; className?: string; weight?: number; still?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="-200 -200 400 400" className={cn('engrave pointer-events-none', still && 'engrave-still', className)} aria-hidden="true">
      <defs>
        {SEALS[seal].map((b, i) => (
          <path key={i} id={`${id}${i}`} d={orbit(b)} fill="none" stroke="currentColor" strokeWidth={weight} />
        ))}
      </defs>
      {SEALS[seal].map((b, i) => (
        <g key={i}>
          {Array.from({ length: b.lines }, (_, k) => (
            <use key={k} href={`#${id}${i}`} style={{ '--turn': `${((360 / b.petals / b.lines) * k * (i % 2 ? -1 : 1)).toFixed(2)}deg` } as CSSProperties} />
          ))}
        </g>
      ))}
      {glyph && (
        <text x="0" y="0" textAnchor="middle" dominantBaseline="central" fontSize="68" fontWeight="500" fill="currentColor">
          {glyph}
        </text>
      )}
    </svg>
  );
}

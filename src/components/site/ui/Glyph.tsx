import { cn } from '@/lib/site/cn';

/**
 * One drawing per audience and per part of the platform, all built from the
 * same parts: hairline circles, one solid area, one teal point.
 */
export type GlyphName =
  | 'investor' | 'family' | 'wealth' | 'advisor' | 'trustee'
  | 'portfolio' | 'tracking' | 'analytics' | 'tax' | 'reporting' | 'consolidation';

const r1 = (n: number) => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))] as const;
};

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4 } as const;
const soft = { fill: 'var(--glyph-fill, #356AE6)', fillOpacity: 0.14 } as const;
const solid = { fill: 'var(--glyph-fill, #356AE6)' } as const;
const Dot = ({ x, y, r = 4 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="#23B6A5" />;

const DRAWINGS: Record<GlyphName, React.ReactNode> = {
  /* One complete circle: a single investor's whole picture. */
  investor: (
    <>
      <circle cx="60" cy="60" r="44" {...line} />
      <circle cx="60" cy="60" r="26" {...soft} />
      <circle cx="60" cy="60" r="26" {...line} />
      <Dot x={polar(60, 60, 44, -45)[0]} y={polar(60, 60, 44, -45)[1]} />
    </>
  ),
  /* Four circles that share a point: members of one household. */
  family: (
    <>
      {[44, 34, 24.5, 15].map((r, i) => (
        <circle key={r} cx={r1(60 + (44 - r) * Math.SQRT1_2)} cy={r1(60 - (44 - r) * Math.SQRT1_2)} r={r} {...line} {...(i === 3 ? { ...soft, stroke: 'currentColor', strokeWidth: 1.4 } : {})} />
      ))}
      <Dot x={polar(60, 60, 44, -45)[0]} y={polar(60, 60, 44, -45)[1]} />
    </>
  ),
  /* Nine books, every one kept the same way. */
  wealth: (
    <>
      {[0, 1, 2].flatMap((row) =>
        [0, 1, 2].map((col) => {
          const cx = 26 + col * 34;
          const cy = 26 + row * 34;
          const on = row === 1 && col === 1;
          const [dx, dy] = polar(cx, cy, 13, -45);
          return (
            <g key={`${row}${col}`}>
              <circle cx={cx} cy={cy} r="13" {...line} {...(on ? { ...solid, stroke: 'none' } : {})} />
              <Dot x={dx} y={dy} r={on ? 3.6 : 2.2} />
            </g>
          );
        }),
      )}
    </>
  ),
  /* Adviser and client: what they can both see. */
  advisor: (
    <>
      <path d="M60 28.8a36 36 0 0 1 0 62.4 36 36 0 0 1 0-62.4Z" {...soft} />
      <circle cx="42" cy="60" r="36" {...line} />
      <circle cx="78" cy="60" r="36" {...line} />
      <Dot x={60} y={28.8} />
    </>
  ),
  /* A ruled page inside the circle: records kept on someone's behalf. */
  trustee: (
    <>
      <circle cx="60" cy="60" r="44" {...line} />
      {[-24, -12, 0, 12, 24].map((y) => {
        const h = Math.sqrt(44 * 44 - y * y) - 10;
        return <path key={y} d={`M${r1(60 - h)} ${60 + y}H${r1(60 + h)}`} {...line} />;
      })}
      <rect x="60" y="54" width="28" height="12" {...soft} />
      <Dot x={polar(60, 60, 44, -45)[0]} y={polar(60, 60, 44, -45)[1]} />
    </>
  ),
  /* Stacked ledgers seen from the side. */
  portfolio: (
    <>
      <ellipse cx="60" cy="84" rx="44" ry="15" {...line} />
      <ellipse cx="60" cy="66" rx="44" ry="15" {...line} />
      <ellipse cx="60" cy="48" rx="44" ry="15" {...line} />
      <ellipse cx="60" cy="30" rx="44" ry="15" {...soft} stroke="currentColor" strokeWidth="1.4" />
      <Dot x={91} y={19.4} />
    </>
  ),
  /* A dial with a mark for every step. */
  tracking: (
    <>
      {Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * 360 - 90;
        const [x1, y1] = polar(60, 60, i % 4 === 0 ? 34 : 38, a);
        const [x2, y2] = polar(60, 60, 44, a);
        return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} {...line} />;
      })}
      <path d={`M60 60L60 36A24 24 0 0 1 ${polar(60, 60, 24, 30).join(' ')}Z`} {...soft} />
      <circle cx="60" cy="60" r="24" {...line} />
      <Dot x={polar(60, 60, 44, -30)[0]} y={polar(60, 60, 44, -30)[1]} />
    </>
  ),
  /* The part of the circle above the line is the return. */
  analytics: (
    <>
      <path d="M18.7 75 34 66l12 6 14-18 13 7 26-27A44 44 0 0 1 18.7 75Z" {...soft} />
      <circle cx="60" cy="60" r="44" {...line} />
      <path d="M18.7 75 34 66l12 6 14-18 13 7 26-27" {...line} strokeWidth={2} strokeLinejoin="round" />
      <Dot x={99} y={34} />
    </>
  ),
  /* One segment set apart. */
  tax: (
    <>
      <path d="M60 60V16A44 44 0 1 0 104 60Z" {...line} strokeLinejoin="round" />
      <path d="M67 53V9a44 44 0 0 1 44 44Z" {...soft} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" transform="translate(-2 2)" />
      <Dot x={65} y={55} />
    </>
  ),
  /* Pages coming off the circle. */
  reporting: (
    <>
      <circle cx="50" cy="64" r="36" {...line} />
      <rect x="50" y="20" width="48" height="64" rx="3" fill="#fff" stroke="currentColor" strokeWidth="1.4" />
      <rect x="58" y="30" width="20" height="8" {...soft} />
      <path d="M58 48h32M58 56h32M58 64h24M58 72h28" {...line} />
      <Dot x={98} y={20} />
    </>
  ),
  /* Many lines, one point. */
  consolidation: (
    <>
      {[16, 34, 52, 70, 88, 104].map((y, i) => (
        <g key={y}>
          <path d={`M22 ${y}C58 ${y} 58 60 92 60`} {...line} />
          <circle cx="18" cy={y} r="4" {...(i === 2 ? solid : { ...soft })} stroke="currentColor" strokeWidth="1.4" />
        </g>
      ))}
      <circle cx="92" cy="60" r="13" fill="#fff" stroke="currentColor" strokeWidth="1.4" />
      <Dot x={92} y={60} r={5} />
    </>
  ),
};

export function Glyph({ name, className }: { name: GlyphName; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={cn('shrink-0 overflow-visible', className)}>
      {DRAWINGS[name]}
    </svg>
  );
}

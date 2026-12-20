'use client';

import { motion } from 'framer-motion';

export type Slice = { label: string; value: number; color: string };

/**
 * Donut with 2px surface gaps between segments. Labels and percentages are
 * always rendered in the legend beside it (the ochre slot is below 3:1 against
 * white, so identity never relies on colour alone).
 */
export function Donut({ data, size = 132, thickness = 16, center, ariaLabel }: { data: Slice[]; size?: number; thickness?: number; center?: React.ReactNode; ariaLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = 2.5;
  let acc = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={ariaLabel} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F1F0EB" strokeWidth={thickness} />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const dash = Math.max(len - gap, 0.5);
          const offset = -acc;
          acc += len;
          return (
            <motion.circle
              key={d.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={thickness}
              strokeDashoffset={offset}
              initial={{ strokeDasharray: `0 ${c}` }}
              whileInView={{ strokeDasharray: `${dash} ${c - dash}` }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: 0.15 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
            />
          );
        })}
      </svg>
      {center && <div className="absolute inset-0 grid place-items-center text-center">{center}</div>}
    </div>
  );
}

export function Legend({ data, format = (v: number) => `${v.toFixed(1)}%` }: { data: Slice[]; format?: (v: number) => string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <ul className="w-full space-y-2">
      {data.map((d) => (
        <li key={d.label} className="flex items-center justify-between gap-3 text-[0.75rem]">
          <span className="flex min-w-0 items-center gap-2 text-copy/80">
            <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: d.color }} aria-hidden="true" />
            <span className="truncate">{d.label}</span>
          </span>
          <span className="num font-semibold text-navy-900">{format((d.value / total) * 100)}</span>
        </li>
      ))}
    </ul>
  );
}

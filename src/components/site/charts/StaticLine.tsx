'use client';

import { motion } from 'framer-motion';
import { useId } from 'react';
import { areaPath, extent, linePath, toPoints } from './geometry';

/**
 * Portfolio line (navy, 2px) with an optional benchmark drawn as a dashed
 * context-grey line on the same axis. Draws in when scrolled into view.
 */
export function StaticLine({
  series,
  benchmark,
  width = 560,
  height = 180,
  className,
  ariaLabel,
  dark = false,
}: {
  series: number[];
  benchmark?: number[];
  width?: number;
  height?: number;
  className?: string;
  ariaLabel: string;
  dark?: boolean;
}) {
  const gid = useId().replace(/:/g, '');
  const domain = extent([...series, ...(benchmark ?? [])], 0.1);
  const box = { w: width, h: height, top: 8, bottom: 8, left: 0, right: 0 };
  const p = toPoints(series, box, domain);
  const b = benchmark ? toPoints(benchmark, box, domain) : null;
  const stroke = dark ? '#FFFFFF' : '#192A40';
  const draw = { initial: { pathLength: 0 }, whileInView: { pathLength: 1 }, viewport: { once: true }, transition: { duration: 1.4, ease: [0.16, 1, 0.3, 1] as const } };
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} role="img" aria-label={ariaLabel} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={dark ? '#3CC39D' : '#16866A'} stopOpacity="0.16" />
          <stop offset="1" stopColor={dark ? '#3CC39D' : '#16866A'} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="0" x2={width} y1={height * f} y2={height * f} stroke={dark ? 'rgba(255,255,255,0.07)' : '#EEEDE7'} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      ))}
      <motion.path
        d={areaPath(p, height)}
        fill={`url(#${gid})`}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1, delay: 0.5 }}
      />
      {b && (
        <motion.path d={linePath(b)} fill="none" stroke={dark ? 'rgba(255,255,255,0.45)' : '#A8ADB5'} strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" {...draw} />
      )}
      <motion.path d={linePath(p)} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" {...draw} />
    </svg>
  );
}

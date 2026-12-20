'use client';

import { motion } from 'framer-motion';
import { seriesFor } from '@/lib/site/sample-data';
import { areaPath, linePath, toPoints } from './geometry';

const pts = toPoints(
  seriesFor('ALL', 120).map((d) => d.p),
  { w: 1440, h: 400, top: 40, bottom: 0 },
);

/** Decorative rising line behind the closing CTA. */
export function CtaLine({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 400" preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cta-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3CC39D" stopOpacity="0.14" />
          <stop offset="1" stopColor="#3CC39D" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath(pts, 400)} fill="url(#cta-fill)" />
      <motion.path
        d={linePath(pts)}
        fill="none"
        stroke="#3CC39D"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

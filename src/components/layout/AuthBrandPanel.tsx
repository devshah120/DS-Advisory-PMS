'use client';

import { motion, useReducedMotion } from 'framer-motion';

/**
 * The Orbit360 panel beside the sign-in form.
 *
 * Drawn in SVG rather than served as a video or image so it stays sharp on any
 * display, costs no extra download on the first screen a user sees, and can
 * honour prefers-reduced-motion. The centre is the same mark as BrandMark (an
 * orbit ring cut by a rising line), scaled up; the rings around it carry one
 * node each and turn slowly at different speeds.
 */

const NAVY = '#101B2D';
const EMERALD = '#3CC39D';
const BLUE = '#5B8DEF';

const ORBITS = [
  { r: 128, duration: 38, node: 0, color: EMERALD, size: 6, dash: undefined },
  { r: 178, duration: 56, node: 140, color: '#FFFFFF', size: 4.5, dash: '2 7' },
  { r: 228, duration: 80, node: 250, color: BLUE, size: 5.5, dash: undefined },
] as const;

const FEATURES = ['Transaction ledger', 'XIRR performance', 'Corporate actions', 'Client reports'];

export function AuthBrandPanel() {
  const still = useReducedMotion();

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-10" style={{ background: NAVY }}>
      {/* Dot grid and a soft glow behind the mark. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[42%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(60,195,157,0.20) 0%, rgba(91,141,239,0.10) 40%, transparent 70%)' }}
      />

      <svg viewBox="0 0 520 520" className="relative max-h-[56vh] w-full max-w-[440px]" role="img" aria-label="Orbit360">
        {ORBITS.map((o, i) => {
          const a = (o.node * Math.PI) / 180;
          return (
            <motion.g
              key={i}
              initial={{ opacity: 0, rotate: 0 }}
              animate={{ opacity: 1, rotate: still ? 0 : i % 2 ? -360 : 360 }}
              transition={{
                opacity: { duration: 0.8, delay: 0.15 * i },
                rotate: { duration: o.duration, ease: 'linear', repeat: Infinity },
              }}
            >
              <circle
                cx="260"
                cy="260"
                r={o.r}
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1.2"
                strokeDasharray={o.dash}
              />
              <circle cx={260 + o.r * Math.cos(a)} cy={260 + o.r * Math.sin(a)} r={o.size} fill={o.color} />
              <circle
                cx={260 + o.r * Math.cos(a)}
                cy={260 + o.r * Math.sin(a)}
                r={o.size * 2.6}
                fill={o.color}
                opacity="0.16"
              />
            </motion.g>
          );
        })}

        {/* The mark: a closed O ring with the rising line inside. */}
        <motion.circle
          cx="260"
          cy="260"
          r="70"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="11"
          initial={{ pathLength: still ? 1 : 0, rotate: -90 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.path
          d="M231.6 284 L260 253.4 L279.7 273.1 L308.1 236"
          fill="none"
          stroke={EMERALD}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: still ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, delay: 0.7, ease: 'easeOut' }}
        />
        <motion.circle
          cx="308.1"
          cy="236"
          r="7"
          fill={EMERALD}
          initial={{ scale: still ? 1 : 0 }}
          animate={still ? { scale: 1 } : { scale: [0, 1.25, 1] }}
          transition={{ duration: 0.5, delay: 1.6 }}
        />
      </svg>

      <motion.div
        className="relative mt-4 flex flex-col items-center text-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="text-[34px] font-extrabold tracking-[0.18em] text-white">
          ORBIT<span style={{ color: EMERALD }}>360</span>
        </p>
        <p className="mt-2 text-[15px] text-white/70">Every Portfolio. One Clear Perspective.</p>
        <ul className="mt-7 flex max-w-md flex-wrap justify-center gap-2">
          {FEATURES.map((f) => (
            <li
              key={f}
              className="rounded-full px-3 py-1 text-[12px] font-medium text-white/80"
              style={{ border: '1px solid rgba(255,255,255,0.14)', background: 'rgba(255,255,255,0.04)' }}
            >
              {f}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

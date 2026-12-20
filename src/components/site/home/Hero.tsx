'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { ButtonLink } from '@/components/site/ui/Button';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { PortfolioDashboard } from '@/components/site/previews/PortfolioDashboard';

const ease = [0.16, 1, 0.3, 1] as const;

const STRIP = ['Ledger-first accounting', 'INR and USD books', 'Money-weighted XIRR', 'Household consolidation', 'Corporate-action booking', 'Client review packs'];

export function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -40]);

  const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease, delay } });

  return (
    <header ref={ref} className="relative overflow-hidden bg-paper pt-[calc(var(--nav-h)+3.5rem)] sm:pt-[calc(var(--nav-h)+4.5rem)]">
      <div className="rule-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_30%,transparent_80%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute left-1/2 top-[38%] h-[520px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(22,134,106,0.10),transparent)]" aria-hidden="true" />

      <div className="shell relative">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <div>
            <motion.p className="eyebrow" {...rise(0.05)}>
              Portfolio intelligence, redefined.
            </motion.p>
            <motion.h1 className="mt-6 text-display-xl font-extrabold text-navy-900" {...rise(0.12)}>
              Every Portfolio.
              <br />
              <span className="relative">
                One Clear Perspective
                <span className="text-emerald">.</span>
              </span>
            </motion.h1>
          </div>
          <motion.div className="lg:pb-3" {...rise(0.22)}>
            <p className="lede max-w-md">
              Bring investments, transactions and performance into one intelligent platform. D-Profit gives wealth managers and portfolio professionals complete visibility across Indian and US markets.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/contact" size="lg" arrow>
                Request a Private Demo
              </ButtonLink>
              <ButtonLink href="/platform" variant="secondary" size="lg">
                Explore the Platform
              </ButtonLink>
            </div>
            <p className="mt-6 flex items-center gap-2 text-xs font-medium text-muted">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald" aria-hidden="true" />
              Built for modern wealth management professionals.
            </p>
          </motion.div>
        </div>

        <motion.div className="relative mt-14 sm:mt-16" style={{ y }}>
          <motion.div
            className="[perspective:1800px]"
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, ease, delay: 0.3 }}
          >
            <motion.div
              initial={{ rotateX: 14, scale: 0.96 }}
              animate={{ rotateX: 0, scale: 1 }}
              transition={{ duration: 1.3, ease, delay: 0.3 }}
              className="origin-top"
            >
              <PortfolioDashboard />
            </motion.div>
            <SampleNote className="mt-4 text-center" />
          </motion.div>
        </motion.div>
      </div>

      <div className="relative mt-14 border-y border-line bg-white/60">
        <ul className="shell flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-5 sm:justify-between">
          {STRIP.map((s) => (
            <li key={s} className="flex items-center gap-2.5 text-[0.8125rem] font-semibold text-navy-800">
              <span className="h-1 w-1 rounded-full bg-emerald" aria-hidden="true" />
              {s}
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AuthBrandPanel } from './AuthBrandPanel';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-app">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 lg:flex">
        <AuthBrandPanel />
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col items-center justify-center overflow-y-auto px-6 py-8 lg:w-1/2 lg:px-14 lg:py-10">
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </div>

        <div className="mt-6 flex items-center justify-center text-[12px] text-ink-tertiary">
          <span>&copy; {new Date().getFullYear()} Orbit360. All rights reserved.</span>
        </div>
      </div>
    </div>
  );
}

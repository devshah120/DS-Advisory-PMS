'use client';

import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Scroll reveal in CSS (see .reveal in globals.css). It only shifts position,
 * never opacity, so text is readable before, or without, JavaScript.
 */
export function Reveal({ children, className, as: Comp = 'div' }: { children: React.ReactNode; className?: string; delay?: number; as?: 'div' | 'section' | 'li' | 'article' }) {
  return <Comp className={cn('reveal', className)}>{children}</Comp>;
}

export function Stagger({ children, className }: { children: React.ReactNode; className?: string; gap?: number }) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('reveal', className)}>{children}</div>;
}

/**
 * Number that counts up when scrolled into view. The final value is rendered
 * on the server, so the figure is correct without JavaScript and for screen
 * readers; the animation only runs in the browser.
 */
export function CountUp({ value, format, className, duration = 1.2 }: { value: number; format: (v: number) => string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(() => format(value));
  const started = useRef(false);

  useEffect(() => {
    if (!inView || reduce || started.current) return;
    started.current = true;
    const controls = animate(value * 0.82, value, {
      duration,
      ease,
      onUpdate: (v) => setDisplay(format(v)),
    });
    return () => controls.stop();
  }, [inView, reduce, value, format, duration]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">{display}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

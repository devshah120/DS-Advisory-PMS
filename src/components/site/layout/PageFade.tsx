'use client';

import { useRef } from 'react';
import { usePathname } from 'next/navigation';

/** Fades each page in after a navigation. The first page of a visit is shown at once. */
export function PageFade({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const last = useRef(path);
  const moved = useRef(false);
  if (last.current !== path) {
    last.current = path;
    moved.current = true;
  }
  return (
    <div key={path} className={moved.current ? 'page-in' : undefined}>
      {children}
    </div>
  );
}

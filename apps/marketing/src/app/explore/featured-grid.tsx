'use client';

import { refreshOnReturn } from './refresh-on-return';
import { useEffect, useRef, type ReactNode } from 'react';

export function FeaturedGrid({ children }: { children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      refreshOnReturn(document, window, () => {
        if (grid.current) grid.current.style.visibility = 'hidden';
      }),
    []
  );

  return (
    <div ref={grid} className="my-9 grid gap-5 sm:grid-cols-2">
      {children}
    </div>
  );
}

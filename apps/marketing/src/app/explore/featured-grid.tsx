'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function FeaturedGrid({ children }: { children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A history snapshot can outlive a listing even when fetch uses no-store.
    function onHide(event: PageTransitionEvent) {
      if (event.persisted && grid.current)
        grid.current.style.visibility = 'hidden';
    }
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }

    window.addEventListener('pagehide', onHide);
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  return (
    <div ref={grid} className="my-9 grid gap-5 sm:grid-cols-2">
      {children}
    </div>
  );
}

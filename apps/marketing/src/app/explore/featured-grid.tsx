'use client';

import { listingWindow } from './listing-window';
import { refreshOnReturn } from './refresh-on-return';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export function FeaturedGrid({
  children,
  expiresAt,
  checkedAt,
}: {
  children: ReactNode;
  expiresAt: number | null;
  checkedAt: number;
}) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      refreshOnReturn(document, window, () => {
        if (grid.current) grid.current.style.visibility = 'hidden';
      }),
    []
  );

  // Revalidate an open collection without reloading the document. Stop
  // displaying stale results at expiry even if the next request stalls.
  const router = useRouter();
  const [expired, setExpired] = useState<number | null>(null);
  useEffect(() => {
    if (expiresAt === null) return;
    const { hideAfter, checkAfter } = listingWindow(
      checkedAt,
      expiresAt,
      Date.now()
    );
    const hide = window.setTimeout(() => setExpired(checkedAt), hideAfter);
    const refresh = window.setTimeout(() => {
      if (!document.hidden && checkAfter > 0) router.refresh();
    }, checkAfter);
    return () => {
      window.clearTimeout(refresh);
      window.clearTimeout(hide);
    };
  }, [checkedAt, expiresAt, router]);

  return (
    <div ref={grid} className="my-9 grid gap-5 sm:grid-cols-2">
      {expired === checkedAt ? (
        <p role="status">
          Checking current listings.{' '}
          <button className="underline" onClick={() => router.refresh()}>
            Try again
          </button>
        </p>
      ) : (
        children
      )}
    </div>
  );
}

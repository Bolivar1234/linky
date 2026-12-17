'use client';

import { listingWindow } from './listing-window';
import {
  createElement,
  useLayoutEffect,
  useState,
  type ComponentPropsWithoutRef,
} from 'react';

// Without hydration a server-rendered card could stay visible past consent expiry.
// Arm each link independently so another card expiring never steals focus.
export function FeaturedLink({
  checkedAt,
  expiresAt,
  ...props
}: ComponentPropsWithoutRef<'a'> & { checkedAt: number; expiresAt: number }) {
  // Recheck before paint on renewal without unmounting a still-valid focused link.
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    const { hideAfter } = listingWindow(checkedAt, expiresAt, Date.now());
    if (hideAfter <= 0) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(false), hideAfter);
    setVisible(true);
    return () => window.clearTimeout(timer);
  }, [checkedAt, expiresAt]);
  return visible ? createElement('a', props) : null;
}

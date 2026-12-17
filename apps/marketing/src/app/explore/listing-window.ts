// Use a relative recheck interval so a fast client clock cannot cause a
// refresh loop. A late response may shorten display time, never extend it.
export function listingWindow(
  checkedAt: number,
  expiresAt: number,
  now: number
) {
  const lifetime = Math.max(0, expiresAt - checkedAt);
  const age = Math.max(0, now - checkedAt);
  return {
    hideAfter: Math.max(0, Math.min(60_000, lifetime) - age),
    // Allow five seconds for routine reads. At a scheduled expiry the
    // next query must run after the grant ends.
    checkAfter: lifetime > 60_000 ? 55_000 : lifetime,
  };
}

/** Small state guard for publish buttons and transient availability checks. */
export function canContinueWithSlug(status: string): boolean {
  return status === 'available';
}

/** Claims a single publish attempt; callers must release it in finally. */
export function claimPublishAttempt(state: { current: boolean }): boolean {
  if (state.current) return false;
  state.current = true;
  return true;
}

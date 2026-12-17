import { canContinueWithSlug, claimPublishAttempt } from './publish-guard';
import { describe, expect, it } from 'vitest';

describe('page publishing guards', () => {
  it('requires a successful availability result and permits retry after a failed check', () => {
    expect(canContinueWithSlug('error')).toBe(false);
    expect(canContinueWithSlug('checking')).toBe(false);
    expect(canContinueWithSlug('available')).toBe(true);
  });

  it('allows only one in-flight publish and allows retry after failure', () => {
    const state = { current: false };
    expect(claimPublishAttempt(state)).toBe(true);
    expect(claimPublishAttempt(state)).toBe(false);
    state.current = false;
    expect(claimPublishAttempt(state)).toBe(true);
  });
});

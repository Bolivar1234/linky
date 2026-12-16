import { shouldOfferUpgrade } from './plans';
import { describe, expect, it } from 'vitest';

describe('shouldOfferUpgrade', () => {
  it('offers an upgrade to a free tier when the paywall is enforced', () => {
    expect(shouldOfferUpgrade({ tier: 'free', paywallEnforced: true })).toBe(
      true
    );
  });

  // abtme.nyc runs with PAYWALL_ENFORCED unset: every feature is already
  // unlocked, so "Upgrade to Premium" would sell nothing and lead to a
  // checkout that is not configured.
  it('never offers an upgrade when the paywall is off', () => {
    expect(shouldOfferUpgrade({ tier: 'free', paywallEnforced: false })).toBe(
      false
    );
  });

  it('does not offer an upgrade to paid tiers', () => {
    expect(shouldOfferUpgrade({ tier: 'premium', paywallEnforced: true })).toBe(
      false
    );
    expect(shouldOfferUpgrade({ tier: 'team', paywallEnforced: true })).toBe(
      false
    );
  });

  it('does not offer an upgrade while entitlements are unknown', () => {
    expect(shouldOfferUpgrade(undefined)).toBe(false);
    expect(shouldOfferUpgrade(null)).toBe(false);
  });
});

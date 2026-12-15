import { summarizeSubscription, type SummaryOrg } from './subscription-summary';
import { describe, expect, it } from 'vitest';

const org = (
  id: string,
  subscription: Partial<NonNullable<SummaryOrg['subscription']>> | null,
  isPersonal = true
): SummaryOrg => ({
  id,
  isPersonal,
  subscription: subscription
    ? {
        plan: 'premium',
        status: 'active',
        trialEnd: null,
        periodEnd: null,
        cancelAtPeriodEnd: null,
        ...subscription,
      }
    : null,
});

describe('summarizeSubscription', () => {
  it('reports a brand-new account with no subscription as active on the free plan', () => {
    expect(
      summarizeSubscription({
        tier: 'free',
        activeOrganizationId: 'org-1',
        entitledOrgs: [],
        hasAnySubscription: false,
      })
    ).toEqual({
      tier: 'free',
      plan: 'freeLegacy',
      status: 'active',
      isTeamPremium: false,
    });
  });

  it('still reports inactive when the only subscriptions have ended', () => {
    expect(
      summarizeSubscription({
        tier: 'free',
        activeOrganizationId: 'org-1',
        entitledOrgs: [],
        hasAnySubscription: true,
      }).status
    ).toBe('inactive');
  });

  it('reports an active freeLegacy subscription as active', () => {
    const summary = summarizeSubscription({
      tier: 'free',
      activeOrganizationId: 'org-1',
      entitledOrgs: [org('org-1', { plan: 'freeLegacy' })],
      hasAnySubscription: true,
    });
    expect(summary).toMatchObject({ plan: 'freeLegacy', status: 'active' });
  });

  it('reports trial days left on a personal premium trial', () => {
    const now = new Date('2026-12-15T00:00:00Z');
    const summary = summarizeSubscription({
      tier: 'premium',
      activeOrganizationId: 'org-1',
      entitledOrgs: [
        org('org-1', {
          status: 'trialing',
          trialEnd: new Date('2026-12-22T00:00:00Z'),
        }),
      ],
      hasAnySubscription: true,
      now,
    });
    expect(summary).toMatchObject({
      plan: 'premium',
      status: 'trialing',
      trialDaysLeft: 7,
    });
  });

  it('reports team when the active organization is on the team plan', () => {
    const summary = summarizeSubscription({
      tier: 'team',
      activeOrganizationId: 'team-1',
      entitledOrgs: [org('team-1', { plan: 'team' }, false)],
      hasAnySubscription: true,
    });
    expect(summary).toMatchObject({ plan: 'team', status: 'active' });
  });

  it('reports team premium when another organization is on the team plan', () => {
    const summary = summarizeSubscription({
      tier: 'free',
      activeOrganizationId: 'org-1',
      entitledOrgs: [org('team-1', { plan: 'team' }, false)],
      hasAnySubscription: true,
    });
    expect(summary).toMatchObject({
      plan: 'premium',
      status: 'active',
      isTeamPremium: true,
    });
  });
});

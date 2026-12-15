import type { Tier } from '@trylinky/common/billing';

export type SummaryOrg = {
  id: string;
  isPersonal: boolean;
  subscription: {
    plan: string;
    status: string;
    trialEnd: Date | null;
    periodEnd: Date | null;
    cancelAtPeriodEnd: boolean | null;
  } | null;
};

export type SubscriptionSummary = {
  tier: Tier;
  plan: string;
  status: string;
  isTeamPremium?: boolean;
  trialDaysLeft?: number | null;
  periodEnd?: Date | null;
};

/**
 * What `/billing/subscription/me` reports for the signed-in user.
 *
 * `entitledOrgs` are the user's organizations whose subscription is active or
 * trialing. `hasAnySubscription` says whether any of the user's organizations
 * has a subscription row at all, whatever its status.
 *
 * A user with no subscription row anywhere is on the free plan and active.
 * That is every new sign-up on a deployment without Stripe (see
 * user-created.ts), and they must not see "Account Inactive". Only a user
 * whose subscriptions all ended is reported inactive.
 */
export function summarizeSubscription({
  tier,
  activeOrganizationId,
  entitledOrgs,
  hasAnySubscription,
  now = new Date(),
}: {
  tier: Tier;
  activeOrganizationId: string | null | undefined;
  entitledOrgs: SummaryOrg[];
  hasAnySubscription: boolean;
  now?: Date;
}): SubscriptionSummary {
  const currentOrganization = entitledOrgs.find(
    (org) => org.id === activeOrganizationId
  );

  if (currentOrganization?.subscription?.plan === 'team') {
    return {
      tier,
      plan: 'team',
      status: 'active',
      periodEnd: currentOrganization.subscription.cancelAtPeriodEnd
        ? currentOrganization.subscription.periodEnd
        : null,
    };
  }

  if (entitledOrgs.some((org) => org.subscription?.plan === 'team')) {
    return { tier, plan: 'premium', status: 'active', isTeamPremium: true };
  }

  const premiumOrg = entitledOrgs.find(
    (org) => org.subscription?.plan === 'premium' && org.isPersonal
  );

  if (premiumOrg?.subscription) {
    const sub = premiumOrg.subscription;
    const trialDaysLeft =
      sub.status === 'trialing' && sub.trialEnd
        ? Math.ceil(
            (new Date(sub.trialEnd).getTime() - now.getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : null;

    return {
      tier,
      plan: 'premium',
      status: sub.status,
      isTeamPremium: false,
      trialDaysLeft,
      periodEnd: sub.cancelAtPeriodEnd ? sub.periodEnd : null,
    };
  }

  if (
    entitledOrgs.some((org) => org.subscription?.plan === 'freeLegacy') ||
    !hasAnySubscription
  ) {
    return { tier, plan: 'freeLegacy', status: 'active', isTeamPremium: false };
  }

  return { tier, plan: 'freeLegacy', status: 'inactive', isTeamPremium: false };
}

import type { AppBindings } from '@/env';
import db from '@/lib/db';
import { userIsMemberOfOrg } from '@/lib/db-predicates';
import { requireSession } from '@/middleware/authenticate';
import { resolveTier } from '@/modules/billing/entitlements';
import { summarizeSubscription } from '@/modules/billing/subscription-summary';
import { subscription } from '@trylinky/db/schema';
import type { Context } from 'hono';

export async function getCurrentUserSubscriptionHandler(
  c: Context<AppBindings>
) {
  const session = requireSession(c);

  // The lookup below filters to active/trialing for its team-association
  // logic, so a past_due or canceled row is invisible to it. Resolve the
  // tier from the raw row so the frontend and the API gates agree.
  const activeOrgSubscription = await db.query.subscription.findFirst({
    where: (s, { eq }) => eq(s.referenceId, session.activeOrganizationId),
    columns: { plan: true, status: true, trialEnd: true },
  });
  const tier = resolveTier(activeOrgSubscription ?? null);

  const usersOrganizations = await db.query.organization.findMany({
    where: (o, { and, eq, exists, inArray, sql }) =>
      and(
        userIsMemberOfOrg(o.id, session.user.id),
        exists(
          db
            .select({ one: sql`1` })
            .from(subscription)
            .where(
              and(
                eq(subscription.referenceId, o.id),
                inArray(subscription.status, ['active', 'trialing'])
              )
            )
        )
      ),
    columns: {
      isPersonal: true,
      id: true,
    },
    with: { subscription: true },
  });

  // Any subscription row on any of the user's organizations, whatever its
  // status. None at all means a free account, not an inactive one.
  const anySubscription = await db.query.subscription.findFirst({
    where: (s) => userIsMemberOfOrg(s.referenceId, session.user.id),
    columns: { id: true },
  });

  return c.json(
    summarizeSubscription({
      tier,
      activeOrganizationId: session.activeOrganizationId,
      entitledOrgs: usersOrganizations,
      hasAnySubscription: anySubscription !== undefined,
    }),
    200
  );
}

import { createApp } from '@/app';
import db from '@/lib/db';
import { testEnv } from '@/test/env';
import {
  cleanupTestData,
  createTestOrganization,
  createTestUser,
} from '@/test/fixtures';
import { subscription } from '@trylinky/db/schema';
import { randomUUID } from 'node:crypto';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const suffix = randomUUID().slice(0, 8);

let organizationId: string;
let userId: string;
let subscriptionId: string;
const extraOrganizationIds: string[] = [];
const extraSubscriptionIds: string[] = [];
const extraUserIds: string[] = [];

beforeAll(async () => {
  userId = (await createTestUser(`ent-${suffix}`)).id;
  organizationId = (
    await createTestOrganization({ suffix: `ent-${suffix}`, ownerId: userId })
  ).id;
  const [sub] = await db
    .insert(subscription)
    .values({
      plan: 'premium',
      status: 'trialing',
      referenceId: organizationId,
      stripeCustomerId: `cus_ent_${suffix}`,
      trialEnd: new Date(Date.now() + 5 * 86_400_000),
    })
    .returning();
  subscriptionId = sub.id;
});

afterAll(async () => {
  await cleanupTestData({
    subscriptionIds: [subscriptionId, ...extraSubscriptionIds],
    organizationIds: [organizationId, ...extraOrganizationIds],
    userIds: [userId, ...extraUserIds],
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GET /billing/entitlements', () => {
  it('returns 401 without a session', async () => {
    const response = await createApp().request(
      '/billing/entitlements',
      {},
      testEnv()
    );

    expect(response.status).toBe(401);
  });

  it('returns the active org entitlements with trial info', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');

    const response = await createApp().request(
      '/billing/entitlements',
      {},
      testEnv({ user: { id: userId }, activeOrganizationId: organizationId })
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, any>;
    expect(body.tier).toBe('premium');
    expect(body.trial.active).toBe(true);
    expect(body.trial.daysLeft).toBe(5);
    expect(body.limits.blocksPerPage).toBe(100);
  });

  it('entitles a free organisation whose owner belongs to a team org', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');

    const freeOrg = await createTestOrganization({
      suffix: `ent-free-${suffix}`,
      ownerId: userId,
    });
    const teamOrg = await createTestOrganization({
      suffix: `ent-team-${suffix}`,
      ownerId: userId,
    });
    extraOrganizationIds.push(freeOrg.id, teamOrg.id);
    const [freeSub] = await db
      .insert(subscription)
      .values({
        plan: 'freeLegacy',
        status: 'canceled',
        referenceId: freeOrg.id,
        stripeCustomerId: `cus_ent_free_${suffix}`,
      })
      .returning();
    const [teamSub] = await db
      .insert(subscription)
      .values({
        plan: 'team',
        status: 'active',
        referenceId: teamOrg.id,
        stripeCustomerId: `cus_ent_team_${suffix}`,
      })
      .returning();
    extraSubscriptionIds.push(freeSub.id, teamSub.id);

    const response = await createApp().request(
      '/billing/entitlements',
      {},
      testEnv({ user: { id: userId }, activeOrganizationId: freeOrg.id })
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, any>;
    expect(body.tier).toBe('premium');
    expect(body.limits).toEqual({ pages: 100, blocksPerPage: 100 });
    expect(body.features.analytics).toBe(true);
    expect(body.features.verification).toBe(true);
  });

  // The editor hides every upgrade prompt when the paywall is off; it can
  // only do that if the API says so. Before this flag existed a free org on
  // an unenforced deployment was indistinguishable from an enforced one by
  // `tier`, so the "Upgrade to Premium" upsell showed for features the user
  // already had.
  it('reports whether the paywall is enforced', async () => {
    // A user of their own: the shared one belongs to a team org above,
    // which would make every org of theirs premium.
    const freeUserId = (await createTestUser(`ent-pw-${suffix}`)).id;
    extraUserIds.push(freeUserId);
    const freeOrg = await createTestOrganization({
      suffix: `ent-pw-${suffix}`,
      ownerId: freeUserId,
    });
    extraOrganizationIds.push(freeOrg.id);
    const request = () =>
      createApp().request(
        '/billing/entitlements',
        {},
        testEnv({ user: { id: freeUserId }, activeOrganizationId: freeOrg.id })
      );

    vi.stubEnv('PAYWALL_ENFORCED', '');
    const off = (await (await request()).json()) as Record<string, any>;
    expect(off.tier).toBe('free');
    expect(off.paywallEnforced).toBe(false);
    expect(off.features.analytics).toBe(true);

    vi.stubEnv('PAYWALL_ENFORCED', 'true');
    const on = (await (await request()).json()) as Record<string, any>;
    expect(on.tier).toBe('free');
    expect(on.paywallEnforced).toBe(true);
    expect(on.features.analytics).toBe(false);
  });
});

import { createApp } from '@/app';
import db from '@/lib/db';
import { testEnv } from '@/test/env';
import {
  cleanupTestData,
  createTestOrganization,
  createTestUser,
} from '@/test/fixtures';
import { page, subscription } from '@trylinky/db/schema';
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

vi.mock('@/lib/posthog', () => ({ createPosthogClient: () => null }));

const suffix = randomUUID().slice(0, 8);
let organizationId: string;
let userId: string;
let subscriptionId: string;
let pageId: string;
let paidOrganizationId: string;
let paidSubscriptionId: string;

beforeAll(async () => {
  userId = (await createTestUser(`an-${suffix}`)).id;
  organizationId = (
    await createTestOrganization({ suffix: `an-${suffix}`, ownerId: userId })
  ).id;
  const [sub] = await db
    .insert(subscription)
    .values({
      plan: 'freeLegacy',
      status: 'canceled',
      referenceId: organizationId,
      stripeCustomerId: `cus_an_${suffix}`,
    })
    .returning();
  subscriptionId = sub.id;
  const [row] = await db
    .insert(page)
    .values({
      slug: `an-page-${suffix}`,
      config: [],
      publishedAt: new Date(),
      organizationId,
      // Older than the 3-day minimum so only the plan gate can block it.
      createdAt: new Date(Date.now() - 10 * 86_400_000),
    })
    .returning();
  pageId = row.id;
  paidOrganizationId = (
    await createTestOrganization({
      suffix: `an-paid-${suffix}`,
      ownerId: userId,
    })
  ).id;
  const [paidSub] = await db
    .insert(subscription)
    .values({
      plan: 'premium',
      status: 'active',
      referenceId: paidOrganizationId,
      stripeCustomerId: `cus_an_paid_${suffix}`,
    })
    .returning();
  paidSubscriptionId = paidSub.id;
});

afterAll(async () => {
  await cleanupTestData({
    pageIds: [pageId],
    subscriptionIds: [subscriptionId, paidSubscriptionId],
    organizationIds: [organizationId, paidOrganizationId],
    userIds: [userId],
  });
});

afterEach(() => vi.unstubAllEnvs());

describe('GET /analytics/pages/:pageId', () => {
  it('returns 402 for a free org before any Tinybird call', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');

    // A 200 here would mean the gate is missing or placed after the age check.
    const response = await createApp().request(
      `/analytics/pages/${pageId}`,
      {},
      testEnv({ user: { id: userId }, activeOrganizationId: organizationId })
    );

    expect(response.status).toBe(402);
    const body = (await response.json()) as Record<string, any>;
    expect(body.error.feature).toBe('analytics');
  });

  it("gates on the page's own org even when a paid org is active", async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');

    const response = await createApp().request(
      `/analytics/pages/${pageId}`,
      {},
      testEnv({
        user: { id: userId },
        activeOrganizationId: paidOrganizationId,
      })
    );

    expect(response.status).toBe(402);
  });

  // Without a Tinybird key (abtme.nyc) or when Tinybird fails, the handler
  // used to answer 200 `{ stats: null, locations: null }`, which the editor's
  // Analytics tab dereferenced (`stats.totals`) and crashed on.
  it('answers ANALYTICS_UNAVAILABLE when Tinybird is not configured', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', '');
    vi.stubEnv('TINYBIRD_API_KEY', '');

    const response = await createApp().request(
      `/analytics/pages/${pageId}`,
      {},
      testEnv({ user: { id: userId }, activeOrganizationId: organizationId })
    );

    expect(response.status).toBe(503);
    const body = (await response.json()) as Record<string, any>;
    expect(body.error.code).toBe('ANALYTICS_UNAVAILABLE');
  });

  it('answers ANALYTICS_UNAVAILABLE when Tinybird fails', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', '');
    vi.stubEnv('TINYBIRD_API_KEY', 'test-key');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 500 }));

    try {
      const response = await createApp().request(
        `/analytics/pages/${pageId}`,
        {},
        testEnv({ user: { id: userId }, activeOrganizationId: organizationId })
      );

      expect(response.status).toBe(503);
      const body = (await response.json()) as Record<string, any>;
      expect(body.error.code).toBe('ANALYTICS_UNAVAILABLE');
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('returns stats and an empty locations list when only locations fail', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', '');
    vi.stubEnv('TINYBIRD_API_KEY', 'test-key');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) =>
        String(input).includes('page_analytics_stats')
          ? new Response(
              JSON.stringify({
                data: [
                  { date: '2026-01-01', total_views: 3, unique_visitors: 2 },
                ],
              }),
              { status: 200 }
            )
          : new Response('{}', { status: 500 })
      );

    try {
      const response = await createApp().request(
        `/analytics/pages/${pageId}`,
        {},
        testEnv({ user: { id: userId }, activeOrganizationId: organizationId })
      );

      expect(response.status).toBe(200);
      const body = (await response.json()) as Record<string, any>;
      expect(body.stats.totals).toEqual({ views: 3, uniqueVisitors: 2 });
      expect(body.locations).toEqual([]);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

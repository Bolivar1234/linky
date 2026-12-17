import { createApp } from '@/app';
import db from '@/lib/db';
import { testEnv } from '@/test/env';
import {
  cleanupTestData,
  createTestBlock,
  createTestOrganization,
  createTestPage,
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

vi.mock('@/lib/posthog', () => ({ createPosthogClient: () => null }));
vi.mock('@/lib/revalidate', () => ({
  revalidatePageCache: vi.fn(async () => undefined),
  pageIdCacheTag: (id: string) => `page-id-${id}`,
  pageSlugCacheTag: (slug: string, domain: string) =>
    `page-slug-${slug}-${domain}`,
}));

const suffix = randomUUID().slice(0, 8);

let organizationId: string;
let userId: string;
let subscriptionId: string;
let pageId: string;
let pageSlug: string;

beforeAll(async () => {
  userId = (await createTestUser(`lim-${suffix}`)).id;
  organizationId = (
    await createTestOrganization({ suffix: `lim-${suffix}`, ownerId: userId })
  ).id;
  const [sub] = await db
    .insert(subscription)
    .values({
      plan: 'freeLegacy',
      status: 'canceled',
      referenceId: organizationId,
      stripeCustomerId: `cus_lim_${suffix}`,
    })
    .returning();
  subscriptionId = sub.id;

  const testPage = await createTestPage({
    organizationId,
    suffix: `lim-${suffix}`,
  });
  pageId = testPage.id;
  pageSlug = testPage.slug;
  for (let i = 0; i < 6; i += 1) {
    await createTestBlock({ pageId, type: 'content' });
  }
});

afterAll(async () => {
  await cleanupTestData({
    pageIds: [pageId],
    subscriptionIds: [subscriptionId],
    organizationIds: [organizationId],
    userIds: [userId],
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const session = () => ({
  user: { id: userId },
  activeOrganizationId: organizationId,
});

const addBlock = () =>
  createApp().request(
    '/blocks/add',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        block: { id: randomUUID(), type: 'content' },
        pageSlug,
      }),
    },
    testEnv(session())
  );

describe('free plan limits', () => {
  it('refuses a second page with 402 UPGRADE_REQUIRED', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');

    const response = await createApp().request(
      '/pages',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // The gate fires before any insert, so the theme id never has to exist.
        body: JSON.stringify({
          slug: `lim-second-${suffix}`,
          themeId: 'unused',
        }),
      },
      testEnv(session())
    );

    expect(response.status).toBe(402);
    const body = (await response.json()) as Record<string, any>;
    expect(body.error.code).toBe('UPGRADE_REQUIRED');
    expect(body.error.feature).toBe('pages');
  });

  it('refuses a seventh block with 402 UPGRADE_REQUIRED', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');

    const response = await addBlock();

    expect(response.status).toBe(402);
    const body = (await response.json()) as Record<string, any>;
    expect(body.error.feature).toBe('blocks');
  });

  it('allows the same block add when the paywall is not enforced', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'false');

    const response = await addBlock();

    expect(response.status).toBe(200);
  });
});

describe('placement quota', () => {
  it('ignores unconfirmed inserts but allows only one concurrent final slot', async () => {
    vi.stubEnv('PAYWALL_ENFORCED', 'true');
    const fixture = await createTestPage({
      organizationId,
      suffix: 'race-' + suffix,
    });
    try {
      const ids: string[] = [];
      for (let i = 0; i < 5; i++) {
        const b = await createTestBlock({
          pageId: fixture.id,
          type: i === 0 ? 'header' : 'content',
        });
        ids.push(b.id);
      }
      const app = createApp();
      const post = (path: string, data: object) =>
        app.request(
          path,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(data),
          },
          testEnv(session())
        );
      const root = '/pages/' + fixture.id;
      const add = (id: string) =>
        post('/blocks/add', {
          block: { id, type: 'content' },
          pageSlug: fixture.slug,
        });
      const save = (list: string[]) => {
        const items = list.map((i, y) => ({ i, x: 0, y, w: 12, h: 6 }));
        return post(root + '/layout', { newLayout: { sm: items, xxs: items } });
      };
      const usage = async () => {
        const response = await app.request(
          root + '/blocks',
          {},
          testEnv(session())
        );
        return response.json() as Promise<{
          placedBlockCount: number;
          blocks: { config: { pendingPlacement?: boolean } }[];
        }>;
      };
      const first = randomUUID(),
        second = randomUUID();
      expect((await add(first)).status).toBe(200);
      expect((await usage()).placedBlockCount).toBe(5);
      expect((await add(second)).status).toBe(200);
      expect((await save([...ids, first, second])).status).toBe(402);
      expect((await usage()).placedBlockCount).toBe(5);
      const replies = await Promise.all([
        save([...ids, first]),
        save([...ids, second]),
      ]);
      expect(replies.map((r) => r.status).sort()).toEqual([200, 402]);
      const denied = replies.find((r) => r.status === 402)!;
      expect(await denied.json()).toMatchObject({
        error: { feature: 'blocks', code: 'UPGRADE_REQUIRED' },
      });
      const result = await usage();
      expect(result.placedBlockCount).toBe(6);
      expect(
        result.blocks.filter((b) => b.config.pendingPlacement)
      ).toHaveLength(1);
      expect((await add(randomUUID())).status).toBe(402);
      const winner = replies[0].status === 200 ? first : second;
      expect((await save([winner, ...ids])).status).toBe(200);
    } finally {
      await cleanupTestData({ pageIds: [fixture.id] });
    }
  });
});

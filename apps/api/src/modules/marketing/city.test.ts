import { createApp } from '@/app';
import db from '@/lib/db';
import {
  createTestBlock,
  createTestOrganization,
  createTestPage,
  cleanupTestData,
} from '@/test/fixtures';
import { page } from '@trylinky/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';

const app = createApp();
const pageIds: string[] = [],
  organizationIds: string[] = [];
const now = Date.now();
const publishedAt = new Date(now - 10000);
beforeAll(async () => {
  for (const city of ['nyc', 'candidate', 'both', 'neither']) {
    const suffix = city + randomUUID().slice(0, 8);
    const org = await createTestOrganization({ suffix });
    organizationIds.push(org.id);
    const p = await createTestPage({
      organizationId: org.id,
      suffix,
      publishedAt,
    });
    pageIds.push(p.id);
    await createTestBlock({
      pageId: p.id,
      type: 'header',
      data: { title: city, description: city },
    });
    await db.update(page).set({ isFeatured: true }).where(eq(page.id, p.id));
  }
});
afterAll(async () => {
  await cleanupTestData({ pageIds, organizationIds });
});
const grant = (index: number, city: string) => ({
  city,
  pageId: pageIds[index],
  publishedAt: publishedAt.toISOString(),
  startsAt: new Date(now - 1000).toISOString(),
  expiresAt: new Date(now + 600000).toISOString(),
});
const grants = () => [
  grant(0, 'nyc'),
  grant(1, 'candidate'),
  grant(2, 'nyc'),
  grant(2, 'candidate'),
];
async function check(
  query: string,
  expected: number[],
  config: unknown = grants()
) {
  const env = {
    HYPERDRIVE: { connectionString: process.env.DATABASE_URL as string },
    FEATURED_CITY_GRANTS: config,
  } as unknown as Parameters<typeof app.request>[2];
  const res = await app.request('/marketing/featured-pages' + query, {}, env);
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toContain('no-store');
  if (query === '') expect(res.headers.has('X-Featured-City')).toBe(false);
  if (query === '?city=nyc' || query === '?city=candidate') {
    expect(res.headers.get('X-Featured-City')).toBe(query.slice(6));
  }
  const rows = (await res.json()) as { id: string; expiresAt?: number }[];
  for (const row of rows.filter((r) => pageIds.includes(r.id))) {
    if (query === '') expect(row).not.toHaveProperty('expiresAt');
    else expect(row.expiresAt).toBe(now + 600000);
  }
  expect(
    rows
      .filter((r) => pageIds.includes(r.id))
      .map((r) => r.id)
      .sort()
  ).toEqual(expected.map((i) => pageIds[i]).sort());
}
describe('featured city subset', () => {
  it('preserves the existing unfiltered feed', () => check('', [0, 1, 2, 3]));
  it('selects only approved pages per city', async () => {
    await check('?city=nyc', [0, 2]);
    await check('?city=candidate', [1, 2]);
  });
  it.each([
    '?city=',
    '?city=unknown',
    '?city=nyc&city=candidate',
    '?%63ity=nyc&city=nyc',
    '?city=NYC',
  ])('never falls back to global for %s', (q) => check(q, []));
  it('defaults to empty for absent or malformed configuration', async () => {
    for (const config of [null, {}, [], false, 'nyc', [{ city: 'nyc' }]])
      await check('?city=nyc', [], config);
  });
  it('honors expiry, future starts and publication identity', async () => {
    const g = grant(0, 'nyc');
    for (const patch of [
      { expiresAt: new Date(now - 1).toISOString() },
      { startsAt: new Date(now + 60000).toISOString() },
      { publishedAt: new Date(now - 20000).toISOString() },
    ])
      await check('?city=nyc', [], [{ ...g, ...patch }]);
  });
  it('allows withdrawing one city independently', async () => {
    const remaining = grants().filter((g) => g.city !== 'nyc');
    await check('?city=nyc', [], remaining);
    await check('?city=candidate', [1, 2], remaining);
  });
  it('cannot restore a withdrawn, unpublished, republished or deleted page', async () => {
    const change = async (values: Partial<typeof page.$inferInsert>) => {
      await db.update(page).set(values).where(eq(page.id, pageIds[0]));
    };
    try {
      for (const patch of [
        { isFeatured: false },
        { publishedAt: null },
        { publishedAt: new Date(now) },
        { deletedAt: new Date() },
      ]) {
        await change({ isFeatured: true, publishedAt, ...patch });
        await check('?city=nyc', [2]);
      }
    } finally {
      await change({ isFeatured: true, publishedAt, deletedAt: null });
    }
  });
});

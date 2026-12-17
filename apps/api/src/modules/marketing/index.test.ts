import { createApp } from '@/app';
import db from '@/lib/db';
import { updatePageSettings } from '@/modules/pages/service';
import {
  cleanupTestData,
  createTestBlock,
  createTestOrganization,
  createTestPage,
} from '@/test/fixtures';
import { page } from '@trylinky/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const suffix = randomUUID().slice(0, 8);

const env = {
  HYPERDRIVE: { connectionString: process.env.DATABASE_URL as string },
} as unknown as Parameters<ReturnType<typeof createApp>['request']>[2];

let app: ReturnType<typeof createApp>;
let organizationId: string;
let pageId: string;
let pageSlug: string;

beforeAll(async () => {
  organizationId = (
    await createTestOrganization({ suffix: `marketing-${suffix}` })
  ).id;
  const testPage = await createTestPage({
    organizationId,
    suffix: `marketing-${suffix}`,
  });
  pageId = testPage.id;
  pageSlug = testPage.slug;

  await db.update(page).set({ isFeatured: true }).where(eq(page.id, pageId));

  await createTestBlock({
    pageId,
    type: 'header',
    data: {
      title: 'A featured headline',
      description: 'A featured description',
    },
  });

  app = createApp();
});

afterAll(async () => {
  await cleanupTestData({
    pageIds: [pageId],
    organizationIds: [organizationId],
  });
});

describe('GET /marketing/featured-pages', () => {
  it('returns featured, published pages with their header title and description', async () => {
    const response = await app.request('/marketing/featured-pages', {}, env);

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      id: string;
      slug: string;
      headerTitle: string;
      headerDescription: string;
    }[];

    const found = body.find((entry) => entry.id === pageId);

    expect(found).toEqual({
      id: pageId,
      slug: pageSlug,
      headerTitle: 'A featured headline',
      headerDescription: 'A featured description',
    });
  });

  it('keeps a withdrawn listing out of discovery after republication', async () => {
    const listed = async () => {
      const response = await app.request('/marketing/featured-pages', {}, env);
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toContain('no-store');
      const entries = (await response.json()) as { id: string }[];
      return entries.some((entry) => entry.id === pageId);
    };
    const publish = (published: boolean) =>
      updatePageSettings({
        pageId,
        organizationId,
        pageSlug,
        metaTitle: 'Queens Studio',
        published,
      });

    try {
      expect(await listed()).toBe(true);
      expect(await publish(false)).toMatchObject({ slug: pageSlug });
      expect(await listed()).toBe(false);
      expect(await publish(true)).toMatchObject({ slug: pageSlug });
      const [saved] = await db.select().from(page).where(eq(page.id, pageId));
      expect(saved.publishedAt).not.toBeNull();
      expect(saved.isFeatured).toBe(false);
      expect(await listed()).toBe(false);
    } finally {
      await db
        .update(page)
        .set({ isFeatured: true, publishedAt: new Date() })
        .where(eq(page.id, pageId));
    }
  });

  it.each([
    { isFeatured: false },
    { publishedAt: null },
    { deletedAt: new Date() },
  ])('omits ineligible profiles %o', async (change) => {
    const update = (values: Partial<typeof page.$inferInsert>) =>
      db.update(page).set(values).where(eq(page.id, pageId));
    try {
      await update(change);
      const response = await app.request('/marketing/featured-pages', {}, env);
      expect(response.status).toBe(200);
      const body = (await response.json()) as { id: string }[];
      expect(body.some((entry) => entry.id === pageId)).toBe(false);
    } finally {
      await update({
        isFeatured: true,
        publishedAt: new Date(),
        deletedAt: null,
      });
    }
  });
});

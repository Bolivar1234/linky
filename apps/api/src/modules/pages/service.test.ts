import {
  checkUserHasAccessToPage,
  createNewPage,
  deletePage,
  getPageBlocks,
  updatePageLayout,
} from './service';
import db, { resolveClient } from '@/lib/db';
import {
  cleanupTestData,
  createTestBlock,
  createTestOrganization,
  createTestPage,
  createTestTheme,
  createTestUser,
} from '@/test/fixtures';
import { block, page } from '@trylinky/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const suffix = randomUUID().slice(0, 8);

let ownerId: string;
let strangerId: string;
let organizationId: string;
let strangerOrganizationId: string;
let themeId: string;

// Ids of every page/theme this file creates, gathered as tests run so
// cleanup can delete them all afterward. createNewPage/deletePage create
// pages outside of createTestPage, so their ids are pushed on manually.
const pageIds: string[] = [];
const themeIds: string[] = [];

beforeAll(async () => {
  ownerId = (await createTestUser(`pages-svc-owner-${suffix}`)).id;
  strangerId = (await createTestUser(`pages-svc-stranger-${suffix}`)).id;
  organizationId = (
    await createTestOrganization({ suffix: `pages-svc-${suffix}`, ownerId })
  ).id;
  strangerOrganizationId = (
    await createTestOrganization({
      suffix: `pages-svc-stranger-${suffix}`,
      ownerId: strangerId,
    })
  ).id;
  const theme = await createTestTheme({ createdById: ownerId, organizationId });
  themeId = theme.id;
  themeIds.push(themeId);
});

afterAll(async () => {
  await cleanupTestData({
    pageIds,
    organizationIds: [organizationId, strangerOrganizationId],
    userIds: [ownerId, strangerId],
    themeIds,
  });
});

describe('createNewPage', () => {
  it('creates the page and a header block whose id matches the layout entry', async () => {
    const slug = `pages_svc_create_${suffix}`;

    const result = await createNewPage({ slug, themeId, organizationId });

    expect(result).toEqual({ slug });
    expect('error' in result).toBe(false);

    const [createdPage] = await db
      .select()
      .from(page)
      .where(eq(page.slug, slug));
    expect(createdPage).toBeTruthy();
    pageIds.push(createdPage.id);

    const layout = createdPage.config as Array<{ i: string }>;
    expect(layout).toHaveLength(1);

    const headerBlockId = layout[0].i;

    const blocks = await db
      .select()
      .from(block)
      .where(eq(block.pageId, createdPage.id));
    expect(blocks).toHaveLength(1);
    expect(blocks[0].id).toBe(headerBlockId);
    expect(blocks[0].type).toBe('header');
    expect(blocks[0].data).toMatchObject({
      title: '@' + slug,
      description: '',
      avatar: { src: '' },
    });

    // The mobile layout carries the same header entry.
    expect((createdPage.mobileConfig as Array<{ i: string }>)[0].i).toBe(
      headerBlockId
    );
  });

  it('prevents another user from claiming an existing handle', async () => {
    const slug = `pages_svc_other_owner_${suffix}`;
    const first = await createNewPage({ slug, themeId, organizationId });
    expect(first).toEqual({ slug });
    const [ownedPage] = await db.select().from(page).where(eq(page.slug, slug));
    pageIds.push(ownedPage.id);

    const second = await createNewPage({
      slug,
      themeId,
      organizationId: strangerOrganizationId,
    });

    expect(second).toEqual({
      error: {
        message: 'Page with this slug already exists',
        field: 'pageSlug',
      },
    });
    const [stillOwned] = await db
      .select()
      .from(page)
      .where(eq(page.slug, slug));
    expect(stillOwned.id).toBe(ownedPage.id);
    expect(stillOwned.organizationId).toBe(organizationId);
  });

  it('returns an error object for a slug that already exists', async () => {
    const slug = `pages_svc_dup_${suffix}`;

    const first = await createNewPage({ slug, themeId, organizationId });
    expect('error' in first).toBe(false);
    if (!('error' in first)) {
      const [createdPage] = await db
        .select()
        .from(page)
        .where(eq(page.slug, slug));
      pageIds.push(createdPage.id);
    }

    const second = await createNewPage({ slug, themeId, organizationId });
    expect(second).toEqual({
      error: {
        message: 'Page with this slug already exists',
        field: 'pageSlug',
      },
    });
  });
});

describe('deletePage', () => {
  it('soft-deletes the page, prefixes its slug, and removes its blocks', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-delete-${suffix}`,
    });
    pageIds.push(testPage.id);
    const testBlock = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });

    const result = await deletePage(testPage.id);
    expect(result).toBe(true);

    const [updated] = await db
      .select()
      .from(page)
      .where(eq(page.id, testPage.id));
    expect(updated.deletedAt).not.toBeNull();
    expect(updated.slug.startsWith('DELETED-')).toBe(true);
    expect(updated.slug.endsWith(testPage.slug)).toBe(true);

    const remainingBlocks = await db
      .select()
      .from(block)
      .where(eq(block.id, testBlock.id));
    expect(remainingBlocks).toHaveLength(0);
  });

  it('returns false for a page that is already deleted', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-delete-twice-${suffix}`,
    });
    pageIds.push(testPage.id);

    expect(await deletePage(testPage.id)).toBe(true);
    expect(await deletePage(testPage.id)).toBe(false);
  });
});

describe('checkUserHasAccessToPage', () => {
  it('is true for an org member and false for a stranger', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-access-${suffix}`,
    });
    pageIds.push(testPage.id);

    expect(await checkUserHasAccessToPage(testPage.id, ownerId)).toBe(true);
    expect(await checkUserHasAccessToPage(testPage.id, strangerId)).toBe(false);
  });
});

describe('getPageBlocks', () => {
  it('returns blocks ordered by createdAt ascending', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-blocks-${suffix}`,
    });
    pageIds.push(testPage.id);

    const first = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });
    const second = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });
    const third = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });

    const result = await getPageBlocks(testPage.id);

    expect(result).toBeTruthy();
    expect(result!.blocks.map((b) => b.id)).toEqual([
      first.id,
      second.id,
      third.id,
    ]);
  });

  it('returns null for a deleted page', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-blocks-deleted-${suffix}`,
    });
    pageIds.push(testPage.id);

    expect(await deletePage(testPage.id)).toBe(true);
    expect(await getPageBlocks(testPage.id)).toBeNull();
  });
});

describe('updatePageLayout', () => {
  it('persists independent desktop and mobile positions after a repeated drag save', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-drag-${suffix}`,
    });
    pageIds.push(testPage.id);
    const first = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });
    const second = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });
    const top = { i: first.id, x: 0, y: 0, w: 12, h: 6 };
    const bottom = { ...top, i: second.id, y: 6 };
    const initial = [top, bottom];
    await updatePageLayout(testPage.id, { sm: initial, xxs: initial });
    const moved = {
      sm: [
        { ...top, y: 6 },
        { ...bottom, y: 0 },
      ],
      xxs: initial,
    };
    await updatePageLayout(testPage.id, moved);
    await updatePageLayout(testPage.id, moved);

    const [stored] = await db
      .select()
      .from(page)
      .where(eq(page.id, testPage.id));
    expect(stored.config).toEqual(moved.sm);
    expect(stored.mobileConfig).toEqual(initial);
    const reloaded = await getPageBlocks(testPage.id);
    expect(reloaded?.blocks.map((item) => item.id).sort()).toEqual(
      [first.id, second.id].sort()
    );
  });

  it('filters out layout entries whose id is not a real block on the page', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-layout-${suffix}`,
    });
    pageIds.push(testPage.id);

    const realBlock = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });

    const newLayout = {
      sm: [
        { i: realBlock.id, x: 0, y: 0, w: 12, h: 6 },
        { i: 'not-a-real-block-id', x: 0, y: 6, w: 12, h: 6 },
      ],
      xxs: [{ i: 'also-not-real', x: 0, y: 0, w: 12, h: 6 }],
    };

    const result = await updatePageLayout(testPage.id, newLayout);

    expect(result.id).toBe(testPage.id);
    expect(result.sm).toEqual([{ i: realBlock.id, x: 0, y: 0, w: 12, h: 6 }]);
    // The posted mobile layout left the real block out, so it is appended.
    const appended = { i: realBlock.id, x: 0, y: 10000, w: 12, h: 6 };
    expect(result.xxs).toEqual([appended]);

    const [stored] = await db
      .select()
      .from(page)
      .where(and(eq(page.id, testPage.id), isNull(page.deletedAt)));
    expect(stored.config).toEqual([
      { i: realBlock.id, x: 0, y: 0, w: 12, h: 6 },
    ]);
    expect(stored.mobileConfig).toEqual([appended]);
  });

  // LINKY-12: on production every SELECT goes through Hyperdrive's query
  // cache, which is not invalidated by writes. Right after /blocks/add, a
  // plain SELECT of the page's block ids still returns the list from before
  // the insert. The layout save must not trust such a read, or it drops the
  // block that was just added.
  it('keeps a just-added block even when plain SELECTs return a stale, pre-insert list', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-stale-${suffix}`,
    });
    pageIds.push(testPage.id);

    const existing = await createTestBlock({
      pageId: testPage.id,
      type: 'header',
    });
    const justAdded = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });

    // Every standalone SELECT now answers as if only `existing` exists,
    // which is what a cached Hyperdrive result returns. Writes are untouched.
    const client = resolveClient();
    const staleSelect = vi.spyOn(client, 'select').mockImplementation((() => ({
      from: () => ({
        where: async () => [{ id: existing.id }],
      }),
    })) as never);

    const entries = [
      { i: existing.id, x: 0, y: 0, w: 12, h: 6 },
      { i: justAdded.id, x: 0, y: 6, w: 12, h: 6 },
    ];

    let result: Awaited<ReturnType<typeof updatePageLayout>>;
    try {
      result = await updatePageLayout(testPage.id, {
        sm: entries,
        xxs: entries,
      });
    } finally {
      staleSelect.mockRestore();
    }

    expect(result.sm).toEqual(entries);
    expect(result.xxs).toEqual(entries);

    const [stored] = await db
      .select()
      .from(page)
      .where(eq(page.id, testPage.id));
    expect(stored.config).toEqual(entries);
  });

  // LINKY-12: an editor holding a stale layout (e.g. revalidated through the
  // same query cache) must not be able to orphan a block by saving a move.
  it('appends blocks on the page that the posted layout left out', async () => {
    const testPage = await createTestPage({
      organizationId,
      suffix: `pages-svc-append-${suffix}`,
    });
    pageIds.push(testPage.id);

    const kept = await createTestBlock({ pageId: testPage.id, type: 'header' });
    const leftOut = await createTestBlock({
      pageId: testPage.id,
      type: 'content',
    });

    const posted = [{ i: kept.id, x: 0, y: 0, w: 12, h: 6 }];
    const result = await updatePageLayout(testPage.id, {
      sm: posted,
      xxs: posted,
    });

    const appended = { i: leftOut.id, x: 0, y: 10000, w: 12, h: 6 };
    expect(result.sm).toEqual([...posted, appended]);
    expect(result.xxs).toEqual([...posted, appended]);
  });
});

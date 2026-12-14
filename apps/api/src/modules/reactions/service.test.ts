import {
  MAX_ALLOWED_REACTIONS_PER_IP,
  ReactionPageNotFoundError,
  getReactionsForPageId,
  reactToResource,
} from './service';
import db from '@/lib/db';
import {
  cleanupTestData,
  createTestOrganization,
  createTestPage,
} from '@/test/fixtures';
import { pageReaction } from '@trylinky/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Runs against the real Postgres in DATABASE_URL: the cap is enforced in
// SQL (the upsert), so a mocked client would test nothing that matters.

const suffix = randomUUID().slice(0, 8);
const IP = '198.51.100.21';
const OTHER_IP = '203.0.113.7';

let organizationId: string;
let pageId: string;

beforeAll(async () => {
  organizationId = (
    await createTestOrganization({ suffix: `reactions-${suffix}` })
  ).id;
  pageId = (
    await createTestPage({ organizationId, suffix: `reactions-${suffix}` })
  ).id;
});

afterAll(async () => {
  // Deleting the page cascades to its PageReaction rows.
  await cleanupTestData({
    pageIds: [pageId],
    organizationIds: [organizationId],
  });
});

beforeEach(async () => {
  await db.delete(pageReaction).where(eq(pageReaction.pageId, pageId));
});

describe('reactToResource', () => {
  it('reports the first reaction as 1, not undefined', async () => {
    const result = await reactToResource(pageId, 1, IP, 'love');

    expect(result).toEqual({ total: { love: 1 }, current: { love: 1 } });
  });

  it('applies a debounced click batch and sums totals across IPs', async () => {
    await reactToResource(pageId, 2, OTHER_IP, 'love');
    await reactToResource(pageId, 2, IP, 'love');

    const result = await reactToResource(pageId, 3, IP, 'love');

    expect(result.current.love).toBe(5);
    expect(result.total.love).toBe(7);
  });

  it('clamps an oversized increment to the remaining allowance', async () => {
    await reactToResource(pageId, 14, IP, 'love');

    const result = await reactToResource(pageId, 1_000_000, IP, 'love');

    expect(result.current.love).toBe(MAX_ALLOWED_REACTIONS_PER_IP);
    expect(result.total.love).toBe(MAX_ALLOWED_REACTIONS_PER_IP);
  });

  it('writes nothing once the allowance is used up', async () => {
    await reactToResource(pageId, MAX_ALLOWED_REACTIONS_PER_IP, IP, 'love');
    const [before] = await db
      .select()
      .from(pageReaction)
      .where(eq(pageReaction.pageId, pageId));

    const result = await reactToResource(pageId, 5, IP, 'love');
    const [after] = await db
      .select()
      .from(pageReaction)
      .where(eq(pageReaction.pageId, pageId));

    expect(result.current.love).toBe(MAX_ALLOWED_REACTIONS_PER_IP);
    expect(after.count).toBe(MAX_ALLOWED_REACTIONS_PER_IP);
    expect(after.updatedAt).toEqual(before.updatedAt);
  });

  // The test pool has max: 1, so these interleave rather than run truly in
  // parallel; the clamp itself lives in one atomic upsert either way.
  it('holds the cap across many overlapping requests from one IP', async () => {
    await Promise.all(
      Array.from({ length: 10 }, () => reactToResource(pageId, 5, IP, 'love'))
    );

    const result = await reactToResource(pageId, 1, IP, 'love');
    expect(result.current.love).toBe(MAX_ALLOWED_REACTIONS_PER_IP);
  });

  it('keeps reaction types separate', async () => {
    await reactToResource(pageId, 3, IP, 'love');
    const result = await reactToResource(pageId, 2, IP, 'rocket');

    expect(result).toEqual({ total: { rocket: 2 }, current: { rocket: 2 } });
  });

  it('throws ReactionPageNotFoundError for an unknown page', async () => {
    await expect(
      reactToResource(`missing-${suffix}`, 1, IP, 'love')
    ).rejects.toBeInstanceOf(ReactionPageNotFoundError);
  });
});

describe('getReactionsForPageId', () => {
  it('returns empty maps for a page with no reactions', async () => {
    expect(await getReactionsForPageId({ pageId, ipAddress: IP })).toEqual({
      total: {},
      current: {},
    });
  });

  it("returns every type's total and only the caller's own counts", async () => {
    await reactToResource(pageId, 4, IP, 'love');
    await reactToResource(pageId, 1, OTHER_IP, 'love');
    await reactToResource(pageId, 2, OTHER_IP, 'rocket');

    expect(await getReactionsForPageId({ pageId, ipAddress: IP })).toEqual({
      total: { love: 5, rocket: 2 },
      current: { love: 4 },
    });
  });
});

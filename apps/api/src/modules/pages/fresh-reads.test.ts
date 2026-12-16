import {
  getPageBlocks,
  getPageIdBySlugOrDomain,
  getPageLayoutById,
  getPageSettings,
  getPageThemeById,
} from './service';
import { createApp } from '@/app';
import { resolveClient } from '@/lib/db';
import { getBlockById } from '@/modules/blocks/service';
import {
  cleanupTestData,
  createTestBlock,
  createTestOrganization,
  createTestPage,
  createTestUser,
} from '@/test/fixtures';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// LINKY-12: on the Worker every query goes through Hyperdrive, which caches
// SELECT results for about a minute and does not invalidate them on writes.
// Hyperdrive skips the cache for any query using a volatile/stable function
// such as NOW(). The reads the editor makes right after adding or moving a
// block must carry one, or the editor shows the page as it was a minute ago.

const API_KEY = 'fresh-reads-test-key';
const sent: string[] = [];

const suffix = randomUUID().slice(0, 8);
let ownerId: string;
let organizationId: string;
let pageId: string;
let blockId: string;
let slug: string;
// The pg Client class behind the test database pool (pg is not a direct
// dependency of this package, so reach it through the pool).
type QueryFn = (...args: unknown[]) => unknown;
const ClientProto = (
  resolveClient() as unknown as {
    $client: { Client: { prototype: { query: QueryFn } } };
  }
).$client.Client.prototype;
const original = ClientProto.query;
// Installed before any connection is opened: the db client binds each
// pooled connection's query method when it first wraps it.
ClientProto.query = function (this: unknown, ...args: unknown[]) {
  const first = args[0] as string | { text?: string };
  sent.push(typeof first === 'string' ? first : (first?.text ?? ''));
  return original.apply(this, args);
};

beforeAll(async () => {
  ownerId = (await createTestUser(`fresh-owner-${suffix}`)).id;
  organizationId = (
    await createTestOrganization({ suffix: `fresh-${suffix}`, ownerId })
  ).id;
  const created = await createTestPage({
    organizationId,
    suffix: `fresh-${suffix}`,
  });
  pageId = created.id;
  slug = created.slug;
  blockId = (await createTestBlock({ pageId, type: 'content' })).id;
});

afterAll(async () => {
  ClientProto.query = original;
  await cleanupTestData({
    pageIds: [pageId],
    organizationIds: [organizationId],
    userIds: [ownerId],
  });
});

async function sqlSentBy(run: () => Promise<unknown>) {
  sent.length = 0;
  await run();
  return sent.filter((text) => /select/i.test(text));
}

describe('editor reads bypass the Hyperdrive query cache', () => {
  it.each([
    ['getPageBlocks', () => getPageBlocks(pageId)],
    ['getPageLayoutById', () => getPageLayoutById(pageId)],
    ['getPageThemeById', () => getPageThemeById(pageId)],
    ['getPageSettings', () => getPageSettings(pageId)],
    ['getPageIdBySlugOrDomain', () => getPageIdBySlugOrDomain(slug, '')],
    ['getBlockById', () => getBlockById(blockId)],
  ])('%s sends only queries containing now()', async (_name, run) => {
    const selects = await sqlSentBy(run);

    expect(selects.length).toBeGreaterThan(0);
    for (const text of selects) {
      expect(text).toMatch(/now\(\)/i);
    }
  });

  it('GET /pages/:id/internal/load sends only queries containing now()', async () => {
    vi.stubEnv('INTERNAL_API_KEY', API_KEY);
    try {
      const selects = await sqlSentBy(async () => {
        const res = await createApp().request(
          `/pages/${pageId}/internal/load`,
          { headers: { 'x-api-key': API_KEY } },
          {
            HYPERDRIVE: { connectionString: process.env.DATABASE_URL },
            AUTH_RATE_LIMIT: { limit: async () => ({ success: true }) },
          } as never
        );
        expect(res.status).toBe(200);
      });

      const pageReads = selects.filter((text) => /"Page"/.test(text));
      expect(pageReads.length).toBeGreaterThan(0);
      for (const text of pageReads) {
        expect(text).toMatch(/now\(\)/i);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  // The frontend middleware answers 404 for a slug this says is free, so a
  // cached "free" would 404 a page for a minute after it was created.
  it('GET /pages/internal/slug-availability sends only queries containing now()', async () => {
    const selects = await sqlSentBy(async () => {
      const res = await createApp().request(
        `/pages/internal/slug-availability?slug=${encodeURIComponent(slug)}`,
        {},
        {
          HYPERDRIVE: { connectionString: process.env.DATABASE_URL },
          AUTH_RATE_LIMIT: { limit: async () => ({ success: true }) },
        } as never
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ isAvailable: false });
    });

    expect(selects.length).toBeGreaterThan(0);
    for (const text of selects) {
      expect(text).toMatch(/now\(\)/i);
    }
  });
});

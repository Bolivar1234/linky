import { createNewPage } from './service';
import db from '@/lib/db';
import {
  cleanupTestData,
  createTestOrganization,
  createTestTheme,
  createTestUser,
} from '@/test/fixtures';
import { block, page } from '@trylinky/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';

it('returns a handle conflict to every losing concurrent claim and creates one header', async () => {
  const suffix = randomUUID().slice(0, 8);
  const slug = 'claim_' + suffix;
  const owners = await Promise.all(
    [0, 1].map(async (i) => {
      const key = 'race-' + suffix + '-' + i;
      const user = await createTestUser(key);
      const org = await createTestOrganization({
        suffix: key,
        ownerId: user.id,
      });
      const theme = await createTestTheme({
        createdById: user.id,
        organizationId: org.id,
      });
      return { userId: user.id, organizationId: org.id, themeId: theme.id };
    })
  );
  const pageIds: string[] = [];
  try {
    const claims = await Promise.all(
      owners.map(({ organizationId, themeId }) =>
        createNewPage({ slug, organizationId, themeId })
      )
    );
    const saved = await db.select().from(page).where(eq(page.slug, slug));
    pageIds.push(...saved.map((p) => p.id));
    expect(saved).toHaveLength(1);
    const winner = owners.findIndex(
      (o) => o.organizationId === saved[0].organizationId
    );
    expect(claims[winner]).toEqual({ slug });
    expect(claims[1 - winner]).toEqual({
      error: {
        message: 'Page with this slug already exists',
        field: 'pageSlug',
      },
    });
    const blocks = await db
      .select()
      .from(block)
      .where(eq(block.pageId, saved[0].id));
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe('header');
  } finally {
    await cleanupTestData({
      pageIds,
      organizationIds: owners.map((o) => o.organizationId),
      userIds: owners.map((o) => o.userId),
      themeIds: owners.map((o) => o.themeId),
    });
  }
});

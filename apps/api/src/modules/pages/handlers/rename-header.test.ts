import { updatePageSettings } from '../service';
import db from '@/lib/db';
import {
  createTestOrganization,
  createTestUser,
  createTestPage,
  createTestBlock,
  cleanupTestData,
} from '@/test/fixtures';
import { headerBlockDefaults } from '@trylinky/blocks';
import { block } from '@trylinky/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { it, expect } from 'vitest';

it.each(['starter', 'clean', 'photo', 'bio', 'title'])(
  'renames only unedited starter headers: %s',
  async (mode) => {
    const suffix = randomUUID().slice(0, 8);
    const user = await createTestUser(suffix);
    const org = await createTestOrganization({ ownerId: user.id, suffix });
    const profile = await createTestPage({ organizationId: org.id, suffix });
    try {
      const data = { ...headerBlockDefaults, title: '@' + profile.slug };
      if (mode === 'clean' || mode === 'photo') {
        data.description = '';
        data.avatar = {
          src: mode === 'photo' ? 'https://example.com/photo.jpg' : '',
        };
      }
      if (mode === 'bio') data.description = 'My studio';
      if (mode === 'title') data.title = 'My studio';
      const header = await createTestBlock({
        pageId: profile.id,
        type: 'header',
        data,
      });
      for (const slug of ['first_' + suffix, 'next_' + suffix]) {
        const result = await updatePageSettings({
          pageId: profile.id,
          organizationId: org.id,
          pageSlug: slug,
          metaTitle: 'Studio',
          published: true,
        });
        expect(result).toMatchObject({ slug });
        const [row] = await db
          .select()
          .from(block)
          .where(eq(block.id, header.id));
        expect(row.data).toEqual(
          mode === 'starter' || mode === 'clean'
            ? { ...data, title: '@' + slug }
            : data
        );
      }
    } finally {
      await cleanupTestData({
        userIds: [user.id],
        organizationIds: [org.id],
        pageIds: [profile.id],
      });
    }
  }
);

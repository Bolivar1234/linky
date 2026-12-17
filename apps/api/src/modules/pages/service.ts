import { isPlaced } from '../blocks/placement';
import db from '@/lib/db';
import { freshRead, userIsMemberOfOrg } from '@/lib/db-predicates';
import { makeId } from '@/modules/pages/utils';
import { captureException } from '@sentry/cloudflare';
import { headerBlockDefaults } from '@trylinky/blocks';
import {
  isForbiddenSlug,
  isReservedSlug,
  regexSlug,
} from '@trylinky/common/slugs';
import { block, page } from '@trylinky/db/schema';
import { randomUUID } from 'crypto';
import { and, count, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';

type LayoutEntry = { i: string; [key: string]: unknown };

function filterLayoutToWellFormedEntries(layout: unknown): LayoutEntry[] {
  if (!Array.isArray(layout)) return [];
  // A replayed entry must not create a second position for one block.
  // Keep the first position independently for each breakpoint.
  const seen = new Set<string>();
  return (layout as LayoutEntry[]).filter((entry) => {
    if (!entry || typeof entry.i !== 'string' || seen.has(entry.i))
      return false;
    seen.add(entry.i);
    return true;
  });
}

function filterLayoutToBlockIds(
  layout: unknown,
  validIds: Set<string>
): LayoutEntry[] {
  return filterLayoutToWellFormedEntries(layout).filter((entry) =>
    validIds.has(entry.i)
  );
}

async function getValidBlockIds(pageId: string): Promise<Set<string>> {
  const blocks = await db
    .select({ id: block.id })
    .from(block)
    .where(and(eq(block.pageId, pageId), isPlaced(block.config), freshRead()));
  return new Set(blocks.map((b) => b.id));
}

export async function getPageLayoutById(pageId: string) {
  const [row, validIds] = await Promise.all([
    db.query.page.findFirst({
      where: (p, { and, eq }) => and(eq(p.id, pageId), freshRead()),
      columns: {
        config: true,
        mobileConfig: true,
        publishedAt: true,
        organizationId: true,
      },
    }),
    getValidBlockIds(pageId),
  ]);

  if (!row) return null;

  return {
    ...row,
    config: filterLayoutToBlockIds(row.config, validIds),
    mobileConfig: filterLayoutToBlockIds(row.mobileConfig, validIds),
  };
}

export async function getPageThemeById(pageId: string) {
  const row = await db.query.page.findFirst({
    where: (p, { and, eq, isNull }) =>
      and(eq(p.id, pageId), isNull(p.deletedAt), freshRead()),
    columns: { publishedAt: true, organizationId: true },
    with: { theme: true },
  });

  return row ?? null;
}

export async function getPageIdBySlugOrDomain(slug: string, domain: string) {
  if (!slug && !domain) {
    return null;
  }

  const row = await db.query.page.findFirst({
    where: (p, { and, eq, isNull }) =>
      and(
        eq(p.slug, slug),
        domain ? eq(p.customDomain, decodeURIComponent(domain)) : undefined,
        isNull(p.deletedAt),
        freshRead()
      ),
    columns: { id: true },
  });

  return row?.id;
}

export async function getPageBlocks(pageId: string) {
  const row = await db.query.page.findFirst({
    where: (p, { and, eq, isNull }) =>
      and(eq(p.id, pageId), isNull(p.deletedAt), freshRead()),
    columns: { organizationId: true, publishedAt: true },
    with: {
      blocks: {
        columns: {
          id: true,
          data: true,
          type: true,
          config: true,
          integrationId: true,
        },
        orderBy: (b, { asc }) => [asc(b.createdAt)],
      },
    },
  });

  return row ?? null;
}

export async function getPagesForOrganizationId(organizationId: string) {
  return db
    .select({ id: page.id, slug: page.slug })
    .from(page)
    .where(and(eq(page.organizationId, organizationId), isNull(page.deletedAt)))
    .orderBy(desc(page.createdAt));
}

export async function getPageSettings(pageId: string) {
  const row = await db.query.page.findFirst({
    where: (p, { and, eq, isNull }) =>
      and(eq(p.id, pageId), isNull(p.deletedAt), freshRead()),
    columns: {
      organizationId: true,
      id: true,
      publishedAt: true,
      slug: true,
      metaTitle: true,
      metaDescription: true,
      backgroundImage: true,
      themeId: true,
      verifiedAt: true,
    },
  });

  return row ?? null;
}

/**
 * The saved layout for one breakpoint, computed inside the UPDATE itself:
 * the posted entries that are blocks on the page, in their posted order,
 * followed by any block on the page the posted layout left out (placed at
 * the bottom; the grid compacts it upward).
 *
 * Production reads go through Hyperdrive, which caches SELECT results (60s
 * by default, plus 15s stale-while-revalidate) and does not invalidate them
 * on writes. The old code read the page's block ids with a separate SELECT,
 * got the list from before the block was inserted, and dropped the new block
 * from the saved layout: the row existed but never rendered (LINKY-12).
 * Hyperdrive never caches a write, so these subqueries see current rows.
 * Appending missing blocks also means an editor holding a stale layout (for
 * example after revalidating GET /layout through the same cache) cannot
 * orphan a block by saving a move.
 */
function layoutForBlocksOf(entries: LayoutEntry[], pageId: string) {
  const posted = sql`${JSON.stringify(entries)}::jsonb`;

  return sql`coalesce((
    select jsonb_agg(e.value order by e.ordinality)
    from jsonb_array_elements(${posted}) with ordinality as e(value, ordinality)
    where e.value->>'i' in (
      select ${block.id} from ${block} where ${block.pageId} = ${pageId} and ${isPlaced(block.config)}
    )
  ), '[]'::jsonb) || coalesce((
    select jsonb_agg(
      jsonb_build_object('i', ${block.id}, 'x', 0, 'y', 10000, 'w', 12, 'h', 6)
      order by ${block.createdAt}
    )
    from ${block}
    where ${block.pageId} = ${pageId}
      and ${isPlaced(block.config)}
      and ${block.id} not in (
        select e.value->>'i' from jsonb_array_elements(${posted}) as e(value)
      )
  ), '[]'::jsonb)`;
}

export class BlockLimitExceeded extends Error {}

export async function updatePageLayout(
  pageId: string,
  newLayout: { sm: any; xxs: any },
  blockLimit?: number
) {
  const sm = filterLayoutToWellFormedEntries(newLayout.sm);
  const xxs = filterLayoutToWellFormedEntries(newLayout.xxs);

  // Only the editor that has seen the insert can place its ID in both
  // breakpoints. A stale move must never adopt an unconfirmed insert.
  const mobile = new Set(xxs.map((entry) => entry.i));
  const placed = sm.map((entry) => entry.i).filter((id) => mobile.has(id));
  return db.transaction(async (tx) => {
    if (placed.length) {
      // Serialize confirmations on this page. The add endpoint is only a
      // preflight: two tabs can both reserve the last slot.
      await tx
        .select({ id: page.id })
        .from(page)
        .where(eq(page.id, pageId))
        .for('update');
      const confirmed = await tx
        .update(block)
        .set({ config: sql`${block.config} - 'pendingPlacement'` })
        .where(
          and(
            eq(block.pageId, pageId),
            inArray(block.id, placed),
            sql`${block.config}->>'pendingPlacement' = 'true'`
          )
        )
        .returning({ id: block.id });
      // Over-limit pages may still be rearranged. Only a new placement
      // consumes capacity, including placed but unedited templates.
      if (confirmed.length && blockLimit !== undefined) {
        const [usage] = await tx
          .select({ total: count() })
          .from(block)
          .where(
            and(eq(block.pageId, pageId), isPlaced(block.config), freshRead())
          );
        if (usage.total > blockLimit) throw new BlockLimitExceeded();
      }
    }
    const [updatedPage] = await tx
      .update(page)
      .set({
        config: layoutForBlocksOf(sm, pageId),
        mobileConfig: layoutForBlocksOf(xxs, pageId),
      })
      .where(eq(page.id, pageId))
      .returning({
        id: page.id,
        config: page.config,
        mobileConfig: page.mobileConfig,
      });

    return {
      id: updatedPage.id,
      sm: updatedPage.config,
      xxs: updatedPage.mobileConfig,
    };
  });
}

export async function checkUserHasAccessToPage(pageId: string, userId: string) {
  const [{ count: pages }] = await db
    .select({ count: count() })
    .from(page)
    .where(
      and(eq(page.id, pageId), userIsMemberOfOrg(page.organizationId, userId))
    );

  return pages > 0;
}

export async function createNewPage({
  slug,
  themeId,
  organizationId,
}: {
  slug: string;
  themeId: string;
  organizationId: string;
}) {
  if (!slug.match(regexSlug)) {
    return { error: { message: 'Slug is invalid', field: 'pageSlug' } };
  }

  if (isForbiddenSlug(slug)) {
    return { error: { message: 'Slug is forbidden', field: 'pageSlug' } };
  }

  if (isReservedSlug(slug)) {
    return {
      error: {
        message: 'Slug is reserved - reach out on twitter to request this',
        field: 'pageSlug',
      },
    };
  }

  const headerSectionId = randomUUID();
  const layout = [
    {
      h: 6,
      i: headerSectionId,
      w: 12,
      x: 0,
      y: 0,
      moved: false,
      static: false,
    },
  ];

  try {
    // Page and its header block land together or not at all.
    const newPage = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(page)
        .values({
          organizationId,
          slug,
          publishedAt: new Date(),
          themeId,
          metaTitle: `@${slug}`,
          config: layout,
          mobileConfig: layout,
        })
        // A competing claim can arrive between an availability check and this insert.
        .onConflictDoNothing({ target: page.slug })
        .returning({ id: page.id, slug: page.slug });

      if (!created) {
        return {
          error: {
            message: 'Page with this slug already exists',
            field: 'pageSlug',
          },
        };
      }

      await tx.insert(block).values({
        id: headerSectionId,
        pageId: created.id,
        type: 'header',
        config: {},
        // New profiles start with their meaningful handle and no public starter
        // copy or stock avatar. Keep the rest of the defaults for header behavior.
        data: {
          ...headerBlockDefaults,
          title: `@${slug}`,
          description: '',
          avatar: { src: '' },
        },
      });

      return { slug: created.slug };
    });

    return newPage;
  } catch (error) {
    captureException(error);
    console.log('error', error);
    return { error: { message: 'Error creating page' } };
  }
}

export async function updatePageSettings({
  pageId,
  organizationId,
  pageSlug,
  metaTitle,
  published,
}: {
  pageId: string;
  organizationId: string;
  pageSlug: string;
  metaTitle: string;
  published: boolean;
}): Promise<
  | { slug: string; previousSlug: string }
  | { error: { message: string; field?: 'pageSlug' | 'metaTitle' } }
> {
  const current = await db.query.page.findFirst({
    where: (p, { and, eq, isNull }) =>
      and(
        eq(p.id, pageId),
        isNull(p.deletedAt),
        eq(p.organizationId, organizationId),
        freshRead()
      ),
    columns: { id: true, slug: true },
  });

  if (!current) {
    return { error: { message: 'Page not found' } };
  }

  if (!metaTitle) {
    return {
      error: { message: 'Please provide a page title', field: 'metaTitle' },
    };
  }

  if (current.slug !== pageSlug) {
    if (!pageSlug.match(regexSlug)) {
      return { error: { message: 'Slug is invalid', field: 'pageSlug' } };
    }

    if (isForbiddenSlug(pageSlug)) {
      return { error: { message: 'Slug is forbidden', field: 'pageSlug' } };
    }

    if (isReservedSlug(pageSlug)) {
      return {
        error: {
          message: 'Slug is reserved - reach out on twitter to request this',
          field: 'pageSlug',
        },
      };
    }

    const existing = await db.query.page.findFirst({
      where: (p, { and, eq, isNull }) =>
        and(eq(p.slug, pageSlug), isNull(p.deletedAt)),
      columns: { id: true },
    });

    if (existing) {
      return {
        error: {
          message: 'Page with this slug already exists',
          field: 'pageSlug',
        },
      };
    }
  }

  const updated = await db.transaction(async (tx) => {
    const [saved] = await tx
      .update(page)
      .set({
        metaTitle,
        slug: pageSlug,
        publishedAt: published ? new Date() : null,
        // A later republish must not silently restore a withdrawn listing.
        ...(!published ? { isFeatured: false } : {}),
      })
      .where(
        and(
          eq(page.id, current.id),
          eq(page.slug, current.slug),
          eq(page.organizationId, organizationId),
          isNull(page.deletedAt)
        )
      )
      .returning({ id: page.id });

    if (!saved) return false;
    if (current.slug !== pageSlug) {
      // Only replace the exact starter template. An edited bio or title is creator content.
      const original = { ...headerBlockDefaults, title: `@${current.slug}` };
      const cleanStarter = {
        ...original,
        description: '',
        avatar: { src: '' },
      };
      await tx
        .update(block)
        .set({
          data: sql`jsonb_set(${block.data}, '{title}', to_jsonb(${'@' + pageSlug}::text))`,
        })
        .where(
          and(
            eq(block.pageId, pageId),
            eq(block.type, 'header'),
            or(eq(block.data, original), eq(block.data, cleanStarter))
          )
        );
    }
    return true;
  });
  if (!updated)
    return { error: { message: 'Page changed. Reload before saving again.' } };
  return { slug: pageSlug, previousSlug: current.slug };
}

export async function deletePage(pageId: string) {
  const row = await db.query.page.findFirst({
    where: (p, { and, eq, isNull }) =>
      and(eq(p.id, pageId), isNull(p.deletedAt)),
    columns: { id: true, slug: true },
    with: { blocks: { columns: { id: true } } },
  });

  if (!row) {
    return false;
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(page)
        .set({
          deletedAt: new Date(),
          slug: `DELETED-${makeId(4)}-${row.slug}`,
        })
        .where(eq(page.id, pageId));

      const blockIds = row.blocks.map((b) => b.id);
      if (blockIds.length > 0) {
        await tx.delete(block).where(inArray(block.id, blockIds));
      }
    });
  } catch (error) {
    captureException(error);
    return false;
  }

  return true;
}

import { isPublicBlock, sampleFields, hasCreatorContent } from './placement';
import db from '@/lib/db';
import { freshRead, pageOwnedByUser } from '@/lib/db-predicates';
import { isAdminUser } from '@/lib/roles';
import { blocks, Blocks } from '@trylinky/blocks';
import type { User } from '@trylinky/db';
import { block, page } from '@trylinky/db/schema';
import { and, type AnyColumn, count, eq, sql } from 'drizzle-orm';

export async function getBlockById(blockId: string) {
  const row = await db.query.block.findFirst({
    where: (b, { and, eq }) => and(eq(b.id, blockId), freshRead()),
    columns: { id: true, type: true, data: true, config: true },
    with: {
      page: { columns: { organizationId: true, publishedAt: true } },
      integration: { columns: { id: true, type: true, createdAt: true } },
    },
  });

  return row ?? null;
}

export async function createBlock(
  newBlock: { type: string; id: string },
  pageSlug: string
) {
  const defaultData = blocks[newBlock.type as Blocks].defaults;

  return db.transaction(async (tx) => {
    // Prisma's `connect: { slug }` did this lookup implicitly.
    const target = await tx.query.page.findFirst({
      where: (p, { eq }) => eq(p.slug, pageSlug),
      columns: { id: true },
    });

    if (!target) {
      throw new Error('Page not found');
    }

    const [created] = await tx
      .insert(block)
      .values({
        type: newBlock.type,
        id: newBlock.id,
        config: {
          pendingPlacement: true,
          ...(sampleFields.has(newBlock.type) ? { pendingContent: true } : {}),
        },
        data: defaultData,
        pageId: target.id,
      })
      .returning();

    return created;
  });
}

export async function getEnabledBlocks(user: Pick<User, 'role'>) {
  if (!user) {
    return [];
  }

  const enabledBlocks: Blocks[] = [];

  Object.entries(blocks).forEach(([key, blockDefinition]) => {
    if (blockDefinition.isBeta) {
      if (isAdminUser(user)) {
        enabledBlocks.push(key as Blocks);
      }
    } else {
      enabledBlocks.push(key as Blocks);
    }
  });

  return enabledBlocks;
}

export async function checkUserHasAccessToBlock(
  blockId: string,
  userId: string
) {
  const [{ count: matches }] = await db
    .select({ count: count() })
    .from(block)
    .where(and(eq(block.id, blockId), pageOwnedByUser(block.pageId, userId)));

  return matches > 0;
}

function layoutWithout(column: AnyColumn, blockId: string) {
  return sql`case when jsonb_typeof(${column}) = 'array' then coalesce((
    select jsonb_agg(e.value order by e.ordinality)
    from jsonb_array_elements(${column}) with ordinality as e(value, ordinality)
    where e.value->>'i' is distinct from ${blockId}
  ), '[]'::jsonb) else ${column} end`;
}

export async function deleteBlockById(id: string, userId: string) {
  const userHasAccess = await checkUserHasAccessToBlock(id, userId);

  if (!userHasAccess) {
    // Returning the error meant the caller saw a truthy value it ignored and
    // the delete went ahead anyway.
    throw new Error('User does not have access to this block');
  }

  // Delete and layout strip land together or not at all.
  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(block)
      .where(eq(block.id, id))
      .returning({ pageId: block.pageId });

    if (!deleted) {
      return;
    }

    // Strip the entry in the UPDATE itself, from both breakpoints. Reading
    // the layout with a SELECT first went through Hyperdrive's query cache,
    // so a stale layout (missing a block added in the last minute) could be
    // written back over the real one (LINKY-12).
    await tx
      .update(page)
      .set({
        config: layoutWithout(page.config, id),
        mobileConfig: layoutWithout(page.mobileConfig, id),
      })
      .where(eq(page.id, deleted.pageId));
  });
}

export async function updateBlockData(blockId: string, newData: object) {
  const existing = await db.query.block.findFirst({
    where: (b, { eq }) => eq(b.id, blockId),
    columns: { type: true },
  });

  if (!existing) {
    throw new Error('Block not found');
  }
  const schema = blocks[existing.type as Blocks].schema;

  if (!schema) {
    throw new Error('Block schema not found');
  }

  try {
    const parsedData = await schema.validate(newData, { strict: true });

    const [updatedBlock] = await db
      .update(block)
      .set({
        data: parsedData,
        ...(hasCreatorContent(
          existing.type,
          parsedData,
          blocks[existing.type as Blocks].defaults
        )
          ? {
              config: sql`case when ${block.config}->>'pendingContent' = 'true' then ${block.config} - 'pendingContent' else ${block.config} end`,
            }
          : {}),
      })
      .where(eq(block.id, blockId))
      .returning();

    return updatedBlock;
  } catch {
    throw new Error('Error updating block data');
  }
}

/**
 * True when `blockId` is the page's last header. Only that one is protected
 * from deletion (LINKY-14): failed adds left duplicate headers on some pages,
 * and refusing every header delete meant they could only be removed in SQL.
 */
export async function isOnlyHeaderOnPage(
  pageId: string,
  blockId: string
): Promise<boolean> {
  const [{ others }] = await db
    .select({ others: count() })
    .from(block)
    .where(
      and(
        eq(block.pageId, pageId),
        eq(block.type, 'header'),
        isPublicBlock(block.config),
        sql`${block.id} <> ${blockId}`,
        freshRead()
      )
    );
  return others === 0;
}

import db from '@/lib/db';
import { captureException } from '@sentry/cloudflare';
import { pageReaction } from '@trylinky/db/schema';
import { and, eq, sql } from 'drizzle-orm';

export const MAX_ALLOWED_REACTIONS_PER_IP = 16;

export const REACTION_TYPES = [
  'love',
  'thumbs-up',
  'thumbs-down',
  'smiley',
  'rocket',
] as const;

export type ReactionType = (typeof REACTION_TYPES)[number];

// Clients that predate configurable reactions send no reactionType
export const DEFAULT_REACTION_TYPE: ReactionType = 'love';

type ReactionCounts = { [reactionType: string]: number };

export class ReactionPageNotFoundError extends Error {
  constructor(pageId: string) {
    super(`Page ${pageId} not found`);
    this.name = 'ReactionPageNotFoundError';
  }
}

/** Postgres foreign_key_violation; drizzle wraps the pg error in `cause`. */
function isForeignKeyViolation(error: unknown): boolean {
  const code = (e: unknown) => (e as { code?: unknown } | null)?.code;
  return (
    code(error) === '23503' ||
    code((error as { cause?: unknown } | null)?.cause) === '23503'
  );
}

/**
 * Page totals are SUM(count) over every visitor's row; `current` is the
 * calling IP's own rows. One query, one round trip.
 */
async function readCounts({
  pageId,
  ipAddress,
  reactionType,
}: {
  pageId: string;
  ipAddress: string;
  reactionType?: string;
}): Promise<{ total: ReactionCounts; current: ReactionCounts }> {
  const rows = await db
    .select({
      reactionType: pageReaction.reactionType,
      total: sql<number>`sum(${pageReaction.count})::int`,
      current: sql<number>`coalesce(sum(${pageReaction.count}) filter (where ${pageReaction.ipAddress} = ${ipAddress}), 0)::int`,
    })
    .from(pageReaction)
    .where(
      reactionType
        ? and(
            eq(pageReaction.pageId, pageId),
            eq(pageReaction.reactionType, reactionType)
          )
        : eq(pageReaction.pageId, pageId)
    )
    .groupBy(pageReaction.reactionType);

  const total: ReactionCounts = {};
  const current: ReactionCounts = {};

  for (const row of rows) {
    total[row.reactionType] = row.total;
    if (row.current > 0) {
      current[row.reactionType] = row.current;
    }
  }

  return { total, current };
}

export async function getReactionsForPageId({
  pageId,
  ipAddress,
}: {
  pageId: string;
  ipAddress: string;
}): Promise<{ total: ReactionCounts; current: ReactionCounts }> {
  try {
    return await readCounts({ pageId, ipAddress });
  } catch (error) {
    console.error('Error getting reactions', error);
    captureException(error);
    return { total: {}, current: {} };
  }
}

/**
 * Adds `increment` reactions for one visitor, clamped to the per-IP
 * allowance inside the upsert itself. Concurrent requests from the same IP
 * serialize on the row lock, so they cannot jointly exceed the cap (the
 * DynamoDB version read the count first and could race past it).
 *
 * Throws ReactionPageNotFoundError when the page does not exist.
 */
export async function reactToResource(
  pageId: string,
  increment: number,
  ipAddress: string,
  reactionType: ReactionType = DEFAULT_REACTION_TYPE
): Promise<{ total: ReactionCounts; current: ReactionCounts }> {
  const firstWrite = Math.min(
    Math.max(increment, 0),
    MAX_ALLOWED_REACTIONS_PER_IP
  );

  if (firstWrite > 0) {
    try {
      await db
        .insert(pageReaction)
        .values({ pageId, ipAddress, reactionType, count: firstWrite })
        .onConflictDoUpdate({
          target: [
            pageReaction.pageId,
            pageReaction.ipAddress,
            pageReaction.reactionType,
          ],
          set: {
            count: sql`least("PageReaction"."count" + excluded."count", ${MAX_ALLOWED_REACTIONS_PER_IP})`,
            updatedAt: new Date(),
          },
          // At the cap already: leave the row (and updatedAt) untouched.
          setWhere: sql`"PageReaction"."count" < ${MAX_ALLOWED_REACTIONS_PER_IP}`,
        });
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ReactionPageNotFoundError(pageId);
      }

      console.error('Error updating reactions', error);
      captureException(error);
      throw error;
    }
  }

  const counts = await readCounts({ pageId, ipAddress, reactionType });

  return {
    total: { [reactionType]: counts.total[reactionType] ?? 0 },
    current: { [reactionType]: counts.current[reactionType] ?? 0 },
  };
}

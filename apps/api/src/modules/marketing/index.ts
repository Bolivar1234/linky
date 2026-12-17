import { isPublicBlock } from '../blocks/placement';
import type { AppBindings } from '@/env';
import db from '@/lib/db';
import { freshRead } from '@/lib/db-predicates';
import type { Context } from 'hono';
import { Hono } from 'hono';
import { z } from 'zod';

type JsonObject = Record<string, unknown>;

const cityName = z
  .string()
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const cityGrants = z
  .array(
    z.object({
      city: cityName,
      pageId: z.string().min(1),
      publishedAt: z.string().datetime(),
      startsAt: z.string().datetime(),
      expiresAt: z.string().datetime(),
    })
  )
  .max(100);

const marketingRoutes = new Hono<AppBindings>();

marketingRoutes.get('/featured-pages', getFeaturedPagesHandler);

async function getFeaturedPagesHandler(c: Context<AppBindings>) {
  // City membership can only narrow the public feed. Never trust a page's
  // editable metadata or infer membership from its domain or slug.
  const cities = new URL(c.req.url).searchParams.getAll('city');
  const scoped = cities.length > 0;
  const allowed = new Map<string, Map<number, number>>();
  if (scoped) {
    if (cities.length !== 1 || !cityName.safeParse(cities[0]).success)
      return c.json([], 200);
    // Let clients distinguish an empty scoped result from a legacy global feed.
    c.header('X-Featured-City', cities[0]);
    const grants = cityGrants.safeParse(c.env.FEATURED_CITY_GRANTS);
    if (!grants.success) return c.json([], 200);
    const now = Date.now();
    for (const grant of grants.data) {
      if (
        grant.city !== cities[0] ||
        !(
          Date.parse(grant.startsAt) <= now && now < Date.parse(grant.expiresAt)
        )
      )
        continue;
      const publications =
        allowed.get(grant.pageId) ?? new Map<number, number>();
      const version = Date.parse(grant.publishedAt);
      publications.set(
        version,
        Math.max(publications.get(version) ?? 0, Date.parse(grant.expiresAt))
      );
      allowed.set(grant.pageId, publications);
    }
    if (!allowed.size) return c.json([], 200);
  }
  const pages = await db.query.page.findMany({
    where: (p, { and, isNull, isNotNull, eq, inArray }) =>
      and(
        isNull(p.deletedAt),
        isNotNull(p.publishedAt),
        eq(p.isFeatured, true),
        scoped ? inArray(p.id, [...allowed.keys()]) : undefined,
        freshRead()
      ),
    orderBy: (p, { desc }) => [desc(p.updatedAt)],
    columns: { id: true, slug: true, publishedAt: true },
    with: {
      blocks: {
        where: (b, { eq, and }) =>
          and(eq(b.type, 'header'), isPublicBlock(b.config)),
      },
    },
  });

  const featuredPages = pages
    .map((featured) => {
      const expiresAt =
        featured.publishedAt &&
        allowed.get(featured.id)?.get(featured.publishedAt.getTime());
      if (scoped && (!expiresAt || expiresAt <= Date.now())) return null;
      const headerBlock = featured.blocks[0];

      if (!headerBlock) {
        return null;
      }

      const data = headerBlock.data as JsonObject | null;

      return {
        ...(expiresAt ? { expiresAt } : {}),
        id: featured.id,
        slug: featured.slug,
        headerTitle: data?.title,
        headerDescription: data?.description,
      };
    })
    .filter(Boolean);

  return c.json(featuredPages, 200);
}

export default marketingRoutes;

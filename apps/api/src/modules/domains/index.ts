import { normaliseHostname } from './hostname';
import type { AppBindings } from '@/env';
import {
  CloudflareHostnameError,
  createCloudflareHostnames,
  getCloudflareHostnameConfig,
  type CloudflareHostnames,
  type CustomHostname,
} from '@/lib/cloudflare-hostnames';
import db from '@/lib/db';
import {
  pageIdCacheTag,
  pageSlugCacheTag,
  revalidatePageCache,
} from '@/lib/revalidate';
import { upgradeRequired } from '@/lib/upgrade-required';
import { requireSession } from '@/middleware/authenticate';
import { getEntitlementsForOrganization } from '@/modules/billing/entitlements';
import { checkUserHasAccessToPage } from '@/modules/pages/service';
import { tbValidator } from '@hono/typebox-validator';
import { captureException } from '@sentry/cloudflare';
import { page } from '@trylinky/db/schema';
import { and, eq, isNull, ne } from 'drizzle-orm';
import type { Context } from 'hono';
import { Hono } from 'hono';
// Built with `typebox`, NOT `@sinclair/typebox` — see pages/index.ts.
import { Type } from 'typebox';

const STATUS_THROTTLE_MS = 5000;

const connectBodySchema = Type.Object({ hostname: Type.String() });

/** Test seam: route tests replace the Cloudflare client. */
let clientOverride: CloudflareHostnames | null = null;
export function setCloudflareHostnamesForTest(c: CloudflareHostnames | null) {
  clientOverride = c;
}

function getClient(): CloudflareHostnames | null {
  if (clientOverride) return clientOverride;
  const config = getCloudflareHostnameConfig();
  return config ? createCloudflareHostnames(config) : null;
}

function notConfigured(c: Context<AppBindings>) {
  return c.json(
    {
      error: {
        code: 'NOT_CONFIGURED',
        message: 'Custom domains are not enabled on this instance.',
      },
    },
    501
  );
}

function cloudflareError(c: Context<AppBindings>, err: unknown) {
  if (err instanceof CloudflareHostnameError) {
    if (err.code === 'AUTH' || err.code === 'UPSTREAM') captureException(err);
    return c.json(
      { error: { code: err.code, message: err.message } },
      err.httpStatus as 400 | 404 | 409 | 429 | 502
    );
  }
  throw err;
}

type PageDomainRow = {
  customDomain: string | null;
  customDomainCloudflareId: string | null;
  customDomainStatus: string | null;
  customDomainInfo: unknown;
  customDomainCheckedAt: Date | null;
};

type StoredInfo = Omit<CustomHostname, 'id' | 'hostname' | 'status'>;

function payload(row: PageDomainRow, entitled: boolean) {
  if (!row.customDomain) return { domain: null };
  const info = (row.customDomainInfo ?? {}) as Partial<StoredInfo>;
  const stored = row.customDomainStatus ?? 'PENDING';
  return {
    domain: {
      hostname: row.customDomain,
      // PAUSED is derived, never stored: active domain on a lapsed plan.
      status: stored === 'ACTIVE' && !entitled ? 'PAUSED' : stored,
      hostnameStatus: info.hostnameStatus ?? null,
      sslStatus: info.sslStatus ?? null,
      ownershipVerified: info.ownershipVerified ?? false,
      cnameTarget: info.cnameTarget ?? null,
      records: info.records ?? [],
      errors: info.errors ?? [],
      checkedAt: row.customDomainCheckedAt?.toISOString() ?? null,
      entitled,
    },
  };
}

const domainSelect = {
  customDomain: page.customDomain,
  customDomainCloudflareId: page.customDomainCloudflareId,
  customDomainStatus: page.customDomainStatus,
  customDomainInfo: page.customDomainInfo,
  customDomainCheckedAt: page.customDomainCheckedAt,
};

function infoOf(h: CustomHostname): StoredInfo {
  const { id: _id, hostname: _h, status: _s, ...rest } = h;
  return rest;
}

export const domainsRoutes = new Hono<AppBindings>();

domainsRoutes.get('/:pageId/domain', async (c) => {
  const session = requireSession(c);
  const pageId = c.req.param('pageId');
  const client = getClient();
  if (!client) return notConfigured(c);
  if (!(await checkUserHasAccessToPage(pageId, session.user.id))) {
    return c.json({ error: { message: 'Not found' } }, 404);
  }

  const [row] = await db
    .select(domainSelect)
    .from(page)
    .where(and(eq(page.id, pageId), isNull(page.deletedAt)));
  if (!row) return c.json({ error: { message: 'Not found' } }, 404);

  const entitlements = await getEntitlementsForOrganization(
    session.activeOrganizationId,
    session.user.id
  );
  const entitled = entitlements.features.customDomain;

  const fresh =
    row.customDomainCheckedAt &&
    Date.now() - row.customDomainCheckedAt.getTime() < STATUS_THROTTLE_MS;
  if (!row.customDomain || !row.customDomainCloudflareId || fresh) {
    return c.json(payload(row, entitled), 200);
  }

  let host: CustomHostname;
  try {
    host = await client.get(row.customDomainCloudflareId);
  } catch (err) {
    if (err instanceof CloudflareHostnameError && err.code === 'NOT_FOUND') {
      // Deleted out-of-band in Cloudflare.
      const [updated] = await db
        .update(page)
        .set({
          customDomainStatus: 'ERROR',
          customDomainInfo: {
            ...((row.customDomainInfo as object) ?? {}),
            errors: [
              'Domain is no longer attached. Remove it and add it again.',
            ],
          },
          customDomainCheckedAt: new Date(),
        })
        .where(eq(page.id, pageId))
        .returning(domainSelect);
      return c.json(payload(updated, entitled), 200);
    }
    return cloudflareError(c, err);
  }

  const [updated] = await db
    .update(page)
    .set({
      customDomainStatus: host.status,
      customDomainInfo: infoOf(host),
      customDomainCheckedAt: new Date(),
    })
    .where(eq(page.id, pageId))
    .returning(domainSelect);

  if (host.status === 'ACTIVE' && row.customDomainStatus !== 'ACTIVE') {
    void revalidatePageCache([pageIdCacheTag(pageId)]);
  }
  return c.json(payload(updated, entitled), 200);
});

domainsRoutes.post(
  '/:pageId/domain',
  tbValidator('json', connectBodySchema),
  async (c) => {
    const session = requireSession(c);
    const pageId = c.req.param('pageId');
    const client = getClient();
    if (!client) return notConfigured(c);
    if (!(await checkUserHasAccessToPage(pageId, session.user.id))) {
      return c.json({ error: { message: 'Not found' } }, 404);
    }

    const parsed = normaliseHostname(
      c.req.valid('json').hostname,
      process.env.NEXT_PUBLIC_ROOT_DOMAIN
    );
    if (!parsed.ok) {
      return c.json(
        { error: { code: 'INVALID_HOSTNAME', message: parsed.reason } },
        400
      );
    }

    const entitlements = await getEntitlementsForOrganization(
      session.activeOrganizationId,
      session.user.id
    );
    if (!entitlements.features.customDomain) {
      return upgradeRequired(c, 'customDomain', {
        organizationId: session.activeOrganizationId,
        userId: session.user.id,
        tier: entitlements.tier,
      });
    }

    const [current] = await db
      .select({ customDomain: page.customDomain })
      .from(page)
      .where(and(eq(page.id, pageId), isNull(page.deletedAt)));
    if (!current) return c.json({ error: { message: 'Not found' } }, 404);
    if (current.customDomain) {
      return c.json(
        {
          error: {
            code: 'DOMAIN_EXISTS',
            message: 'Remove the current domain first.',
          },
        },
        409
      );
    }

    const [taken] = await db
      .select({ id: page.id })
      .from(page)
      .where(and(eq(page.customDomain, parsed.hostname), ne(page.id, pageId)));
    if (taken) {
      return c.json(
        {
          error: {
            code: 'HOSTNAME_TAKEN',
            message: 'This domain is already connected to an abtme.nyc page.',
          },
        },
        409
      );
    }

    let host: CustomHostname;
    try {
      host = await client.create(parsed.hostname);
    } catch (err) {
      return cloudflareError(c, err);
    }

    let row: PageDomainRow;
    try {
      [row] = await db
        .update(page)
        .set({
          customDomain: host.hostname,
          customDomainCloudflareId: host.id,
          customDomainStatus: host.status,
          customDomainInfo: infoOf(host),
          customDomainCheckedAt: new Date(),
        })
        .where(eq(page.id, pageId))
        .returning(domainSelect);
    } catch (err) {
      // Don't leave an orphan hostname in Cloudflare if the write fails.
      await client.remove(host.id).catch(() => undefined);
      throw err;
    }

    void revalidatePageCache([
      pageIdCacheTag(pageId),
      pageSlugCacheTag('unknown', host.hostname),
    ]);
    return c.json(payload(row, true), 200);
  }
);

domainsRoutes.delete('/:pageId/domain', async (c) => {
  const session = requireSession(c);
  const pageId = c.req.param('pageId');
  const client = getClient();
  if (!client) return notConfigured(c);
  if (!(await checkUserHasAccessToPage(pageId, session.user.id))) {
    return c.json({ error: { message: 'Not found' } }, 404);
  }

  const [row] = await db
    .select(domainSelect)
    .from(page)
    .where(and(eq(page.id, pageId), isNull(page.deletedAt)));
  if (!row) return c.json({ error: { message: 'Not found' } }, 404);

  if (row.customDomainCloudflareId) {
    try {
      await client.remove(row.customDomainCloudflareId);
    } catch (err) {
      return cloudflareError(c, err);
    }
  }

  await db
    .update(page)
    .set({
      customDomain: null,
      customDomainCloudflareId: null,
      customDomainStatus: null,
      customDomainInfo: null,
      customDomainCheckedAt: null,
    })
    .where(eq(page.id, pageId));

  void revalidatePageCache([
    pageIdCacheTag(pageId),
    ...(row.customDomain
      ? [pageSlugCacheTag('unknown', row.customDomain)]
      : []),
  ]);
  return c.json({ domain: null }, 200);
});

export default domainsRoutes;

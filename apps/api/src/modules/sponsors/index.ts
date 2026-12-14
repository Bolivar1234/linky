import {
  createSponsor,
  deleteSponsor,
  listActiveSponsors,
  listAllSponsors,
} from './service';
import type { AppBindings } from '@/env';
import { adminOnly } from '@/middleware/require-admin';
import { tbValidator } from '@hono/typebox-validator';
import { Hono } from 'hono';
import { createFactory } from 'hono/factory';
// `typebox`, not `@sinclair/typebox`: see the note in forms/index.ts.
import { Type } from 'typebox';

// http(s) only: these end up in an <a href> and <img src> on public pages, so
// `javascript:` and `data:` URLs must never get in.
const HTTP_URL = '^https?://[^\\s]+$';

export const createSponsorBodySchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 200 }),
  logo: Type.String({ pattern: HTTP_URL, maxLength: 2048 }),
  link: Type.String({ pattern: HTTP_URL, maxLength: 2048 }),
  package: Type.String({ minLength: 1, maxLength: 50 }),
  startDate: Type.String({ minLength: 1, maxLength: 64 }),
  endDate: Type.String({ minLength: 1, maxLength: 64 }),
});

function parseHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

const factory = createFactory<AppBindings, '/'>();

const createSponsorHandlers = factory.createHandlers(
  adminOnly,
  tbValidator('json', createSponsorBodySchema),
  async (c) => {
    const body = c.req.valid('json');

    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return c.json(
        { error: { message: 'startDate and endDate must be ISO dates' } },
        400
      );
    }
    if (endDate.getTime() <= startDate.getTime()) {
      return c.json(
        { error: { message: 'endDate must be after startDate' } },
        400
      );
    }
    if (!parseHttpUrl(body.logo) || !parseHttpUrl(body.link)) {
      return c.json(
        { error: { message: 'logo and link must be http(s) URLs' } },
        400
      );
    }

    const created = await createSponsor({
      name: body.name.trim(),
      logo: body.logo,
      link: body.link,
      package: body.package.trim(),
      startDate,
      endDate,
    });

    return c.json(created, 201);
  }
);

const sponsorsRoutes = new Hono<AppBindings>();

// Public: the sponsor strip on the marketing site reads this. Short shared
// cache; the strip itself also revalidates on the Next side.
sponsorsRoutes.get('/active', async (c) => {
  const sponsors = await listActiveSponsors();
  c.header('Cache-Control', 'public, max-age=60');
  return c.json({ sponsors }, 200);
});

// Admin only: list, add, remove.
sponsorsRoutes.get('/', adminOnly, async (c) => {
  return c.json({ sponsors: await listAllSponsors() }, 200);
});

sponsorsRoutes.post('/', ...createSponsorHandlers);

sponsorsRoutes.delete('/:sponsorId', adminOnly, async (c) => {
  if (!(await deleteSponsor(c.req.param('sponsorId')))) {
    return c.json({ error: { message: 'Sponsor not found' } }, 404);
  }

  return c.json({ success: true }, 200);
});

export default sponsorsRoutes;

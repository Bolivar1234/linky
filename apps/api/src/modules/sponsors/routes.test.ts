import { createApp } from '@/app';
import db from '@/lib/db';
import { testEnv } from '@/test/env';
import { cleanupTestData, createTestUser } from '@/test/fixtures';
import { sponsor } from '@trylinky/db/schema';
import { eq, like } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const suffix = randomUUID().slice(0, 8);
let adminId: string;
let memberId: string;

const asAdmin = () =>
  testEnv({ user: { id: adminId }, activeOrganizationId: '' });
const asMember = () =>
  testEnv({ user: { id: memberId }, activeOrganizationId: '' });

const day = 24 * 60 * 60 * 1000;
const validBody = (overrides: Record<string, unknown> = {}) => ({
  name: `Route sponsor ${suffix}`,
  logo: 'https://cdn.example.com/logo.png',
  link: 'https://example.com',
  package: 'gold',
  startDate: new Date(Date.now() - day).toISOString(),
  endDate: new Date(Date.now() + day).toISOString(),
  ...overrides,
});

const post = (body: unknown, env = asAdmin()) =>
  createApp().request(
    '/sponsors',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    },
    env
  );

beforeAll(async () => {
  adminId = (await createTestUser(`sp-admin-${suffix}`, { role: 'admin' })).id;
  memberId = (await createTestUser(`sp-member-${suffix}`)).id;
});

afterAll(async () => {
  await db.delete(sponsor).where(like(sponsor.name, `%${suffix}%`));
  await cleanupTestData({ userIds: [adminId, memberId] });
});

describe('sponsors admin routes', () => {
  it('rejects anonymous callers with 401, before validating the body', async () => {
    const response = await post({}, testEnv());
    expect(response.status).toBe(401);
  });

  it('rejects signed-in non-admins with 403', async () => {
    const response = await post(validBody(), asMember());
    expect(response.status).toBe(403);

    const list = await createApp().request('/sponsors', {}, asMember());
    expect(list.status).toBe(403);
  });

  it('lets an admin add, list and remove a sponsor', async () => {
    const created = await post(validBody());
    expect(created.status).toBe(201);
    const body = (await created.json()) as { id: string; name: string };
    expect(body.name).toBe(`Route sponsor ${suffix}`);

    const list = await createApp().request('/sponsors', {}, asAdmin());
    expect(list.status).toBe(200);
    const { sponsors } = (await list.json()) as { sponsors: { id: string }[] };
    expect(sponsors.map((s) => s.id)).toContain(body.id);

    const removed = await createApp().request(
      `/sponsors/${body.id}`,
      { method: 'DELETE' },
      asAdmin()
    );
    expect(removed.status).toBe(200);
    expect(
      await db.select().from(sponsor).where(eq(sponsor.id, body.id))
    ).toHaveLength(0);

    const again = await createApp().request(
      `/sponsors/${body.id}`,
      { method: 'DELETE' },
      asAdmin()
    );
    expect(again.status).toBe(404);
  });

  it('does not let a non-admin delete', async () => {
    const response = await createApp().request(
      `/sponsors/${randomUUID()}`,
      { method: 'DELETE' },
      asMember()
    );
    expect(response.status).toBe(403);
  });

  it.each([
    ['a javascript: link', { link: 'javascript:alert(1)' }],
    ['a data: logo', { logo: 'data:image/png;base64,AAAA' }],
    ['an unparseable date', { startDate: 'not-a-date' }],
    [
      'endDate before startDate',
      {
        startDate: new Date(Date.now() + day).toISOString(),
        endDate: new Date(Date.now() - day).toISOString(),
      },
    ],
    ['an empty name', { name: '' }],
  ])('rejects %s with 400', async (_label, overrides) => {
    const response = await post(validBody(overrides));
    expect(response.status).toBe(400);
  });
});

describe('GET /sponsors/active (public)', () => {
  it('returns active sponsors only, with public fields, without a session', async () => {
    const activeName = `Active public ${suffix}`;
    const futureName = `Future public ${suffix}`;
    await post(validBody({ name: activeName }));
    await post(
      validBody({
        name: futureName,
        startDate: new Date(Date.now() + day).toISOString(),
        endDate: new Date(Date.now() + 2 * day).toISOString(),
      })
    );

    const response = await createApp().request(
      '/sponsors/active',
      {},
      testEnv()
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60');

    const { sponsors } = (await response.json()) as {
      sponsors: Record<string, unknown>[];
    };
    const names = sponsors.map((s) => s.name);
    expect(names).toContain(activeName);
    expect(names).not.toContain(futureName);

    const mine = sponsors.find((s) => s.name === activeName)!;
    expect(Object.keys(mine).sort()).toEqual(
      ['id', 'link', 'logo', 'name', 'package'].sort()
    );
  });
});

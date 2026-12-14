import { createApp } from '@/app';
import { testEnv } from '@/test/env';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/posthog', () => ({ createPosthogClient: () => null }));

afterEach(() => vi.unstubAllEnvs());

const session = { user: { id: 'u1' }, activeOrganizationId: 'o1' };
const call = (method: string, body?: unknown) =>
  createApp().request(
    '/pages/p1/domain',
    {
      method,
      headers: { 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    },
    testEnv(session as never)
  );

describe('/pages/:pageId/domain when Cloudflare is not configured', () => {
  it.each([
    ['GET', undefined],
    ['POST', { hostname: 'links.example.com' }],
    ['DELETE', undefined],
  ])('%s returns 501 NOT_CONFIGURED', async (method, body) => {
    vi.stubEnv('CLOUDFLARE_API_TOKEN', '');
    vi.stubEnv('CLOUDFLARE_ZONE_ID', '');
    vi.stubEnv('CLOUDFLARE_FALLBACK_ORIGIN', '');

    const res = await call(method, body);

    expect(res.status).toBe(501);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe('NOT_CONFIGURED');
  });
});

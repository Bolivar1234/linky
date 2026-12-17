import { createApp } from '@/app';
import { describe, expect, it } from 'vitest';

// LINKY-12: the editor only recognises a failed save when the body carries
// `{ error: { message } }`. Errors thrown out of handlers used to reach
// Hono's default handler and come back as plain text, so an unauthenticated
// block add or layout save read as a success in the editor.
const env = {
  HYPERDRIVE: { connectionString: process.env.DATABASE_URL as string },
  AUTH_RATE_LIMIT: {
    limit: async () => ({ success: true }),
  },
} as unknown as Parameters<ReturnType<typeof createApp>['request']>[2];

const post = (path: string, body: unknown) =>
  createApp().request(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    env
  );

describe('API error responses', () => {
  it('answers an unauthenticated block add with a JSON 401', async () => {
    const response = await post('/blocks/add', {
      block: { id: '00000000-0000-4000-8000-000000000000', type: 'content' },
      pageSlug: 'daniel',
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: { message: 'Unauthorized' },
    });
  });

  it('answers an unauthenticated layout save with a JSON 401', async () => {
    const response = await post(
      '/pages/00000000-0000-4000-8000-000000000000/layout',
      { newLayout: { sm: [], xxs: [] } }
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: { message: 'Unauthorized' },
    });
  });

  it('answers a missing internal API key with a JSON 401', async () => {
    const response = await createApp().request(
      '/pages/internal/slug-or-domain?slug=daniel&domain=abtme.nyc',
      {},
      env
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: { message: 'Unauthorized' },
    });
  });

  it('answers an unknown route with a JSON 404', async () => {
    const response = await createApp().request('/no-such-route', {}, env);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { message: 'Not found' },
    });
  });
});

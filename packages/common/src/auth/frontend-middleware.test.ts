// Lives here because apps/frontend has no test runner; exercises the
// frontend middleware's host routing (www alias vs. custom domains).
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let middleware: (req: NextRequest) => Promise<Response>;

beforeAll(async () => {
  // The middleware reads the root domain at module load.
  process.env.NEXT_PUBLIC_ROOT_DOMAIN = 'abtme.nyc';
  // A non-literal specifier keeps tsc (rootDir) from pulling the app file in.
  const path = '../../../../apps/frontend/middleware';
  middleware = (await import(/* @vite-ignore */ path)).default;
});

function request(url: string) {
  return new NextRequest(url, { headers: { host: new URL(url).host } });
}

describe('middleware host routing', () => {
  it('redirects www to the root domain, keeping path and query', async () => {
    const res = await middleware(
      request('https://www.abtme.nyc/somebody?ref=ig')
    );
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe(
      'https://abtme.nyc/somebody?ref=ig'
    );
  });

  it('redirects the www homepage to the root homepage', async () => {
    const res = await middleware(request('https://www.abtme.nyc/'));
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://abtme.nyc/');
  });

  it('rewrites root-domain profile paths to the [domain]/[slug] route', async () => {
    const res = await middleware(request('https://abtme.nyc/somebody'));
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'https://abtme.nyc/abtme.nyc/somebody'
    );
  });

  it('still treats other hosts as customer custom domains', async () => {
    const res = await middleware(request('https://links.example.com/'));
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'https://links.example.com/links.example.com/unknown'
    );
  });
});

describe('middleware www redirect with a port in the root domain', () => {
  it('keeps the root domain port (local dev)', async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = 'localhost:3000';
    const path = '../../../../apps/frontend/middleware';
    const localMiddleware = (await import(/* @vite-ignore */ path)).default;
    const res = await localMiddleware(
      request('http://www.localhost:3000/somebody?x=1')
    );
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/somebody?x=1'
    );
  });
});

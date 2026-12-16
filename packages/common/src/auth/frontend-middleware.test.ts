// Lives here because apps/frontend has no test runner; exercises the
// frontend middleware's host routing (www alias vs. custom domains).
import { NextRequest } from 'next/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

let middleware: (req: NextRequest) => Promise<Response>;
let matcher: RegExp;

beforeAll(async () => {
  // The middleware reads the root domain at module load.
  process.env.NEXT_PUBLIC_ROOT_DOMAIN = 'abtme.nyc';
  process.env.NEXT_PUBLIC_API_URL = 'https://api.abtme.nyc';
  // A non-literal specifier keeps tsc (rootDir) from pulling the app file in.
  const path = '../../../../apps/frontend/middleware';
  const mod = await import(/* @vite-ignore */ path);
  middleware = mod.default;
  matcher = new RegExp(`^${mod.config.matcher[0]}$`);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Stub the API's slug-availability answer the middleware consults. */
function slugAvailability(isAvailable: boolean | Error) {
  const fetchMock = vi.fn(async () => {
    if (isAvailable instanceof Error) throw isAvailable;
    return Response.json({ isAvailable });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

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

  it('keeps www redirects on HTTPS behind a TLS proxy', async () => {
    const res = await middleware(
      request('http://www.abtme.nyc/queens_studio_demo?ref=ig')
    );
    expect(res.headers.get('location')).toBe(
      'https://abtme.nyc/queens_studio_demo?ref=ig'
    );
  });

  it('keeps the editor handoff on the public host behind a proxy', async () => {
    const res = await middleware(
      new NextRequest('http://localhost:3000/?ref=ig', {
        headers: {
          host: 'abtme.nyc',
          cookie: '__Secure-better-auth.session_token=test',
        },
      })
    );
    expect(res.headers.get('location')).toBe('https://abtme.nyc/login?ref=ig');
  });

  it('redirects the www homepage to the root homepage', async () => {
    const res = await middleware(request('https://www.abtme.nyc/'));
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://abtme.nyc/');
  });

  it('rewrites root-domain profile paths to the [domain]/[slug] route', async () => {
    slugAvailability(false);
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

describe('root domain homepage and app routes', () => {
  it('serves the original marketing homepage without a browser redirect', async () => {
    vi.stubEnv('NEXT_PUBLIC_MARKETING_URL', 'https://marketing.example.org');
    const res = await middleware(request('https://abtme.nyc/?ref=ig'));
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'https://marketing.example.org/i?ref=ig'
    );
  });

  it.each([undefined, 'https://abtme.nyc'])(
    'uses the local homepage without a separate marketing host (%s)',
    async (origin) => {
      vi.stubEnv('NEXT_PUBLIC_MARKETING_URL', origin);
      const res = await middleware(request('https://abtme.nyc/'));
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    }
  );

  it.each(['__Secure-better-auth.session_token', 'better-auth.session_token'])(
    'still sends signed-in visitors (%s) at the root on to /login',
    async (cookie) => {
      const res = await middleware(
        new NextRequest('https://abtme.nyc/?ref=ig', {
          headers: { host: 'abtme.nyc', cookie: `${cookie}=abc.def` },
        })
      );
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe(
        'https://abtme.nyc/login?ref=ig'
      );
    }
  );

  it('leaves /e/* to the editor route', () => {
    expect(matcher.test('/e/somebody')).toBe(false);
    expect(matcher.test('/e')).toBe(false);
  });

  // /signup was rewritten to the profile route and rendered "claim this
  // username" with a 200.
  it('leaves /signup to the app route instead of the profile rewrite', () => {
    expect(matcher.test('/signup')).toBe(false);
    expect(matcher.test('/signup/')).toBe(false);
    expect(matcher.test('/login')).toBe(false);
  });

  it('still routes usernames that merely start with an app route', () => {
    expect(matcher.test('/somebody')).toBe(true);
    expect(matcher.test('/signupqueen')).toBe(true);
  });
});

describe('unknown usernames', () => {
  // The profile route streams its shell before notFound() runs, so in a
  // production build an unknown username rendered the 404 card with a 200.
  // A rewrite can't carry a 404 status, so it targets a path no route
  // matches; Next then answers with a real 404 (checked on a prod build).
  it('routes to an unmatched path when no page owns the slug', async () => {
    const fetchMock = slugAvailability(true);
    const res = await middleware(request('https://abtme.nyc/nobody-here'));
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'https://abtme.nyc/abtme.nyc/nobody-here/__no-such-page'
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.abtme.nyc/pages/internal/slug-availability?slug=nobody-here',
      expect.anything()
    );
  });

  it('renders normally when the slug is taken', async () => {
    slugAvailability(false);
    const res = await middleware(request('https://abtme.nyc/somebody'));
    expect(res.status).toBe(200);
  });

  it('fails open when the API is unreachable', async () => {
    slugAvailability(new Error('network down'));
    const res = await middleware(request('https://abtme.nyc/somebody'));
    expect(res.status).toBe(200);
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'https://abtme.nyc/abtme.nyc/somebody'
    );
  });

  it('does not look up nested profile paths', async () => {
    const fetchMock = slugAvailability(true);
    const res = await middleware(
      request('https://abtme.nyc/somebody/opengraph-image')
    );
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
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

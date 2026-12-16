import { MiddlewareConfig, NextRequest, NextResponse } from 'next/server';

export const runtime = 'experimental-edge';

export const config: MiddlewareConfig = {
  matcher: [
    /*
     * Match all paths except for:
     * 1. /api routes
     * 2. /_next (Next.js internals)
     * 3. /i (internal pages)
     * 4. /_static (inside /public)
     * 5. all root files inside /public (e.g. /favicon.ico)
     * 6. _vercel
     * 7. assets
     */
    '/((?!api/|_next/|i/|_static/|_vercel|e(?=/|$)|edit|invite|login(?=/|$)|signup(?=/|$)|new|new-api|assets|[\\w-]+\\.\\w+).*)',
  ],
};

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'abtme.nyc';

// A TLS-terminating proxy can give Next an HTTP URL for an HTTPS request.
// Build canonical redirects from the configured host, preserving local ports.
function rootUrl(req: NextRequest, pathname: string) {
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(rootDomain);
  const target = new URL(
    (local ? req.nextUrl.protocol : 'https:') + '//' + rootDomain
  );
  target.pathname = pathname;
  target.search = req.nextUrl.search;
  return target;
}

export default async function middleware(req: NextRequest) {
  const url = req.nextUrl;

  // Get hostname and normalize for dev environment - using a regex for better performance
  const hostname = req.headers
    .get('host')!
    .replace(new RegExp(`.dev.glow:3000$`), `.${rootDomain}`);

  // Create base URL once
  const baseUrl = new URL('', req.url);

  // www is an alias of the root domain, not a customer custom domain:
  // send it to the root domain so profile pages don't 404 there.
  if (rootDomain && hostname === `www.${rootDomain}`) {
    return NextResponse.redirect(rootUrl(req, url.pathname), 308);
  }

  // Handle root domain
  if (hostname === rootDomain) {
    return handleRootDomain(req, url.pathname, baseUrl);
  }

  // Handle unknown domains - reuse baseUrl
  baseUrl.pathname = `/${hostname}/unknown`;
  return NextResponse.rewrite(baseUrl);
}

async function handleRootDomain(req: NextRequest, path: string, baseUrl: URL) {
  const searchParams = req.nextUrl.searchParams.toString();

  // Keep the original NYC landing page on the public URL. Only the
  // configured marketing origin serves /i directly. Sending visitors
  // through the public /i route instead would hit the profile matcher.
  if (path === '/') {
    if (hasSessionCookie(req)) {
      return NextResponse.redirect(rootUrl(req, '/login'), 307);
    }
    const marketing = process.env.NEXT_PUBLIC_MARKETING_URL;
    if (marketing) {
      const landing = new URL('/i', marketing);
      if (landing.host !== rootDomain) {
        landing.search = req.nextUrl.search;
        return NextResponse.rewrite(landing);
      }
    }
    return NextResponse.next();
  }

  // Rewrite all other paths
  baseUrl.pathname = `/${req.headers.get('host')}${path}`;
  baseUrl.search = searchParams;

  // The profile route streams its shell before notFound() can run, so an
  // unknown username would render the 404 card with a 200, and a rewrite
  // can't override that status. Rewrite to a path no route matches instead:
  // Next answers it with a real 404 and app/not-found.tsx.
  const slug = /^\/([^/]+)\/?$/.exec(path)?.[1];
  if (slug && (await slugHasNoPage(decodeURIComponent(slug)))) {
    baseUrl.pathname = `/${req.headers.get('host')}/${slug}/${UNMATCHED_SEGMENT}`;
    return NextResponse.rewrite(baseUrl);
  }

  return NextResponse.rewrite(baseUrl);
}

// better-auth's session cookie: `__Secure-` prefixed on HTTPS, bare locally.
const SESSION_COOKIES = [
  '__Secure-better-auth.session_token',
  'better-auth.session_token',
];

/**
 * Only a hint (the cookie may have expired): a stale cookie lands on /login,
 * which shows the sign-in form when the session is no longer valid.
 */
function hasSessionCookie(req: NextRequest): boolean {
  return SESSION_COOKIES.some((name) => req.cookies.has(name));
}

const SLUG_LOOKUP_TIMEOUT_MS = 1500;
/** No route exists under app/[domain]/[slug]/ with this name. */
const UNMATCHED_SEGMENT = '__no-such-page';

/**
 * True only when the API positively says no page owns `slug`. Any failure
 * (no API URL, timeout, non-2xx, bad body) returns false so the page renders
 * as before instead of 404ing a real profile.
 */
async function slugHasNoPage(slug: string): Promise<boolean> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return false;
  }

  try {
    const res = await fetch(
      `${apiUrl}/pages/internal/slug-availability?slug=${encodeURIComponent(slug)}`,
      { signal: AbortSignal.timeout(SLUG_LOOKUP_TIMEOUT_MS) }
    );
    if (!res.ok) {
      return false;
    }
    const body = (await res.json()) as { isAvailable?: unknown };
    return body.isAvailable === true;
  } catch {
    return false;
  }
}

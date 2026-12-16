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

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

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
    const target = new URL(
      `${url.pathname}${url.search}`,
      `${url.protocol}//${rootDomain}`
    );
    return NextResponse.redirect(target, 308);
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

  // The homepage is the sign-in/sign-up page (signed-in users are sent on to
  // their editor from there). Rewriting it to the marketing app made the
  // root depend on a separate deploy and rendered a soft 404 without it.
  if (path === '/') {
    const login = new URL('/login', req.url);
    login.search = searchParams;
    return NextResponse.redirect(login, 307);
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

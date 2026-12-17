import { apiServerFetch } from '@/app/lib/api-server';
import { getSession } from '@/app/lib/auth';
import { resolveEditorEntry } from '@trylinky/common/editor';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function EditorIndex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // `/edit?showBilling=true` (emails, Stripe's cancel_url, getReturnUrl) lands
  // here on its way to the page editor; the query string has to survive both
  // hops or the dialog it asks for never opens.
  const incoming = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        incoming.append(key, item);
      }
    } else if (value !== undefined) {
      incoming.set(key, value);
    }
  }
  const qs = incoming.toString();

  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });
  const { user, session: s } = session?.data ?? {};

  // Ask the API for the team's pages rather than querying Postgres from the
  // frontend: every sign-in lands here, so it must not depend on the
  // frontend having its own database connection.
  const pageSlugs =
    user && s?.activeOrganizationId ? await fetchTeamPageSlugs() : [];

  // A brand-new account has no page yet: send it to page creation rather
  // than an editor with nothing to load.
  redirect(
    resolveEditorEntry({
      isSignedIn: !!user,
      activeOrganizationId: s?.activeOrganizationId,
      pageSlugs,
      query: qs,
    })
  );
}

/**
 * Slugs of the active team's pages, oldest first, so `/e` opens the team's
 * first page. An error or unexpected body counts as no pages: page creation
 * is a safe place to land.
 */
async function fetchTeamPageSlugs(): Promise<string[]> {
  try {
    const res = await apiServerFetch('/pages/me', { cache: 'no-store' });
    if (!res.ok) {
      return [];
    }
    const body: unknown = await res.json();
    if (!Array.isArray(body)) {
      return [];
    }
    // `/pages/me` lists the newest page first.
    return body
      .map((p) => (p as { slug?: unknown })?.slug)
      .filter((slug): slug is string => typeof slug === 'string' && !!slug)
      .reverse();
  } catch {
    return [];
  }
}

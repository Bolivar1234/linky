/**
 * Where `/e` (the editor entry, reached from `/edit` after every sign-in)
 * sends the user. A brand-new account has no page yet, so it goes to page
 * creation instead of an editor that has nothing to load.
 */
export function resolveEditorEntry({
  isSignedIn,
  activeOrganizationId,
  pageSlugs,
  query = '',
}: {
  isSignedIn: boolean;
  activeOrganizationId: string | null | undefined;
  pageSlugs: ReadonlyArray<string | null | undefined>;
  query?: string;
}): string {
  if (!isSignedIn) {
    return '/login?redirectTo=/e';
  }

  // Signed in but no active organization yet: nothing to edit, so go to page
  // creation rather than back to the landing page (a dead end when signed in).
  const slug = activeOrganizationId
    ? pageSlugs.find((s): s is string => !!s)
    : undefined;
  if (!slug) {
    return '/new?freshOnboarding=true';
  }

  return `/e/${slug}${query ? `?${query}` : ''}`;
}

/**
 * The editor's page switcher label. With no pages (a new account, or before
 * `/pages/me` has loaded) there is no current page to name.
 */
export function currentPageLabel(
  pages: ReadonlyArray<{ slug?: string | null }> | null | undefined,
  slug: string | string[] | undefined
): string | null {
  const current = pages?.find((p) => !!p.slug && p.slug === slug);
  return current?.slug ? `/${current.slug}` : null;
}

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

/**
 * Keeps the first item for each id (LINKY-14). A page saved with the same
 * block id twice in its layout, or a pending "adding…" skeleton rendered next
 * to the real block once it arrives, must render each block once instead of
 * handing the grid duplicate keys.
 */
export function uniqueById<T>(
  items: ReadonlyArray<T>,
  idOf: (item: T) => string | null | undefined
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const id = idOf(item);
    if (id == null) {
      out.push(item);
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}

/**
 * What a click/tap on a block-picker tile does. Desktop tiles add blocks by
 * drag only (upstream behaviour); the mobile list has no drag, so a tap adds.
 * At the block limit either one opens the upgrade dialog instead.
 */
export function blockPickerClickAction({
  surface,
  atLimit,
}: {
  surface: 'desktop' | 'mobile';
  atLimit: boolean;
}): 'add' | 'upgrade' | 'none' {
  if (atLimit) return 'upgrade';
  return surface === 'mobile' ? 'add' : 'none';
}

// Tinybird returns a calendar day, not an instant in the viewer's time zone.
const analyticsDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function formatAnalyticsDay(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : analyticsDay.format(date);
}

/** A pending or failed refresh can leave stale data in SWR. Never sell an upgrade on it. */
export function blockPickerAvailability(
  page: { blocks?: unknown; placedBlockCount?: unknown } | undefined,
  limit: unknown,
  failed: boolean,
  refreshing = false
): 'unknown' | 'full' | 'available' {
  if (
    failed ||
    refreshing ||
    !Array.isArray(page?.blocks) ||
    typeof limit !== 'number' ||
    !Number.isSafeInteger(limit) ||
    limit <= 0
  )
    return 'unknown';
  const count =
    page.placedBlockCount === undefined
      ? page.blocks.length
      : page.placedBlockCount;
  if (
    typeof count !== 'number' ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > page.blocks.length
  )
    return 'unknown';
  return count >= limit ? 'full' : 'available';
}

export * from '../pages/publish-guard';

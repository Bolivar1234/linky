export type Listing = {
  id: string;
  slug: string;
  headerTitle?: string | null;
  headerDescription?: string | null;
  expiresAt: number;
};

function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Only search the visible copy. Do not infer location from a keyword.
export function matchesListing(page: Listing, query: string) {
  const handle = normalize(page.slug);
  const text = normalize(
    [page.slug, page.headerTitle, page.headerDescription].join(' ')
  );
  return normalize(query)
    .trim()
    .split(/\s+/)
    .every((term) =>
      term.startsWith('@')
        ? handle.includes(term.slice(1))
        : text.includes(term)
    );
}

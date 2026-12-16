import { apiServerFetch } from '@/lib/api-server';

type FeaturedPage = {
  id: string;
  expiresAt: number;
  slug: string;
  headerTitle?: string | null;
  headerDescription?: string | null;
};

export async function getFeaturedPages(): Promise<FeaturedPage[]> {
  const response = await apiServerFetch('/marketing/featured-pages?city=nyc', {
    method: 'GET',
    cache: 'no-store',
  });

  // An older API may ignore the city query and return global results.
  if (!response.ok || response.headers.get('X-Featured-City') !== 'nyc') {
    throw new Error('Failed to fetch featured pages');
  }

  const pages: unknown = await response.json();
  if (
    !Array.isArray(pages) ||
    !pages.every(
      (p) =>
        p &&
        typeof p.id === 'string' &&
        Number.isSafeInteger(p.expiresAt) &&
        p.expiresAt > 0 &&
        typeof p.slug === 'string' &&
        p.slug.length > 0 &&
        (p.headerTitle == null || typeof p.headerTitle === 'string') &&
        (p.headerDescription == null || typeof p.headerDescription === 'string')
    )
  ) {
    throw new Error('Invalid featured pages');
  }
  return pages;
}

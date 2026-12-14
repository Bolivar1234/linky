import { apiServerFetch } from '@/lib/api-server';

export type ActiveSponsor = {
  id: string;
  name: string;
  logo: string;
  link: string;
  package: string;
};

/**
 * Sponsors whose start/end window contains now, as decided by the API
 * (GET /sponsors/active). Never throws: the strip sits in the site footer,
 * and an API hiccup must hide the strip rather than break the page.
 */
export async function getActiveSponsors(): Promise<ActiveSponsor[]> {
  try {
    const response = await apiServerFetch('/sponsors/active', {
      method: 'GET',
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      return [];
    }

    const body = (await response.json()) as { sponsors?: ActiveSponsor[] };
    return Array.isArray(body.sponsors) ? body.sponsors : [];
  } catch {
    return [];
  }
}

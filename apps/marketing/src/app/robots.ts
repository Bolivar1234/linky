import { AI_CRAWLERS } from '@trylinky/seo';
import type { MetadataRoute } from 'next';

// NOTE: with basePath '/i' this serves at abtme.nyc/i/robots.txt, which crawlers do
// not read - the authoritative robots.txt for abtme.nyc is apps/frontend/app/robots.ts.
// Kept for correctness if the marketing app is ever served on its own domain.

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: '/' })),
    ],
    sitemap: 'https://abtme.nyc/sitemap.xml',
  };
}

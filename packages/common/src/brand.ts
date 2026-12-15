/**
 * abtme.nyc brand constants, shared by the marketing site, the editor app and
 * emails. The root domain still comes from NEXT_PUBLIC_ROOT_DOMAIN when it is
 * set (localhost in development, a staging host on staging), and falls back to
 * the production domain so user-facing copy never shows a stale brand.
 */
export const BRAND_NAME = 'abtme.nyc';
export const BRAND_DOMAIN = 'abtme.nyc';
export const BRAND_URL = `https://${BRAND_DOMAIN}`;
export const BRAND_TAGLINE = 'The link-in-bio for New Yorkers.';
export const BRAND_DESCRIPTION =
  'abtme.nyc is the link-in-bio for New Yorkers. Build your own page from blocks - your portfolio, Instagram, Spotify and more - on a .nyc address that says you are from here.';
export const BRAND_SUPPORT_EMAIL = `hello@${BRAND_DOMAIN}`;

export function getRootDomain() {
  return process.env.NEXT_PUBLIC_ROOT_DOMAIN || BRAND_DOMAIN;
}

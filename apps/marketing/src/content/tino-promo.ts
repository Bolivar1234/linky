/**
 * LINKY-4: abt.nyc x tinodoesnyc giveaway landing page (/i/tino).
 *
 * Every promo value the page shows lives here. Components read from this file
 * and hardcode nothing, so the campaign can be updated without touching UI.
 */

export interface TinoPromoSponsor {
  name: string;
  /** Path under apps/marketing/public, e.g. "/i/assets/sponsors/acme.png". */
  logoSrc: string;
  logoWidth: number;
  logoHeight: number;
  href?: string;
}

export const tinoPromo = {
  /** Follower goal that unlocks the giveaway. */
  goalFollowers: 1_000_000,

  /**
   * Current follower count. Updated MANUALLY for now (placeholder 0).
   * TODO(backend): replace with a real count once Backend/Database provides one.
   */
  currentFollowers: 0 as number,

  /**
   * Free months every follower gets if the goal is hit.
   * UNDECIDED: 3 is a placeholder until the partners confirm the number.
   */
  freeMonths: 3 as number,

  /** Goal deadline, ISO date (end of day, New York time). */
  deadline: '2026-12-25',
  deadlineTimeZone: 'America/New_York',

  /** Existing signup flow (marketing app, basePath /i). */
  signupHref: '/i/auth/signup',

  /** Sponsor logos. Empty list renders no sponsor strip at all. */
  sponsors: [] as TinoPromoSponsor[],

  copy: {
    metaTitle: 'abt.nyc x tinodoesnyc giveaway | Linky',
    metaDescription:
      'Help tinodoesnyc reach 1,000,000 followers by December 25. If the goal is hit, every follower gets free months of a Linky page.',
    eyebrow: 'abt.nyc x tinodoesnyc',
    /** `{goal}` and `{deadline}` are filled in by the page. */
    headline: 'Get tinodoesnyc to {goal} followers by {deadline}',
    subheadline:
      'Follow along and help us hit the goal. If we make it, every follower gets free months of a Linky page.',
    progressLabel: 'Followers so far',
    /** `{months}` is filled in by the page; pluralised via the two variants. */
    freeMonthsLine: {
      one: 'Hit the goal and every follower gets {months} free month of a Linky page.',
      other:
        'Hit the goal and every follower gets {months} free months of a Linky page.',
    },
    ctaLabel: 'Claim your name',
    ctaSubtext: 'Grab your lin.ky username now so it is ready when we hit it.',
    sponsorsHeading: 'Made possible by',
  },
} as const;

export type TinoPromo = typeof tinoPromo;

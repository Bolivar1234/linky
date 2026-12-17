import { MarketingContainer } from '@/components/marketing-container';
import type { TinoPromo } from '@/content/tino-promo';
import { ArrowRightIcon } from '@heroicons/react/20/solid';
import { Button } from '@trylinky/ui';
import Image from 'next/image';
import Link from 'next/link';
import { ReactNode } from 'react';

const numberFormat = new Intl.NumberFormat('en-US');

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? values[key] : match
  );
}

function formatDeadline(isoDate: string, timeZone: string) {
  // Noon UTC keeps the calendar day stable in any US time zone.
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone,
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

export function TinoPromoLanding({
  promo,
  claimCodeSlot,
  referralLinkSlot,
}: {
  promo: TinoPromo;
  /**
   * TODO(backend): claim-code input plugs in here once promo codes exist.
   * Renders nothing until Backend/Database provides the code flow.
   */
  claimCodeSlot?: ReactNode;
  /**
   * TODO(backend): referral link plugs in here once referral tracking exists.
   * Renders nothing until Backend/Database provides referral links.
   */
  referralLinkSlot?: ReactNode;
}) {
  const { copy } = promo;
  const goal = numberFormat.format(promo.goalFollowers);
  const current = numberFormat.format(promo.currentFollowers ?? 0);
  const deadline = formatDeadline(promo.deadline, promo.deadlineTimeZone);
  const percent =
    promo.currentFollowers !== null && promo.goalFollowers > 0
      ? Math.min(
          100,
          Math.max(0, (promo.currentFollowers / promo.goalFollowers) * 100)
        )
      : 0;
  const freeMonthsLine = fill(
    promo.freeMonths === 1
      ? copy.freeMonthsLine.one
      : copy.freeMonthsLine.other,
    { months: String(promo.freeMonths) }
  );

  return (
    <section className="min-h-screen w-full overflow-x-hidden bg-linear-to-b from-[#f9f9f8] to-[#f5f3ea] py-16 md:py-28">
      <MarketingContainer>
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <p className="text-sm font-medium text-stone-500 break-words">
            {copy.eyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tighter text-stone-950 text-balance break-words sm:text-4xl md:text-6xl">
            {fill(copy.headline, { goal, deadline })}
          </h1>
          <p className="mt-4 text-lg text-stone-950/80 text-balance">
            {copy.subheadline}
          </p>

          {promo.currentFollowers !== null && (
            <div className="mt-10 w-full rounded-2xl bg-white p-5 text-left shadow-sm ring-1 ring-stone-950/10">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-sm font-medium text-stone-500">
                  {copy.progressLabel}
                </span>
                <span className="text-sm font-semibold tabular-nums text-stone-950">
                  {current} / {goal}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={copy.progressLabel}
                aria-valuemin={0}
                aria-valuemax={promo.goalFollowers}
                aria-valuenow={Math.min(
                  promo.goalFollowers,
                  promo.currentFollowers
                )}
                aria-valuetext={`${current} of ${goal}`}
                className="mt-3 h-3 w-full overflow-hidden rounded-full bg-stone-200"
              >
                <div
                  className="h-full rounded-full bg-stone-950 transition-[width]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )}
          {promo.freeMonths !== null && (
            <p className="mt-4 text-base font-medium text-stone-950 text-pretty">
              {freeMonthsLine}
            </p>
          )}

          <div className="mt-10 flex w-full flex-col items-center">
            <Button
              asChild
              size="xl"
              className="group w-full rounded-full bg-zinc-900 font-semibold text-white hover:bg-zinc-800 sm:w-auto"
            >
              <Link href={promo.signupHref}>
                {copy.ctaLabel}
                <ArrowRightIcon className="ml-1.5 size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <p className="mt-3 text-sm text-stone-500 text-pretty">
              {copy.ctaSubtext}
            </p>
            {claimCodeSlot}
            {referralLinkSlot}
          </div>

          {promo.sponsors.length > 0 && (
            <div className="mt-16 w-full">
              <p className="text-sm font-medium text-stone-500">
                {copy.sponsorsHeading}
              </p>
              <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
                {promo.sponsors.map((sponsor) => {
                  const logo = (
                    <Image
                      src={sponsor.logoSrc}
                      alt={sponsor.name}
                      width={sponsor.logoWidth}
                      height={sponsor.logoHeight}
                      className="h-8 w-auto max-w-full object-contain"
                    />
                  );
                  return (
                    <li key={sponsor.name} className="max-w-full">
                      {sponsor.href ? (
                        <a
                          href={sponsor.href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {logo}
                        </a>
                      ) : (
                        logo
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </MarketingContainer>
    </section>
  );
}

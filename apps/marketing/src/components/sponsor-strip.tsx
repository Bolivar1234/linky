import {
  type ActiveSponsor,
  getActiveSponsors,
} from '@/actions/get-active-sponsors';
import { MarketingContainer } from '@/components/marketing-container';
import { cn } from '@trylinky/ui';

// The API only accepts http(s) URLs; checked again here because these go
// straight into href/src on a public page.
function isHttpUrl(value: string) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

export function SponsorStripView({
  sponsors,
  className,
}: {
  sponsors: ActiveSponsor[];
  className?: string;
}) {
  const visible = sponsors.filter(
    (s) => isHttpUrl(s.link) && isHttpUrl(s.logo)
  );

  if (visible.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Sponsors"
      className={cn('border-t border-white/10', className)}
    >
      <MarketingContainer className="flex flex-col items-center gap-4 py-10">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Sponsored by
        </h3>
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          {visible.map((s) => (
            <li key={s.id}>
              <a
                href={s.link}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="block opacity-80 transition-opacity hover:opacity-100"
              >
                {/* Sponsor logos live on arbitrary hosts, so next/image's
                  remotePatterns allowlist does not fit. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.logo}
                  alt={s.name}
                  loading="lazy"
                  className="h-8 w-auto max-w-[160px] object-contain"
                />
              </a>
            </li>
          ))}
        </ul>
      </MarketingContainer>
    </section>
  );
}

/** Shows only currently active sponsors; renders nothing when there are none. */
export async function SponsorStrip({ className }: { className?: string }) {
  const sponsors = await getActiveSponsors();
  return <SponsorStripView sponsors={sponsors} className={className} />;
}

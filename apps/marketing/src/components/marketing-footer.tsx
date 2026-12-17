import { MarketingContainer } from '@/components/marketing-container';
import { BRAND_SUPPORT_EMAIL } from '@trylinky/common';
import Link from 'next/link';
import { Suspense } from 'react';

const GithubLogo = () => {
  return (
    <svg
      width="20"
      height="20"
      fill="currentColor"
      viewBox="0 0 24 24"
      className="h-4 w-4 text-zinc-300 transition-colors group-hover:text-[#ffcb05]"
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"></path>
    </svg>
  );
};

const socialLinks = [
  {
    label: 'Source code on GitHub',
    href: 'https://github.com/Bolivar1234/linky',
    icon: GithubLogo,
  },
];

const linkColumns = [
  {
    heading: 'Product',
    links: [
      { label: 'Features', href: '/' },
      { label: 'Pricing', href: '/i/pricing' },
      { label: 'Integrations', href: '/i/integrations' },
      { label: 'Templates', href: '/i/templates' },
    ],
  },
  {
    heading: 'Use cases',
    links: [
      { label: 'For musicians', href: '/i/for/musicians' },
      { label: 'For photographers', href: '/i/for/photographers' },
      { label: 'For restaurants', href: '/i/for/restaurants' },
      { label: 'All use cases', href: '/i/for' },
    ],
  },
  {
    heading: 'Compare',
    links: [
      { label: 'vs Linktree', href: '/i/alternatives/linktree' },
      { label: 'vs Beacons', href: '/i/alternatives/beacons' },
      { label: 'vs Bio.link', href: '/i/alternatives/bio-link' },
      { label: 'All comparisons', href: '/i/alternatives' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Blog', href: '/i/blog' },
      { label: 'Explore', href: '/i/explore' },
      {
        label: 'What is a link in bio?',
        href: '/i/learn/what-is-a-link-in-bio',
      },
    ],
  },
];

const legalLinks = [
  { label: 'Terms', href: '/i/terms' },
  { label: 'Privacy', href: '/i/privacy' },
];

export default function MarketingFooter() {
  return (
    <footer className="border-t border-white bg-[#151515] text-zinc-300">
      {/* Tier 1 - brand block + link columns */}
      <MarketingContainer>
        <div className="flex flex-col gap-10 py-12 md:py-16 lg:flex-row lg:gap-16">
          {/* Brand block */}
          <div className="flex flex-col gap-4 lg:w-56 lg:shrink-0">
            <Link
              href="/"
              aria-label="Homepage"
              className="w-fit text-4xl font-black leading-none tracking-[-0.065em] text-white"
            >
              abtme.nyc
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-zinc-300">
              The link-in-bio for New Yorkers. Your portfolio, your socials,
              your shop. One page with a .nyc address.
            </p>
            <Link
              href="/signup"
              className="inline-flex w-fit rounded-sm bg-[#ffcb05] px-5 py-2.5 text-sm font-bold text-[#151515] transition-colors hover:bg-white"
            >
              Get started free
            </Link>
            <div className="flex items-center gap-1">
              {socialLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-full p-2 transition-colors hover:bg-white/10"
                >
                  <span className="sr-only">{link.label}</span>
                  {link.icon()}
                </Link>
              ))}
            </div>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4 lg:flex-1">
            {linkColumns.map((col) => (
              <div key={col.heading} className="flex flex-col gap-5">
                <h3 className="border-t-2 border-white pt-2 text-lg font-bold tracking-tight text-white">
                  {col.heading}
                </h3>
                <ul className="flex flex-col gap-4">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-zinc-300 transition-colors hover:text-[#ffcb05]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </MarketingContainer>

      {/* Sponsor strip - active sponsors only; renders nothing when none */}
      <Suspense fallback={null}>
        <SponsorStrip />
      </Suspense>

      {/* Tier 2 - bottom bar */}
      <div className="border-t border-white">
        <MarketingContainer>
          <div className="flex flex-col items-center justify-between gap-4 py-8 lg:flex-row">
            <span className="text-xs text-zinc-300">
              © {new Date().getFullYear()} abtme.nyc · Made in New York City
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <a
                href={`mailto:${BRAND_SUPPORT_EMAIL}?subject=Profile%20report`}
                className="inline-flex min-h-11 flex-wrap items-center justify-center gap-x-1 text-sm text-zinc-300 hover:text-[#ffcb05]"
              >
                <span>Report a profile</span>
                <span className="underline underline-offset-4">
                  {BRAND_SUPPORT_EMAIL}
                </span>
              </a>
              {legalLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="text-xs text-zinc-300 transition-colors hover:text-[#ffcb05]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </MarketingContainer>
      </div>
    </footer>
  );
}

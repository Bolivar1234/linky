import { ROOT_URL } from '@/lib/root-domain';
import { BRAND_NAME } from '@trylinky/common';
import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: `${BRAND_NAME} - About me, made in New York.`,
  description:
    "abtme.nyc is the link-in-bio for New Yorkers. Build your page from blocks - your portfolio, Instagram, Spotify and more - on a .nyc address that says you're from here.",
};

/**
 * Signed-out homepage. Upstream serves its landing page from the marketing
 * app (rewritten under /i); this app serves the same hero itself so `/`
 * works without that deploy. Signed-in visitors never reach it: middleware
 * sends them on to /login, which forwards to the editor.
 */
export default function HomePage() {
  return (
    <main
      style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}
      className="min-h-screen bg-[#faf6e9] text-[#151515]"
    >
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-10">
        <Link href="/" className="text-2xl font-black tracking-[-0.06em]">
          abtme<span className="text-[#0049b8]">.nyc</span>
        </Link>
        <Link
          href="/login"
          className="text-sm font-bold underline underline-offset-4"
        >
          Log in
        </Link>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-12 pt-8 sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pt-14">
        <div>
          <p className="mb-6 flex items-center gap-1 font-bold">
            <span aria-hidden="true" className="flex gap-1">
              <span className="grid size-8 place-items-center rounded-full bg-[#ffcb05] text-black">
                N
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-[#ff6319] text-black">
                Y
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-[#0054a6] text-white">
                C
              </span>
            </span>
            <span className="ml-2 text-sm tracking-tight">
              Made for New Yorkers
            </span>
          </p>
          <h1 className="text-[clamp(3.4rem,16vw,6.5rem)] font-black leading-[.87] tracking-[-.075em] md:text-[clamp(4rem,8.5vw,7.8rem)]">
            Your own
            <br /> corner of
            <br />
            <span className="text-[#0049b8]">New York.</span>
          </h1>
          <p className="my-7 max-w-sm text-lg leading-snug tracking-tight md:text-xl">
            Share your next show, your work and one place you love in the city.
            Get your own page at <strong>abtme.nyc/you</strong>.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-12 items-center border-2 border-[#151515] bg-[#ffcb05] px-6 text-base font-bold shadow-[4px_4px_0_#151515] hover:bg-[#ffd942]"
            >
              Create your page
            </Link>
            <a
              href={ROOT_URL + '/i/explore'}
              className="inline-flex min-h-12 items-center border-2 border-[#151515] bg-white px-6 text-base font-bold shadow-[4px_4px_0_#151515] hover:bg-stone-50"
            >
              Explore NYC
            </a>
          </div>
        </div>
        <aside className="border-2 border-black bg-white shadow-[6px_6px_0_#151515]">
          <div className="flex items-center justify-between gap-2 bg-[#151515] px-5 py-3 text-sm font-bold text-white">
            <span>Neighborhood guide</span>
            <span className="text-[#ffcb05]">01 / Queens</span>
          </div>
          <div className="p-5 sm:p-8">
            <h2 className="text-4xl font-black tracking-tighter">
              An arts day in Queens
            </h2>
            <p className="mb-5 mt-2 text-sm">
              Three stops from our sample profile, Queens Studio.
            </p>
            {[
              [
                'Queens Museum',
                'Flushing Meadows Corona Park',
                'https://queensmuseum.org/',
              ],
              [
                'Museum of the Moving Image',
                'Astoria',
                'https://movingimage.org/',
              ],
              ['MoMA PS1', 'Long Island City', 'https://www.momaps1.org/'],
            ].map(([name, neighborhood, url], i) => (
              <a
                key={url}
                href={url}
                className="flex items-center gap-3 border-t border-stone-300 py-4 hover:text-[#0049b8]"
              >
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0049b8] font-bold text-white"
                >
                  {i + 1}
                </span>
                <span className="grow">
                  <strong className="block leading-tight">{name}</strong>
                  <span className="text-sm">{neighborhood}</span>
                </span>
                <ArrowUpRight aria-hidden="true" className="size-5 shrink-0" />
              </a>
            ))}
            <Link
              className="block border-t-2 border-black pt-5 font-bold underline underline-offset-4"
              href="/queens_studio_demo"
            >
              See the demo profile →
            </Link>
          </div>
        </aside>
      </section>
      <footer className="mx-auto flex max-w-6xl flex-wrap gap-5 px-5 py-7 text-sm underline underline-offset-4 sm:px-10">
        <a href={ROOT_URL + '/i/privacy'}>Privacy</a>
        <a href={ROOT_URL + '/i/terms'}>Terms</a>
        <a href="mailto:hello@abtme.nyc?subject=Profile%20report">
          Report a profile
        </a>
      </footer>
    </main>
  );
}

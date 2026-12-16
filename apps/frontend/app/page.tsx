import { BRAND_NAME } from '@trylinky/common';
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

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-10 md:pt-20">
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
            Link in bio for New Yorkers
          </span>
        </p>
        <h1 className="text-[clamp(3.4rem,16vw,6.5rem)] font-black leading-[.87] tracking-[-.075em] md:text-[clamp(4rem,8.5vw,7.8rem)]">
          Your own
          <br /> corner of
          <br />
          <span className="text-[#0049b8]">New York.</span>
        </h1>
        <p className="my-7 max-w-sm text-lg leading-snug tracking-tight md:text-xl">
          Your next show, your booking link, your side hustle. Put it all on one
          page at <strong>abtme.nyc/you</strong>.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="inline-flex min-h-12 items-center border-2 border-[#151515] bg-[#ffcb05] px-6 text-base font-bold shadow-[4px_4px_0_#151515] hover:bg-[#ffd942]"
          >
            Sign up
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center border-2 border-[#151515] bg-white px-6 text-base font-bold shadow-[4px_4px_0_#151515] hover:bg-stone-50"
          >
            Log in
          </Link>
        </div>
      </section>
    </main>
  );
}

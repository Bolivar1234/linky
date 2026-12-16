import {
  AboutMock,
  EmailSignupMock,
  InstagramMock,
  LinkMock,
  MapMock,
  PortfolioMock,
  ReactionsMock,
  SpotifyMock,
  TiktokMock,
  WallOfLoveMock,
  YoutubeMock,
} from './block-mocks';
import { Bullet, LINE, SignStrip, Skyline, TAXI } from './primitives';
import { MarketingContainer } from '@/components/marketing-container';
import { ArrowRightIcon } from '@heroicons/react/20/solid';
import { BRAND_DOMAIN } from '@trylinky/common';
import { Button, cn } from '@trylinky/ui';
import Image from 'next/image';

/* ------------------------------------------------------------------ */
/* Claim box                                                           */
/* ------------------------------------------------------------------ */

export function ClaimBox() {
  return (
    <Button
      asChild
      size="xl"
      className="group rounded-none border-2 border-[#151515] bg-[#ffcb05] px-6 py-4 text-lg font-bold text-black shadow-[5px_5px_0_#151515] transition-transform hover:-translate-y-1 hover:bg-[#ffdb4d]"
    >
      <a href="/signup">
        Get your free page <ArrowRightIcon className="ml-4 size-6" />
      </a>
    </Button>
  );
}

export function NycHero() {
  return (
    <section className="font-nyc overflow-hidden bg-[#faf6e9] pt-16 text-[#151515]">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:px-10 md:grid-cols-[1.05fr_1fr] md:py-20">
        <div>
          <p className="mb-6 flex items-center gap-1 font-bold">
            <span aria-hidden="true" className="flex gap-1">
              <Bullet color={LINE.yellow} dark>
                N
              </Bullet>
              <Bullet color={LINE.orange}>Y</Bullet>
              <Bullet color={LINE.blue}>C</Bullet>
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
            Your next show, your booking link, your side hustle. Put it all on
            one page at <strong>abtme.nyc/you</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <ClaimBox />
            <a
              className="py-3 font-bold underline underline-offset-4"
              href="/i/explore"
            >
              Explore NYC
            </a>
          </div>
        </div>
        <figure className="relative mx-auto w-[94%] max-w-lg rotate-2 border-2 border-black bg-white p-2 shadow-[8px_8px_0_#151515]">
          <Image
            sizes="(max-width: 767px) 90vw, 512px"
            priority
            src="/i/assets/nyc-taxi.png"
            width={1254}
            height={1254}
            alt="A yellow cab passes a produce stand beneath fire escapes and a water tower"
            className="aspect-square w-full object-cover"
          />
          <figcaption className="flex items-center justify-between px-1 pt-2 font-mono text-xs font-bold uppercase">
            <span>Lower East Side, NY</span>
            <span>35mm / 01</span>
          </figcaption>
          <div
            aria-hidden="true"
            className="absolute -right-3 -top-5 flex size-24 rotate-[-12deg] items-center justify-center rounded-full border-2 border-black bg-[#ffcb05] text-center text-xl font-black leading-[.9] tracking-tight shadow-[3px_3px_0_black] md:size-28 md:text-2xl"
          >
            MADE
            <br /> IN NYC
          </div>
        </figure>
      </div>
    </section>
  );
}

/* Borough band                                                        */
/* ------------------------------------------------------------------ */

export function BoroughBand() {
  const boroughs = [
    'Manhattan',
    'Brooklyn',
    'Queens',
    'The Bronx',
    'Staten Island',
  ];
  return (
    <section
      className="relative border-y-4 border-zinc-950"
      style={{ backgroundColor: TAXI }}
    >
      {/* Taxi checker trim */}
      <div
        aria-hidden="true"
        className="h-3 w-full"
        style={{
          backgroundImage:
            'linear-gradient(45deg,#09090b 25%,transparent 25%),linear-gradient(-45deg,#09090b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#09090b 75%),linear-gradient(-45deg,transparent 75%,#09090b 75%)',
          backgroundSize: '12px 12px',
          backgroundPosition: '0 0,0 6px,6px -6px,-6px 0',
        }}
      />
      <MarketingContainer>
        <div className="font-nyc flex flex-wrap items-center justify-center gap-x-6 gap-y-2 py-5 text-lg font-bold text-zinc-950 md:text-xl">
          {boroughs.map((b, i) => (
            <span key={b} className="flex items-center gap-6">
              {b}
              {i < boroughs.length - 1 && (
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-zinc-950"
                />
              )}
            </span>
          ))}
        </div>
      </MarketingContainer>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

function BlockTile({
  label,
  line,
  children,
  className,
  soon = false,
}: {
  label: string;
  line: string;
  children: React.ReactNode;
  className?: string;
  soon?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-3xl p-4',
        soon
          ? 'border-2 border-dashed border-zinc-300 bg-white/60'
          : 'bg-white ring-1 ring-zinc-950/5',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="font-nyc flex items-center gap-2 text-sm font-bold text-zinc-900">
          <span
            className="size-3 rounded-full"
            style={{ backgroundColor: line }}
          />
          {label}
        </span>
        {soon && (
          <span className="font-nyc rounded-full bg-zinc-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Coming soon
          </span>
        )}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function BlocksSection() {
  return (
    <section className="bg-[#F4F1EA] py-20 md:py-28">
      <MarketingContainer>
        <div className="max-w-2xl">
          <SignStrip>
            <Bullet color={LINE.blue} className="size-5 text-[11px]">
              B
            </Bullet>
            Blocks
          </SignStrip>
          <h2 className="font-nyc mt-5 text-4xl font-bold tracking-tight text-zinc-950 text-balance md:text-5xl">
            Build your page from blocks. Like MySpace, all grown up.
          </h2>
          <p className="mt-4 text-lg text-zinc-600 text-pretty">
            No website? No problem. Pick the blocks that tell your story, drag
            them where you want them and pick a theme. Some blocks update
            themselves, so your page stays fresh while you&apos;re out living
            your life.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <BlockTile
            label="Portfolio"
            line={LINE.orange}
            className="lg:row-span-2"
          >
            <PortfolioMock />
          </BlockTile>
          <BlockTile label="Instagram" line={LINE.purple}>
            <InstagramMock />
          </BlockTile>
          <BlockTile
            label="Spotify"
            line={LINE.green}
            className="lg:col-span-2"
          >
            <SpotifyMock
              song="Empire State of Mind"
              artist="JAY-Z, Alicia Keys"
            />
          </BlockTile>
          <BlockTile label="Links" line={LINE.red}>
            <div className="flex flex-col gap-2">
              <LinkMock label="Book a fitting" color={LINE.blue} />
              <LinkMock label="Shop the drop" />
            </div>
          </BlockTile>
          <BlockTile label="Map" line={LINE.lime} className="lg:col-span-2">
            <MapMock place="Find us · 218 Franklin St, Greenpoint" />
          </BlockTile>
          <BlockTile label="About" line={LINE.brown}>
            <AboutMock />
          </BlockTile>
          <BlockTile label="TikTok" line={LINE.gray}>
            <TiktokMock />
          </BlockTile>
          <BlockTile label="YouTube" line={LINE.red} className="lg:col-span-2">
            <YoutubeMock />
          </BlockTile>
          <BlockTile label="Email list" line={LINE.teal}>
            <EmailSignupMock />
          </BlockTile>
          <BlockTile label="Reactions" line={LINE.yellow}>
            <ReactionsMock />
          </BlockTile>
          <BlockTile
            label="Wall of love"
            line={LINE.orange}
            soon
            className="lg:col-span-2"
          >
            <div className="grid grid-cols-2 gap-2">
              <WallOfLoveMock
                compact
                quote="Fixed my fade in 20 min. Legend."
                author="Marcus, Harlem"
              />
              <WallOfLoveMock
                compact
                quote="The cannoli. That's it."
                author="Ana, Bensonhurst"
              />
            </div>
          </BlockTile>
          <BlockTile label="Testimonials" line={LINE.blue} soon>
            <p className="font-nyc text-sm font-bold text-zinc-700">
              “Kofi cut our brand film in a week. Booking again.”
            </p>
            <p className="mt-1 text-xs text-zinc-500">Studio client, DUMBO</p>
          </BlockTile>
          <BlockTile label="Reviews" line={LINE.green} soon>
            <p className="font-nyc text-3xl font-bold text-zinc-900">4.9</p>
            <p className="text-sm tracking-widest text-zinc-900">★★★★★</p>
            <p className="mt-1 text-xs text-zinc-500">from 312 neighbors</p>
          </BlockTile>
        </div>
      </MarketingContainer>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Why .nyc                                                            */
/* ------------------------------------------------------------------ */

const WHY_NYC = [
  {
    line: LINE.orange,
    letter: '1',
    title: 'Your storefront, not someone else’s billboard',
    body: 'Generic link-in-bio pages are cluttered and carry another company’s name in the address and on the page. Yours puts you front and center.',
  },
  {
    line: LINE.blue,
    letter: '2',
    title: 'Local roots, at a glance',
    body: '.nyc tells people you’re from here before they even tap. That earns trust with neighbors, customers and collaborators.',
  },
  {
    line: LINE.green,
    letter: '3',
    title: 'You own it',
    body: 'Your design, your words, your analytics. Connect your own domain, like yourname.nyc, whenever you’re ready.',
  },
  {
    line: LINE.purple,
    letter: '4',
    title: 'One page does the job of a website',
    body: 'Hours, location, portfolio, shop, playlist and socials, in one place you can update from the subway.',
  },
];

export function WhyNycSection() {
  return (
    <section className="relative overflow-hidden bg-zinc-950 py-20 text-white md:py-28">
      <MarketingContainer>
        <div className="grid gap-12 md:grid-cols-[1fr_1.2fr] md:gap-16">
          <div>
            <SignStrip className="border-white/60 bg-zinc-800">
              <Bullet color={LINE.yellow} dark className="size-5 text-[11px]">
                N
              </Bullet>
              Why .nyc
            </SignStrip>
            <h2 className="font-nyc mt-5 text-4xl font-bold tracking-tight text-balance md:text-5xl">
              A link in bio, made into a full experience.
            </h2>
            <p className="mt-4 text-lg text-zinc-400 text-pretty">
              For NYC creators, artists, stylists, bakeries, freelancers and
              small businesses, a .nyc page is your digital storefront. It says
              where you&apos;re from and what you&apos;re about in one tap.
            </p>
            <p className="mt-6 text-sm text-zinc-500">
              Inspired by the .nyc registry&apos;s guide, “Link in Bio? Make It
              a Full Experience With a .NYC Domain.”
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {WHY_NYC.map((item) => (
              <div
                key={item.title}
                className="rounded-3xl bg-zinc-900 p-6 ring-1 ring-white/10"
              >
                <Bullet color={item.line}>{item.letter}</Bullet>
                <h3 className="font-nyc mt-4 text-lg font-bold">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-zinc-400">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </MarketingContainer>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Made for New Yorkers                                                */
/* ------------------------------------------------------------------ */

const PEOPLE = [
  {
    who: 'Creators',
    handle: 'dani.draws',
    blurb: 'Illustrator · Bushwick',
    line: LINE.gray,
    letter: 'L',
  },
  {
    who: 'Artists',
    handle: 'mottstreetsound',
    blurb: 'DJ & producer · Lower East Side',
    line: LINE.orange,
    letter: 'F',
  },
  {
    who: 'Stylists',
    handle: 'fadesbyrico',
    blurb: 'Barber · Washington Heights',
    line: LINE.blue,
    letter: 'A',
  },
  {
    who: 'Bakeries',
    handle: 'sweetroseastoria',
    blurb: 'Bakery · Astoria',
    line: LINE.yellow,
    letter: 'N',
  },
  {
    who: 'Freelancers',
    handle: 'kofi.edits',
    blurb: 'Video editor · Bed-Stuy',
    line: LINE.lime,
    letter: 'G',
  },
  {
    who: 'Small businesses',
    handle: 'arthuravefloral',
    blurb: 'Florist · Belmont, The Bronx',
    line: LINE.green,
    letter: '4',
  },
];

export function MadeForSection() {
  return (
    <section className="bg-white py-20 md:py-28">
      <MarketingContainer>
        <div className="max-w-2xl">
          <SignStrip>
            <Bullet color={LINE.red} className="size-5 text-[11px]">
              2
            </Bullet>
            Made for New Yorkers
          </SignStrip>
          <h2 className="font-nyc mt-5 text-4xl font-bold tracking-tight text-zinc-950 text-balance md:text-5xl">
            Your hustle deserves more than a list of links.
          </h2>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PEOPLE.map((p) => (
            <div
              key={p.handle}
              className="flex items-start gap-4 rounded-3xl bg-[#F4F1EA] p-6"
            >
              <Bullet
                color={p.line}
                dark={p.line === LINE.yellow}
                className="size-10 text-lg"
              >
                {p.letter}
              </Bullet>
              <div className="min-w-0">
                <p className="font-nyc text-lg font-bold text-zinc-950">
                  {p.who}
                </p>
                <p className="font-nyc truncate text-sm font-bold text-[#FF6319]">
                  {BRAND_DOMAIN}/{p.handle}
                </p>
                <p className="mt-1 text-sm text-zinc-500">{p.blurb}</p>
              </div>
            </div>
          ))}
        </div>
      </MarketingContainer>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    n: '1',
    title: `Claim ${BRAND_DOMAIN}/yourname`,
    body: 'Grab your name before someone in your building does. It takes about thirty seconds.',
  },
  {
    n: '2',
    title: 'Stack your blocks',
    body: 'Portfolio, Instagram, Spotify, links, a map to your spot. Drag them into place and pick a theme.',
  },
  {
    n: '3',
    title: 'Put it in your bio',
    body: 'One link for Instagram, TikTok and your business card. Or point your own .nyc domain at it.',
  },
];

export function HowItWorksNyc() {
  return (
    <section className="border-t border-zinc-950/5 bg-[#F4F1EA] py-20 md:py-28">
      <MarketingContainer>
        <SignStrip>
          <Bullet color={LINE.red} className="size-5 text-[11px]">
            3
          </Bullet>
          How it works
        </SignStrip>
        <h2 className="font-nyc mt-5 text-4xl font-bold tracking-tight text-zinc-950 md:text-5xl">
          Live in three stops.
        </h2>
        <ol className="relative mt-12 grid gap-8 md:grid-cols-3">
          <span
            aria-hidden="true"
            className="absolute left-0 right-0 top-5 hidden h-1.5 rounded-full md:block"
            style={{ backgroundColor: LINE.red }}
          />
          {STEPS.map((s) => (
            <li key={s.n} className="relative">
              <span className="font-nyc relative flex size-11 items-center justify-center rounded-full border-4 border-[#F4F1EA] bg-white text-lg font-bold text-zinc-950 ring-2 ring-zinc-950">
                {s.n}
              </span>
              <h3 className="font-nyc mt-4 text-xl font-bold text-zinc-950">
                {s.title}
              </h3>
              <p className="mt-2 text-zinc-600">{s.body}</p>
            </li>
          ))}
        </ol>
      </MarketingContainer>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Final CTA                                                           */
/* ------------------------------------------------------------------ */

export function NycCta() {
  return (
    <section className="relative isolate overflow-hidden bg-zinc-950 pt-24 text-white md:pt-32">
      <MarketingContainer>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-nyc text-4xl font-bold tracking-tight text-balance md:text-6xl">
            Tell the city <span style={{ color: TAXI }}>about you.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[44ch] text-lg text-zinc-400 text-pretty">
            Claim your page and have it live in minutes. Free, no credit card.
          </p>
          <div className="mx-auto mt-9 max-w-xl text-left">
            <div className="flex flex-wrap items-center gap-5">
              <ClaimBox />
              <a
                className="py-3 font-bold underline underline-offset-4"
                href="/i/explore"
              >
                Explore NYC
              </a>
            </div>
          </div>
        </div>
      </MarketingContainer>
      <Skyline className="mt-16 block h-24 w-full md:h-32" fill="#27272A" />
    </section>
  );
}

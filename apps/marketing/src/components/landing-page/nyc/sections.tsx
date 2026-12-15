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
import { BRAND_DOMAIN, LoginWidget } from '@trylinky/common';
import { Button, cn } from '@trylinky/ui';

/* ------------------------------------------------------------------ */
/* Claim box                                                           */
/* ------------------------------------------------------------------ */

export function ClaimBox({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-full p-2 pl-5 shadow-sm ring-1',
        dark ? 'bg-white ring-white/20' : 'bg-white ring-zinc-950/10'
      )}
    >
      <span className="font-nyc font-bold text-zinc-400">{BRAND_DOMAIN}/</span>
      <input
        type="text"
        placeholder="yourname"
        aria-label="Choose your username"
        className="font-nyc min-w-0 flex-1 border-0 bg-transparent px-0 font-bold text-zinc-950 placeholder:text-zinc-300 focus:outline-none focus:ring-0"
      />
      <LoginWidget
        isSignup
        trigger={
          <Button
            size="xl"
            className="font-nyc group shrink-0 rounded-full bg-[#FF6319] py-2 pl-4 pr-3 font-bold text-white hover:bg-[#E5530C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6319]"
          >
            Claim it
            <ArrowRightIcon className="ml-1.5 size-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function SamplePhone() {
  return (
    <div className="mx-auto w-[260px] rounded-[2.6rem] bg-zinc-800 p-2.5 shadow-2xl shadow-black/60 ring-1 ring-white/10 md:w-[290px]">
      <div className="relative h-[540px] overflow-hidden rounded-[2.1rem] bg-[#F4F1EA] md:h-[580px]">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-zinc-950" />
        <div className="px-3.5 pb-4 pt-10">
          <div className="flex flex-col items-center text-center">
            <div
              className="font-nyc flex size-14 items-center justify-center rounded-full text-lg font-bold text-white ring-4 ring-white"
              style={{
                background: 'linear-gradient(135deg,#B9784B,#5F7F73)',
              }}
            >
              MO
            </div>
            <p className="font-nyc mt-2 text-sm font-bold text-zinc-950">
              Maya Ortiz
            </p>
            <p className="text-[10px] text-zinc-500">
              Ceramicist · Greenpoint, Brooklyn
            </p>
            <p className="font-nyc mt-1 text-[9px] font-bold text-zinc-400">
              {BRAND_DOMAIN}/mayamakes
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <AboutMock compact />
            </div>
            <PortfolioMock compact />
            <InstagramMock compact />
            <div className="col-span-2">
              <SpotifyMock compact />
            </div>
            <div className="col-span-2">
              <LinkMock compact />
            </div>
            <MapMock compact place="Greenpoint, BK" />
            <WallOfLoveMock compact quote="Best mug I own." />
          </div>
        </div>
      </div>
    </div>
  );
}

export function NycHero() {
  return (
    <section
      data-hero-dark
      className="relative isolate overflow-hidden bg-zinc-950 pt-32 text-white md:pt-40"
    >
      {/* Street-grid texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <MarketingContainer>
        <div className="grid items-center gap-14 md:grid-cols-[1.15fr_1fr]">
          <div className="relative z-10">
            <SignStrip className="bg-zinc-900">
              <Bullet color={LINE.orange} className="size-5 text-[11px]">
                a
              </Bullet>
              Link in bio · Made in New York
            </SignStrip>

            <h1 className="font-nyc mt-6 text-5xl font-bold leading-[0.95] tracking-tight text-balance md:text-7xl">
              All about you.
              <br />
              <span style={{ color: TAXI }}>On a New York address.</span>
            </h1>

            <p className="mt-6 max-w-[46ch] text-lg text-zinc-300 text-pretty md:text-xl">
              {BRAND_DOMAIN} is the link-in-bio for New Yorkers. Stack blocks
              for your work, your Instagram, your Spotify and your shop into one
              page. Your own corner of the internet, no website needed.
            </p>

            <div className="mt-8 max-w-md">
              <ClaimBox dark />
              <p className="mt-3 text-sm text-zinc-400">
                Free to start · No credit card · Bring your own .nyc domain
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['A', LINE.blue],
                  ['B', LINE.orange],
                  ['G', LINE.lime],
                  ['J', LINE.brown],
                  ['L', LINE.gray],
                  ['N', LINE.yellow],
                  ['1', LINE.red],
                  ['4', LINE.green],
                  ['7', LINE.purple],
                ] as const
              ).map(([l, c]) => (
                <Bullet
                  key={l}
                  color={c}
                  dark={c === LINE.yellow}
                  className="size-6 text-xs"
                >
                  {l}
                </Bullet>
              ))}
              <span className="ml-2 text-sm text-zinc-400">
                Every borough. Every hustle.
              </span>
            </div>
          </div>

          <div className="relative z-10 pb-10 md:pb-0">
            <div className="absolute -left-10 top-16 hidden w-56 -rotate-6 lg:block">
              <SpotifyMock
                song="Empire State of Mind"
                artist="JAY-Z, Alicia Keys"
              />
            </div>
            <div className="absolute -right-8 bottom-24 hidden w-52 rotate-6 lg:block">
              <WallOfLoveMock />
            </div>
            <SamplePhone />
          </div>
        </div>
      </MarketingContainer>

      <Skyline className="mt-10 block h-28 w-full md:-mt-16 md:h-40" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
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
            <ClaimBox dark />
          </div>
        </div>
      </MarketingContainer>
      <Skyline className="mt-16 block h-24 w-full md:h-32" fill="#27272A" />
    </section>
  );
}

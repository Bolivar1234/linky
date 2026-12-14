import { LINE, TAXI } from './primitives';
import { cn } from '@trylinky/ui';

/*
 * Self-contained mockups of abtme.nyc blocks, drawn with CSS only (no remote
 * images), so the homepage renders the same everywhere. Each mirrors a real
 * block type in packages/blocks: content, image, instagram-*, spotify-*,
 * link-box, map, tiktok-follower-count, youtube, waitlist-email, reaction.
 * Wall of love, testimonials and reviews are planned blocks.
 */

export function MockCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-950/10',
        className
      )}
    >
      {children}
    </div>
  );
}

export function AboutMock({ compact = false }: { compact?: boolean }) {
  return (
    <MockCard className={compact ? 'p-3' : 'p-5'}>
      <p
        className={cn(
          'font-nyc font-bold text-zinc-950',
          compact ? 'text-[11px]' : 'text-base'
        )}
      >
        Hand-thrown mugs &amp; planters.
      </p>
      <p
        className={cn(
          'mt-1 text-zinc-500',
          compact ? 'text-[9px] leading-snug' : 'text-sm'
        )}
      >
        Studio open Saturdays, 11 to 5. Commissions welcome.
      </p>
    </MockCard>
  );
}

const POTTERY = [
  'linear-gradient(135deg,#E9C9A5,#B9784B)',
  'linear-gradient(135deg,#C9D6CF,#5F7F73)',
  'linear-gradient(135deg,#F2E3C6,#D29A4A)',
  'linear-gradient(135deg,#D8C3D8,#7D5A7D)',
];

export function PortfolioMock({ compact = false }: { compact?: boolean }) {
  return (
    <MockCard className={compact ? 'p-1.5' : 'p-2'}>
      <div className="grid grid-cols-2 gap-1.5">
        {POTTERY.map((bg) => (
          <div
            key={bg}
            className="relative aspect-square rounded-lg"
            style={{ background: bg }}
          >
            <span className="absolute bottom-[18%] left-1/2 h-[42%] w-[36%] -translate-x-1/2 rounded-b-[40%] rounded-t-md bg-white/35" />
          </div>
        ))}
      </div>
      {!compact && (
        <p className="font-nyc px-1 pt-2 text-xs font-bold text-zinc-700">
          Portfolio
        </p>
      )}
    </MockCard>
  );
}

export function InstagramMock({
  compact = false,
  handle = '@maya.makes.nyc',
  followers = '12.4K',
}: {
  compact?: boolean;
  handle?: string;
  followers?: string;
}) {
  return (
    <MockCard
      className={cn(
        'flex flex-col justify-between text-white ring-0',
        compact ? 'p-3' : 'p-5'
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg,#F58529 0%,#DD2A7B 50%,#8134AF 80%,#515BD4 100%)',
        }}
      />
      <svg
        viewBox="0 0 24 24"
        className={cn('relative', compact ? 'size-4' : 'size-6')}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      >
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="#fff" />
      </svg>
      <div className="relative mt-3">
        <p
          className={cn(
            'font-nyc font-bold leading-none',
            compact ? 'text-base' : 'text-3xl'
          )}
        >
          {followers}
        </p>
        <p className={cn('opacity-80', compact ? 'text-[9px]' : 'text-sm')}>
          {handle}
        </p>
      </div>
    </MockCard>
  );
}

export function SpotifyMock({
  compact = false,
  song = 'Brooklyn Baby',
  artist = 'Lana Del Rey',
}: {
  compact?: boolean;
  song?: string;
  artist?: string;
}) {
  return (
    <MockCard
      className={cn(
        'flex items-center gap-3 bg-zinc-950 text-white ring-0',
        compact ? 'gap-2 p-2.5' : 'p-4'
      )}
    >
      <div
        className={cn('shrink-0 rounded-md', compact ? 'size-8' : 'size-14')}
        style={{
          background: 'linear-gradient(135deg,#F4D35E,#EE964B,#F95738)',
        }}
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'font-nyc font-bold uppercase tracking-wide text-[#1ED760]',
            compact ? 'text-[8px]' : 'text-[11px]'
          )}
        >
          Playing now
        </p>
        <p
          className={cn(
            'truncate font-bold',
            compact ? 'text-[10px]' : 'text-base'
          )}
        >
          {song}
        </p>
        <p
          className={cn(
            'truncate text-white/60',
            compact ? 'text-[9px]' : 'text-sm'
          )}
        >
          {artist}
        </p>
      </div>
      <div className="flex items-end gap-0.5 self-center">
        {[10, 16, 7, 13].map((h, i) => (
          <span
            key={i}
            className="w-1 rounded-sm bg-[#1ED760]"
            style={{ height: compact ? h * 0.7 : h }}
          />
        ))}
      </div>
    </MockCard>
  );
}

export function LinkMock({
  compact = false,
  label = 'Shop the spring drop',
  color = LINE.orange,
}: {
  compact?: boolean;
  label?: string;
  color?: string;
}) {
  return (
    <MockCard
      className={cn(
        'flex items-center justify-between font-bold text-white ring-0',
        compact ? 'px-3 py-2 text-[10px]' : 'px-5 py-4 text-base'
      )}
    >
      <div className="absolute inset-0" style={{ backgroundColor: color }} />
      <span className="font-nyc relative">{label}</span>
      <span className="relative">→</span>
    </MockCard>
  );
}

export function MapMock({
  compact = false,
  place = 'Greenpoint, Brooklyn',
}: {
  compact?: boolean;
  place?: string;
}) {
  return (
    <MockCard className="bg-[#EEF0EA]">
      <svg
        viewBox="0 0 200 120"
        className="block w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <rect width="200" height="120" fill="#EEF0EA" />
        <path d="M0 18 C60 30 120 6 200 22 L200 0 L0 0 Z" fill="#B9D7EA" />
        {[30, 55, 80, 105].map((y) => (
          <line
            key={y}
            x1="0"
            x2="200"
            y1={y}
            y2={y - 8}
            stroke="#fff"
            strokeWidth="4"
          />
        ))}
        {[25, 70, 115, 160].map((x) => (
          <line
            key={x}
            x1={x}
            x2={x + 14}
            y1="120"
            y2="20"
            stroke="#fff"
            strokeWidth="4"
          />
        ))}
        <rect x="128" y="60" width="34" height="22" rx="3" fill="#CFE3C4" />
        <circle cx="96" cy="64" r="9" fill={LINE.red} />
        <circle cx="96" cy="64" r="3.5" fill="#fff" />
      </svg>
      <div
        className={cn(
          'font-nyc absolute bottom-2 left-2 rounded-md bg-zinc-950 font-bold text-white',
          compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2.5 py-1 text-xs'
        )}
      >
        {place}
      </div>
    </MockCard>
  );
}

export function TiktokMock({ compact = false }: { compact?: boolean }) {
  return (
    <MockCard
      className={cn('bg-zinc-950 text-white ring-0', compact ? 'p-3' : 'p-5')}
    >
      <svg
        viewBox="0 0 24 24"
        className={compact ? 'size-4' : 'size-6'}
        fill="#fff"
      >
        <path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
      </svg>
      <p
        className={cn(
          'font-nyc mt-3 font-bold leading-none',
          compact ? 'text-base' : 'text-3xl'
        )}
      >
        48.9K
      </p>
      <p className={cn('text-white/60', compact ? 'text-[9px]' : 'text-sm')}>
        followers on TikTok
      </p>
    </MockCard>
  );
}

export function YoutubeMock() {
  return (
    <MockCard className="aspect-video bg-zinc-900 ring-0">
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(160deg,#2B2D42 0%,#4A4E69 55%,#9A8C98 100%)',
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-10 w-14 items-center justify-center rounded-xl bg-[#FF0000]">
          <span className="ml-1 border-y-8 border-l-[14px] border-y-transparent border-l-white" />
        </span>
      </div>
      <p className="font-nyc absolute bottom-3 left-3 text-sm font-bold text-white">
        Studio tour, Ep. 4
      </p>
    </MockCard>
  );
}

export function EmailSignupMock() {
  return (
    <MockCard className="p-5">
      <p className="font-nyc text-base font-bold text-zinc-950">
        Get first dibs on new drops
      </p>
      <div className="mt-3 flex items-center gap-2 rounded-full bg-zinc-100 p-1 pl-3">
        <span className="flex-1 text-sm text-zinc-400">you@email.com</span>
        <span className="rounded-full bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white">
          Join
        </span>
      </div>
    </MockCard>
  );
}

export function ReactionsMock() {
  return (
    <MockCard className="flex items-center justify-center gap-3 p-5">
      {[
        ['🗽', '214'],
        ['🍕', '187'],
        ['🚕', '96'],
      ].map(([emoji, count]) => (
        <span
          key={emoji}
          className="flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1.5 text-sm font-bold text-zinc-800"
        >
          <span>{emoji}</span>
          {count}
        </span>
      ))}
    </MockCard>
  );
}

export function WallOfLoveMock({
  compact = false,
  quote = 'Best mug I own. I bring it to every bodega run.',
  author = 'Jess, Astoria',
}: {
  compact?: boolean;
  quote?: string;
  author?: string;
}) {
  return (
    <MockCard
      className={cn(compact ? 'p-3' : 'p-5')}
      // Taxi-yellow quote card
    >
      <div className="absolute inset-0" style={{ backgroundColor: TAXI }} />
      <div className="relative">
        <p
          className={cn(
            'tracking-widest text-zinc-950',
            compact ? 'text-[9px]' : 'text-sm'
          )}
        >
          ★★★★★
        </p>
        <p
          className={cn(
            'font-nyc mt-1 font-bold text-zinc-950',
            compact ? 'text-[10px] leading-snug' : 'text-lg leading-snug'
          )}
        >
          “{quote}”
        </p>
        <p
          className={cn(
            'mt-1 text-zinc-800',
            compact ? 'text-[8px]' : 'text-sm'
          )}
        >
          {author}
        </p>
      </div>
    </MockCard>
  );
}

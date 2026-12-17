import { cn } from '@trylinky/ui';

/** Subway-line inspired palette used for bullets and accents. */
export const LINE = {
  blue: '#0039A6',
  orange: '#FF6319',
  lime: '#6CBE45',
  gray: '#A7A9AC',
  brown: '#996633',
  yellow: '#FCCC0A',
  red: '#EE352E',
  green: '#00933C',
  purple: '#B933AD',
  teal: '#00ADD0',
} as const;

export const TAXI = '#FCCC0A';

/** A round, subway-style bullet holding a letter or number. */
export function Bullet({
  children,
  color,
  className,
  dark = false,
}: {
  children: React.ReactNode;
  color: string;
  className?: string;
  /** Use black text, for light colours like yellow. */
  dark?: boolean;
}) {
  return (
    <span
      className={cn(
        'font-nyc inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold leading-none',
        dark ? 'text-zinc-950' : 'text-white',
        className
      )}
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}

/** A black station-sign strip: white Helvetica on black, a thin rule above. */
export function SignStrip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'font-nyc inline-flex items-center gap-2 rounded-md border-t-2 border-white/80 bg-zinc-950 px-3 py-1.5 text-sm font-bold text-white',
        className
      )}
    >
      {children}
    </div>
  );
}

const BUILDINGS: { x: number; w: number; h: number }[] = [
  { x: 0, w: 46, h: 70 },
  { x: 44, w: 30, h: 110 },
  { x: 72, w: 52, h: 86 },
  { x: 122, w: 26, h: 140 },
  { x: 146, w: 60, h: 96 },
  { x: 204, w: 34, h: 128 },
  { x: 236, w: 48, h: 74 },
  { x: 282, w: 28, h: 158 },
  { x: 308, w: 56, h: 104 },
  { x: 362, w: 40, h: 82 },
  { x: 400, w: 30, h: 120 },
  { x: 428, w: 64, h: 90 },
  { x: 490, w: 36, h: 150 },
  { x: 524, w: 50, h: 100 },
  { x: 572, w: 28, h: 76 },
  { x: 598, w: 58, h: 132 },
  { x: 654, w: 40, h: 88 },
  { x: 692, w: 32, h: 112 },
  { x: 722, w: 62, h: 80 },
  { x: 782, w: 38, h: 146 },
  { x: 818, w: 54, h: 92 },
  { x: 870, w: 30, h: 124 },
  { x: 898, w: 60, h: 78 },
  { x: 956, w: 44, h: 104 },
];

/**
 * A simple Manhattan skyline silhouette with a spire (Empire State) and a
 * stepped crown (Chrysler), plus scattered lit windows.
 */
export function Skyline({
  className,
  fill = '#18181B',
  windows = TAXI,
}: {
  className?: string;
  fill?: string;
  windows?: string;
}) {
  const H = 240;
  const lit: { x: number; y: number }[] = [];
  BUILDINGS.forEach((b, i) => {
    for (let k = 0; k < 4; k++) {
      const seed = (i * 7 + k * 13) % 17;
      if (seed % 3 === 0) {
        lit.push({
          x: b.x + 6 + ((seed * 5) % Math.max(b.w - 12, 6)),
          y: H - b.h + 12 + ((seed * 11) % Math.max(b.h - 24, 10)),
        });
      }
    }
  });

  return (
    <svg
      viewBox={`0 0 1000 ${H}`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      {BUILDINGS.map((b) => (
        <rect
          key={b.x}
          x={b.x}
          y={H - b.h}
          width={b.w}
          height={b.h}
          fill={fill}
        />
      ))}
      {/* Empire State: tiers + spire */}
      <rect x={455} y={H - 190} width={44} height={190} fill={fill} />
      <rect x={465} y={H - 214} width={24} height={30} fill={fill} />
      <rect x={472} y={H - 232} width={10} height={20} fill={fill} />
      <rect x={476} y={H - 262} width={2} height={32} fill={fill} />
      {/* Chrysler: stepped crown + needle */}
      <rect x={742} y={H - 176} width={34} height={176} fill={fill} />
      <polygon
        points={`742,${H - 176} 759,${H - 216} 776,${H - 176}`}
        fill={fill}
      />
      <rect x={758} y={H - 238} width={2} height={26} fill={fill} />
      {lit.map((w, i) => (
        <rect
          key={i}
          x={w.x}
          y={w.y}
          width={4}
          height={6}
          fill={windows}
          opacity={0.85}
        />
      ))}
    </svg>
  );
}

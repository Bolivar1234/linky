/**
 * The abtme.nyc mark: a lowercase "a" in a round, subway-style bullet in
 * NYC transit orange. Drawn as paths-free SVG text so it stays crisp at any
 * size and needs no image request.
 */
export const BRAND_ORANGE = '#FF6319';

export function BrandMark({
  className,
  size = 20,
  color = BRAND_ORANGE,
}: {
  className?: string;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="16" fill={color} />
      <text
        x="16"
        y="22.5"
        textAnchor="middle"
        fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
        fontWeight="700"
        fontSize="21"
        fill="#fff"
      >
        a
      </text>
    </svg>
  );
}

/** "abtme.nyc" set like a station sign: bold, tight, the .nyc in orange. */
export function BrandWordmark({
  className,
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  return (
    <span
      className={className}
      style={{
        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.02em',
      }}
    >
      <span className={dark ? 'text-white' : 'text-zinc-950'}>abtme</span>
      <span style={{ color: BRAND_ORANGE }}>.nyc</span>
    </span>
  );
}

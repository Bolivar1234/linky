/**
 * Pure theme-colour helpers shared by the public page, the editor and the
 * theme forms.
 *
 * Themes store colours as `{ h, s, l }` with `s`/`l` in 0..1 (the shape
 * react-color produces). Some rows (the seeded Purple/Forest themes, see
 * packages/db/src/seed-data.ts) store `l: 100`, i.e. on a 0..100 scale, and
 * every default theme leaves `colorTitlePrimary`/`colorTitleSecondary` null.
 * Rendered as-is those became `10000%` / an empty CSS variable, which made
 * `hsl(var(--color-sys-title-primary) / 1)` invalid so header and content text
 * inherited the app's dark default colour — dark text on a dark theme.
 */

export type HSLColor = {
  h: number;
  s: number;
  l: number;
};

export type ThemeColorInput = Partial<
  Record<
    | 'colorBgBase'
    | 'colorBgPrimary'
    | 'colorBgSecondary'
    | 'colorBorderPrimary'
    | 'colorLabelPrimary'
    | 'colorLabelSecondary'
    | 'colorLabelTertiary'
    | 'colorTitlePrimary'
    | 'colorTitleSecondary',
    unknown
  >
>;

export type ResolvedThemeColors = {
  bgBase: HSLColor;
  bgPrimary: HSLColor;
  bgSecondary: HSLColor;
  border: HSLColor;
  labelPrimary: HSLColor;
  labelSecondary: HSLColor;
  labelTertiary: HSLColor;
  titlePrimary: HSLColor;
  titleSecondary: HSLColor;
};

export const WHITE: HSLColor = { h: 0, s: 0, l: 1 };
/** Tailwind zinc-950, the colour the editor shell falls back to. */
export const NEAR_BLACK: HSLColor = { h: 240, s: 0.1, l: 0.039 };

/** WCAG AA for body text; header/content titles use the same bar. */
export const MIN_TEXT_CONTRAST = 4.5;

const toNumber = (value: unknown): number | null => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Coerce a stored theme colour to `{ h, s, l }` with s/l in 0..1.
 * Values above 1 are treated as percentages (0..100) and divided by 100.
 * Returns null for a missing or unusable colour.
 */
export function normalizeHslColor(color: unknown): HSLColor | null {
  if (!color || typeof color !== 'object') return null;
  const raw = color as Record<string, unknown>;
  const l = toNumber(raw.l);
  if (l === null) return null;
  const s = toNumber(raw.s) ?? 0;
  const h = toNumber(raw.h) ?? 0;
  const unit = (v: number) => clamp01(v > 1 ? v / 100 : v);
  return { h: ((h % 360) + 360) % 360, s: unit(s), l: unit(l) };
}

const round = (v: number) => Math.round(v * 100) / 100;

/** `"<h>deg <s>% <l>%"`, the space-separated form the CSS vars expect. */
export function hslColorToCss(color: HSLColor): string {
  return `${round(color.h)}deg ${round(color.s * 100)}% ${round(color.l * 100)}%`;
}

export function hslToRgb({ h, s, l }: HSLColor): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)].map((v) => Math.round(clamp01(v) * 255)) as [
    number,
    number,
    number,
  ];
}

export function relativeLuminance(color: HSLColor): number {
  const [r, g, b] = hslToRgb(color).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: HSLColor, b: HSLColor): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** White or near-black, whichever reads better on `background`. */
export function readableTextOn(background: HSLColor): HSLColor {
  return contrastRatio(WHITE, background) >=
    contrastRatio(NEAR_BLACK, background)
    ? WHITE
    : NEAR_BLACK;
}

/**
 * Resolve every theme colour, filling gaps so text is always readable:
 * - explicit colours are kept (after scale normalisation);
 * - a missing title colour falls back to the matching label colour when that
 *   reads on the page background, else to white/near-black by background
 *   lightness (titles render on the page background, frameless blocks);
 * - missing labels fall back to readable text on the card background.
 */
export function resolveThemeColors(
  theme: ThemeColorInput | null | undefined
): ResolvedThemeColors {
  const t = theme ?? {};
  const bgBase = normalizeHslColor(t.colorBgBase) ?? WHITE;
  const bgPrimary = normalizeHslColor(t.colorBgPrimary) ?? bgBase;
  const bgSecondary = normalizeHslColor(t.colorBgSecondary) ?? bgPrimary;
  const border = normalizeHslColor(t.colorBorderPrimary) ?? bgPrimary;

  const labelPrimary =
    normalizeHslColor(t.colorLabelPrimary) ?? readableTextOn(bgPrimary);
  const labelSecondary =
    normalizeHslColor(t.colorLabelSecondary) ?? labelPrimary;
  const labelTertiary =
    normalizeHslColor(t.colorLabelTertiary) ?? labelSecondary;

  const onBase = (candidate: HSLColor, fallback: HSLColor) =>
    contrastRatio(candidate, bgBase) >= MIN_TEXT_CONTRAST
      ? candidate
      : fallback;

  const titlePrimary =
    normalizeHslColor(t.colorTitlePrimary) ??
    onBase(labelPrimary, readableTextOn(bgBase));
  const titleSecondary =
    normalizeHslColor(t.colorTitleSecondary) ??
    onBase(labelSecondary, titlePrimary);

  return {
    bgBase,
    bgPrimary,
    bgSecondary,
    border,
    labelPrimary,
    labelSecondary,
    labelTertiary,
    titlePrimary,
    titleSecondary,
  };
}

/** CSS custom properties (`--color-sys-*`) for a theme, every one non-empty. */
export function themeCssVariables(
  theme: ThemeColorInput | null | undefined
): Record<string, string> {
  const c = resolveThemeColors(theme);
  return {
    '--color-sys-bg-base': hslColorToCss(c.bgBase),
    '--color-sys-bg-primary': hslColorToCss(c.bgPrimary),
    '--color-sys-bg-secondary': hslColorToCss(c.bgSecondary),
    '--color-sys-bg-border': hslColorToCss(c.border),
    '--color-sys-label-primary': hslColorToCss(c.labelPrimary),
    '--color-sys-label-secondary': hslColorToCss(c.labelSecondary),
    '--color-sys-label-tertiary': hslColorToCss(c.labelTertiary),
    '--color-sys-title-primary': hslColorToCss(c.titlePrimary),
    '--color-sys-title-secondary': hslColorToCss(c.titleSecondary),
  };
}

/** `#rrggbb` for a stored theme colour (either scale); `fallback` if unusable. */
export function themeColorToHex(color: unknown, fallback = '#000000'): string {
  const hsl = normalizeHslColor(color);
  if (!hsl) return fallback;
  return `#${hslToRgb(hsl)
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

import {
  hslColorToCss,
  normalizeHslColor,
  themeColorToHex,
} from '@trylinky/common/theme';
import { JsonValue } from '@trylinky/prisma/types';

export {
  defaultThemes,
  defaultThemeSeeds,
  type DefaultThemeNames,
} from '@trylinky/db/seed-data';

export const themeFields = [
  {
    id: 'colorBgBase',
    variable: 'color-sys-bg-base',
    label: 'Page background',
  },
  {
    id: 'colorBgPrimary',
    variable: 'color-sys-bg-primary',
    label: 'Primary background',
  },
  {
    id: 'colorBgSecondary',
    variable: 'color-sys-bg-secondary',
    label: 'Secondary background',
  },
  {
    id: 'colorTitlePrimary',
    variable: 'color-sys-title-primary',
    label: 'Primary title',
  },
  {
    id: 'colorTitleSecondary',
    variable: 'color-sys-title-secondary',
    label: 'Secondary title',
  },
  {
    id: 'colorLabelPrimary',
    variable: 'color-sys-label-primary',
    label: 'Primary text',
  },
  {
    id: 'colorLabelSecondary',
    variable: 'color-sys-label-secondary',
    label: 'Secondary text',
  },
  {
    id: 'colorLabelTertiary',
    variable: 'color-sys-label-tertiary',
    label: 'Tertiary text',
  },
  {
    id: 'colorBorderPrimary',
    variable: 'color-sys-bg-border',
    label: 'Primary border',
  },
];

export type { HSLColor } from '@trylinky/common/theme';
export {
  normalizeHslColor,
  resolveThemeColors,
  themeCssVariables,
} from '@trylinky/common/theme';

/**
 * Space-separated HSL for a stored theme colour (`"<h>deg <s>% <l>%"`), with
 * 0..100-scale values normalised (seeded Purple/Forest store `l: 100`).
 * Returns '' for a missing colour; RenderThemeStyle uses themeCssVariables(),
 * which fills those gaps with readable fallbacks instead.
 */
export const themeColorToCssValue = (color?: JsonValue | null): string => {
  const hsl = normalizeHslColor(color);
  return hsl ? hslColorToCss(hsl) : '';
};

/** `#rrggbb` for a stored theme colour (0..1 or 0..100 scale). */
export const hslToHex = (color: unknown, fallback = '#000000') =>
  themeColorToHex(color, fallback);

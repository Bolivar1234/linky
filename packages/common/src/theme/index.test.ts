import {
  MIN_TEXT_CONTRAST,
  contrastRatio,
  hslColorToCss,
  normalizeHslColor,
  resolveThemeColors,
  themeColorToHex,
  themeCssVariables,
} from './index';
import { describe, expect, it } from 'vitest';

// The default themes exactly as production serves them (GET
// /themes/me/team on 2026-12-16): title colours null on every theme, and
// Purple/Forest with colorLabelPrimary.l = 100 (0..100 scale).
const nullTitles = { colorTitlePrimary: null, colorTitleSecondary: null };
const productionLike: Record<string, Record<string, unknown>> = {
  Default: {
    colorBgBase: { h: 60, s: 0.0476, l: 0.96 },
    colorBgPrimary: { h: 0, s: 0, l: 1 },
    colorLabelPrimary: { h: 240, s: 0.0345, l: 0.1137 },
    colorLabelSecondary: { h: 0, s: 0, l: 0.16 },
    ...nullTitles,
  },
  Purple: {
    colorBgBase: { h: 255.48, s: 0.301, l: 0.202 },
    colorBgPrimary: { h: 255, s: 0.29, l: 0.135 },
    colorLabelPrimary: { h: 0, s: 0, l: 100 },
    colorLabelSecondary: { h: 293.33, s: 0.0744, l: 0.7627 },
    ...nullTitles,
  },
  Black: {
    colorBgBase: { h: 0, s: 0, l: 0 },
    colorBgPrimary: { h: 0, s: 0, l: 0 },
    colorLabelPrimary: { h: 0, s: 0, l: 1 },
    colorLabelSecondary: { h: 0, s: 0, l: 0.9804 },
    ...nullTitles,
  },
  Forest: {
    colorBgBase: { h: 141.18, s: 0.0813, l: 0.41 },
    colorBgPrimary: { h: 140, s: 0.0988, l: 0.31 },
    colorLabelPrimary: { h: 0, s: 0, l: 100 },
    colorLabelSecondary: { h: 141.18, s: 0.4146, l: 0.8392 },
    ...nullTitles,
  },
  Lilac: {
    colorBgBase: { h: 244.86, s: 1, l: 0.85 },
    colorBgPrimary: { h: 244.86, s: 0.91, l: 0.92 },
    colorLabelPrimary: { h: 250, s: 0.32, l: 0.18 },
    colorLabelSecondary: { h: 250, s: 0.32, l: 0.18 },
    ...nullTitles,
  },
  'Orange Punch': {
    colorBgBase: { h: 226.15, s: 0.48, l: 0.1 },
    colorBgPrimary: { h: 13.5, s: 0.67, l: 0.53 },
    colorLabelPrimary: { h: 144, s: 0.78, l: 0.69 },
    colorLabelSecondary: { h: 144, s: 0.76, l: 0.97 },
    ...nullTitles,
  },
};

describe('normalizeHslColor', () => {
  it('keeps 0..1 values and divides 0..100 values by 100', () => {
    expect(normalizeHslColor({ h: 10, s: 0.5, l: 0.25 })).toEqual({
      h: 10,
      s: 0.5,
      l: 0.25,
    });
    expect(normalizeHslColor({ h: 0, s: 0, l: 100 })).toEqual({
      h: 0,
      s: 0,
      l: 1,
    });
    expect(normalizeHslColor({ h: 200, s: 48, l: 10 })).toEqual({
      h: 200,
      s: 0.48,
      l: 0.1,
    });
  });

  it('returns null for missing colours', () => {
    expect(normalizeHslColor(null)).toBeNull();
    expect(normalizeHslColor(undefined)).toBeNull();
    expect(normalizeHslColor({ h: 1 })).toBeNull();
  });
});

describe('themeCssVariables', () => {
  it('never renders an out-of-range percentage (l: 100 → 100%, not 10000%)', () => {
    const vars = themeCssVariables(productionLike.Purple);
    expect(vars['--color-sys-label-primary']).toBe('0deg 0% 100%');
    for (const value of Object.values(vars)) {
      expect(value).not.toMatch(/\d{4,}%/);
    }
  });

  it('never leaves a colour variable empty, even with null title colours', () => {
    for (const theme of Object.values(productionLike)) {
      for (const [name, value] of Object.entries(themeCssVariables(theme))) {
        expect(value, name).toMatch(
          /^\d+(\.\d+)?deg \d+(\.\d+)?% \d+(\.\d+)?%$/
        );
      }
    }
  });

  it.each(Object.keys(productionLike))(
    '%s: header/content title colours meet WCAG AA on the page background',
    (name) => {
      const c = resolveThemeColors(productionLike[name]);
      expect(contrastRatio(c.titlePrimary, c.bgBase)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST
      );
      expect(contrastRatio(c.titleSecondary, c.bgBase)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST
      );
    }
  );

  it('uses light titles on a dark background when no colours are usable', () => {
    const c = resolveThemeColors({ colorBgBase: { h: 255, s: 0.3, l: 0.2 } });
    expect(c.titlePrimary.l).toBe(1);
  });

  it('keeps explicitly chosen title colours', () => {
    const c = resolveThemeColors({
      ...productionLike.Purple,
      colorTitlePrimary: { h: 50, s: 0.9, l: 0.6 },
    });
    expect(hslColorToCss(c.titlePrimary)).toBe('50deg 90% 60%');
  });
});

describe('themeColorToHex', () => {
  it('converts theme colours stored on the 0..1 scale', () => {
    expect(themeColorToHex({ h: 0, s: 0, l: 1 })).toBe('#ffffff');
    expect(themeColorToHex({ h: 0, s: 1, l: 0.5 })).toBe('#ff0000');
  });

  it('accepts the 0..100 scale and falls back for null', () => {
    expect(themeColorToHex({ h: 0, s: 0, l: 100 })).toBe('#ffffff');
    expect(themeColorToHex(null, '#123456')).toBe('#123456');
  });
});

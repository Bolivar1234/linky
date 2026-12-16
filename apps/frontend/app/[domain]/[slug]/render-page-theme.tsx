'use client';

import { getFontFamilyValue, getGoogleFontUrl } from '@/lib/fonts';
import { defaultThemeSeeds, themeCssVariables } from '@/lib/theme';
import { internalApiFetcher } from '@trylinky/common';
import { Theme } from '@trylinky/prisma';
import { useEffect } from 'react';
import useSWR from 'swr';

export function RenderPageTheme({ pageId }: { pageId: string }) {
  const { data: pageTheme } = useSWR<{ theme: Partial<Theme> }>(
    `/pages/${pageId}/theme`,
    internalApiFetcher
  );

  let theme = pageTheme?.theme || defaultThemeSeeds.Default;

  // Load the font if specified
  useEffect(() => {
    if (theme.font) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = getGoogleFontUrl(theme.font);
      document.head.appendChild(link);

      return () => {
        document.head.removeChild(link);
      };
    }
  }, [theme.font]);

  if (!pageTheme) return null;

  return <RenderThemeStyle theme={theme} />;
}

export function RenderThemeStyle({
  theme,
  important,
}: {
  theme: Partial<Theme>;
  important?: boolean;
}) {
  const fontFamily = theme.font ? getFontFamilyValue(theme.font) : null;
  const backgroundImage = theme.backgroundImage
    ? `url(${theme.backgroundImage})`
    : 'none';

  const suffix = important ? ' !important' : '';
  // themeCssVariables() fills every --color-sys-* var: null title colours
  // (all default themes) fall back to a readable colour and 0..100-scale
  // values are normalised, so no var is ever empty/invalid (an invalid var
  // made header/content text inherit a dark default on dark themes).
  const colorVars = Object.entries(themeCssVariables(theme))
    .map(([name, value]) => `${name}: ${value}${suffix};`)
    .join('\n          ');

  return (
    <style>
      {`:root {
          ${colorVars}
          --font-sys-body: ${fontFamily || 'initial'};
        }

        .app-page {
          background-image: ${backgroundImage} ${important ? '!important' : ''};
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          background-attachment: fixed;
        }`}
    </style>
  );
}

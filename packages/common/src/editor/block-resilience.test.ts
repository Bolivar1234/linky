// LINKY-14: one block must never take the whole editor (or public page) down.
// Lives here because apps/frontend has no test runner; it imports the app's
// files directly, like auth/frontend-middleware.test.ts.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Non-literal specifiers keep tsc (rootDir) from pulling the app files in.
const MAP_CLIENT = '../../../../apps/frontend/lib/blocks/map/ui-client';
const BOUNDARY = '../../../../apps/frontend/app/components/BlockErrorBoundary';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('map block without a Mapbox token', () => {
  // The map chunk threw at module evaluation when the token was missing. It
  // only loads once a map block scrolls near the viewport, so the editor
  // crashed with "Application error" mid-scroll.
  it('loads without throwing', async () => {
    vi.stubEnv('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN', '');
    await expect(import(/* @vite-ignore */ MAP_CLIENT)).resolves.toBeDefined();
  });

  it('renders a placeholder instead of a map', async () => {
    vi.stubEnv('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN', '');
    const { MapboxMap } = await import(/* @vite-ignore */ MAP_CLIENT);
    const html = renderToStaticMarkup(
      createElement(MapboxMap, {
        coords: { long: 103.85, lat: 1.28 },
        mapTheme: 'STREETS',
      })
    );
    expect(html).toContain('Map unavailable');
  });
});

describe('BlockErrorBoundary', () => {
  it('turns a render error into a contained fallback', async () => {
    const { BlockErrorBoundary } = await import(/* @vite-ignore */ BOUNDARY);
    const state = BlockErrorBoundary.getDerivedStateFromError(
      new Error('boom')
    );
    const boundary = new BlockErrorBoundary({ children: 'child' });
    boundary.state = state;

    const html = renderToStaticMarkup(boundary.render());
    expect(html).toContain('This block couldn&#x27;t be displayed');
    expect(html).not.toContain('child');
  });

  it('renders its children when nothing failed', async () => {
    const { BlockErrorBoundary } = await import(/* @vite-ignore */ BOUNDARY);
    const html = renderToStaticMarkup(
      createElement(BlockErrorBoundary, null, 'all good')
    );
    expect(html).toBe('all good');
  });
});

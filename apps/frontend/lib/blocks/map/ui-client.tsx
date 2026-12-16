'use client';

import { MapBlockConfig, mapThemes } from '@trylinky/blocks';
import mapboxgl, { Map } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useEffect, useRef } from 'react';

// Missing token = maps not configured for this deploy. This chunk only loads
// once a map block scrolls near the viewport, so throwing here crashed the
// whole editor mid-scroll (LINKY-14). Render a placeholder instead.
const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
if (accessToken) {
  mapboxgl.accessToken = accessToken;
}

export type Props = {
  className?: string;
} & MapBlockConfig;

export function MapboxMap({ className, mapTheme, coords }: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapBoxRef = useRef<Map | null>(null);

  // Unknown themes fall back to the default theme object (not its string).
  const mapBoxMapTheme = mapThemes[mapTheme] ?? mapThemes.STREETS;

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!accessToken || !container || !coords) return;

    const map = new mapboxgl.Map({
      container,
      style: mapBoxMapTheme.value,
      center: [coords.long, coords.lat],
      zoom: 12,
      interactive: false,
    });
    mapBoxRef.current = map;

    let timeoutId: number | undefined;
    const resizer = new ResizeObserver(() => {
      clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => map.resize(), 10);
    });
    resizer.observe(container);

    return () => {
      clearTimeout(timeoutId);
      resizer.disconnect();
      map.remove();
      mapBoxRef.current = null;
    };
  }, [coords, mapBoxMapTheme]);

  if (!accessToken) {
    return (
      <div
        className={className}
        style={{ width: '100%', height: '100%' }}
        role="img"
        aria-label="Map unavailable"
      >
        <div className="flex h-full w-full items-center justify-center bg-sys-bg-secondary text-sm text-sys-label-secondary">
          Map unavailable
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mapContainerRef}
      className={className}
      style={{ width: '100%', height: '100%' }}
    />
  );
}

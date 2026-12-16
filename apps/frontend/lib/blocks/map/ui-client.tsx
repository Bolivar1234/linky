'use client';

import { MapBlockConfig, mapThemes } from '@trylinky/blocks';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useEffect, useRef, useState } from 'react';

const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();

export type Props = {
  className?: string;
} & MapBlockConfig;

export function MapboxMap({ className, mapTheme, coords }: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  const mapBoxMapTheme = mapThemes[mapTheme] ?? mapThemes.STREETS;

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !coords || !accessToken || failed) return;

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        accessToken,
        container,
        style: mapBoxMapTheme.value,
        center: [coords.long, coords.lat],
        zoom: 12,
        interactive: false,
      });
    } catch {
      // WebGL can be unavailable in embedded browsers.
      setFailed(true);
      return;
    }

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
    };
  }, [coords, mapBoxMapTheme, failed]);

  if (!accessToken || failed) {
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

'use client';

import { useState } from 'react';

export function SpotifyCover({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      className="w-16 h-16 object-cover rounded-lg"
      alt=""
      onError={() => setFailed(true)}
      ref={(image) => {
        // The browser can finish a failed request before hydration.
        if (image?.complete && !image.naturalWidth) setFailed(true);
      }}
    />
  );
}

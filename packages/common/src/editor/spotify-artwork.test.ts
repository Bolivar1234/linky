import { describe, expect, it } from 'vitest';

const path = '../../../../apps/frontend/lib/blocks/spotify-playing-now/artwork';

describe('Spotify artwork', async () => {
  const { spotifyArtwork } = await import(/* @vite-ignore */ path);
  const large = { url: 'https://example.org/large.jpg' };
  const small = { url: 'https://example.org/small.jpg' };

  it('keeps the third cover for a full album response', () => {
    expect(spotifyArtwork([large, large, small])).toBe(small.url);
  });

  it('uses available art for one or two covers', () => {
    expect(spotifyArtwork([large])).toBe(large.url);
    expect(spotifyArtwork([large, small])).toBe(large.url);
  });

  it('skips absent or blank URLs', () => {
    expect(spotifyArtwork([null, small, { url: ' ' }])).toBe(small.url);
    for (const covers of [undefined, null, [], [{}, { url: ' ' }]]) {
      expect(spotifyArtwork(covers)).toBeUndefined();
    }
  });
});

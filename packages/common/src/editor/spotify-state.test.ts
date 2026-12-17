import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const fetchData = vi.hoisted(() => vi.fn());
vi.mock(
  '../../../../apps/frontend/lib/blocks/spotify-playing-now/utils',
  () => ({ fetchData })
);

async function render(data: unknown, isEditable = false) {
  fetchData.mockResolvedValueOnce(data);
  const path =
    '../../../../apps/frontend/lib/blocks/spotify-playing-now/ui-server';
  const { SpotifyPlayingNowServerUI } = await import(/* @vite-ignore */ path);
  return renderToStaticMarkup(
    await SpotifyPlayingNowServerUI({ blockId: 'demo', isEditable })
  );
}

describe('Spotify display', () => {
  it('reserves connection instructions for the editor', async () => {
    const empty = { data: null, noIntegration: true };
    expect(await render(empty, true)).toContain('Edit this block');
    expect(await render(empty)).not.toContain('Edit this block');
  });
  it('does not show blank artwork, self links or a playback claim without a track', async () => {
    for (const data of [null, {}, { name: ' ' }]) {
      const html = await render({ data });
      expect(html).toContain('No Spotify track');
      expect(html).not.toMatch(/<img|href=|Recently Played|Playing Now/);
    }
  });
  it('preserves playback details without requiring artwork or a URL', async () => {
    const html = await render({
      data: {
        name: 'Sample track',
        artistName: 'Demo artist',
        isPlayingNow: true,
      },
    });
    expect(html).toContain('Playing Now');
    expect(html).toContain('Sample track');
    expect(html).not.toMatch(/<img|href=/);
  });
  it('renders a recent track with artwork and a destination', async () => {
    const html = await render({
      data: {
        name: 'Example',
        imageUrl: 'https://example.org/cover',
        hyperlink: 'https://open.spotify.com/track/example',
      },
    });
    expect(html).toContain('Recently Played');
    expect(html).toContain('https://open.spotify.com/track/example');
    expect(html).toContain('<img');
  });
  it('keeps playback text and treats the cover as decorative', async () => {
    const html = await render({
      data: {
        name: 'Queens set',
        artistName: 'Studio',
        imageUrl: 'https://example.org/track-two.png',
      },
    });
    expect(html).toContain('Queens set');
    expect(html).toContain('Studio');
    expect(html).toContain('src="https://example.org/track-two.png"');
    expect(html).toContain('alt=""');
  });
});

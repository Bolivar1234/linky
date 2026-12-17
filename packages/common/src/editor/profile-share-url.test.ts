import { describe, expect, it } from 'vitest';

const path = '../../../../apps/frontend/app/components/profile-share-url';

describe('public profile sharing', async () => {
  const { profileShareUrl } = await import(/* @vite-ignore */ path);
  it.each([
    [
      'https://nyc.invalid/artist?ref=ig&utm_source=feed#bio',
      'https://nyc.invalid/artist',
    ],
    ['https://custom.invalid/?click=fixture', 'https://custom.invalid/'],
    [
      'https://nyc.invalid/queens_studio_demo',
      'https://nyc.invalid/queens_studio_demo',
    ],
    ['http://localhost:3000/a%20b#section', 'http://localhost:3000/a%20b'],
  ])('shares only the public address for %s', (input, expected) => {
    const location = new URL(input);
    expect(profileShareUrl(location)).toBe(expected);
    expect(location.href).toBe(input);
  });
});

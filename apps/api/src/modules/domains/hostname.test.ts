import { normaliseHostname } from './hostname';
import { describe, expect, it } from 'vitest';

describe('normaliseHostname', () => {
  it.each([
    ['Links.Example.com', 'links.example.com'],
    ['https://links.example.com/', 'links.example.com'],
    ['links.example.com.', 'links.example.com'],
    ['  example.com ', 'example.com'],
    ['bücher.de', 'xn--bcher-kva.de'],
  ])('accepts %s', (input, expected) => {
    expect(normaliseHostname(input, 'lin.ky')).toEqual({
      ok: true,
      hostname: expected,
    });
  });

  it.each([
    '',
    'localhost',
    'example',
    '127.0.0.1',
    'lin.ky',
    'foo.lin.ky',
    'foo.abtme.nyc',
    'x.vercel.app',
    'a b.com',
    'a.com/path',
    '-a.example.com',
  ])('rejects %s', (input) => {
    expect(normaliseHostname(input, 'lin.ky').ok).toBe(false);
  });
});

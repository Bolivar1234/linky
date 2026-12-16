import { postLoginPath, safeRedirectPath } from './redirect';
import { describe, expect, it } from 'vitest';

describe('safeRedirectPath', () => {
  it('keeps same-site paths', () => {
    expect(safeRedirectPath('/new')).toBe('/new');
    expect(safeRedirectPath('/e/abc?x=1')).toBe('/e/abc?x=1');
  });

  it('rejects missing, absolute and protocol-relative values', () => {
    expect(safeRedirectPath(null)).toBeNull();
    expect(safeRedirectPath(undefined)).toBeNull();
    expect(safeRedirectPath('')).toBeNull();
    expect(safeRedirectPath('https://evil.example')).toBeNull();
    expect(safeRedirectPath('//evil.example')).toBeNull();
  });

  it('rejects backslash paths that browsers read as protocol-relative', () => {
    expect(safeRedirectPath('/\\evil.example')).toBeNull();
    expect(safeRedirectPath('/\\/evil.example')).toBeNull();
  });
});

describe('postLoginPath', () => {
  it('sends a signed-in user to their safe redirectTo', () => {
    expect(postLoginPath('/new')).toBe('/new');
  });

  it('falls back to the editor without a usable redirectTo', () => {
    expect(postLoginPath(null)).toBe('/edit');
    expect(postLoginPath('https://evil.example')).toBe('/edit');
    expect(postLoginPath('/\\evil.example')).toBe('/edit');
  });

  it('never sends a signed-in user back to /login (redirect loop)', () => {
    expect(postLoginPath('/login')).toBe('/edit');
    expect(postLoginPath('/login?redirectTo=/new')).toBe('/edit');
    expect(postLoginPath('/login/')).toBe('/edit');
    expect(postLoginPath('/loginhelp')).toBe('/loginhelp');
  });
});

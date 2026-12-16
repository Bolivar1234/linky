import {
  currentPageLabel,
  formatAnalyticsDay,
  resolveEditorEntry,
} from './index';
import { describe, expect, it } from 'vitest';

describe('resolveEditorEntry', () => {
  it('sends a signed-in account with zero pages to page creation', () => {
    expect(
      resolveEditorEntry({
        isSignedIn: true,
        activeOrganizationId: 'org-1',
        pageSlugs: [],
      })
    ).toBe('/new?freshOnboarding=true');
  });

  it('treats null/empty slugs as no page', () => {
    expect(
      resolveEditorEntry({
        isSignedIn: true,
        activeOrganizationId: 'org-1',
        pageSlugs: [null, undefined, ''],
      })
    ).toBe('/new?freshOnboarding=true');
  });

  it('opens the first page and keeps the query string', () => {
    expect(
      resolveEditorEntry({
        isSignedIn: true,
        activeOrganizationId: 'org-1',
        pageSlugs: ['vale'],
        query: 'showBilling=true',
      })
    ).toBe('/e/vale?showBilling=true');
  });

  it('sends a signed-out user to sign in, and a signed-in one with no organization to page creation', () => {
    expect(
      resolveEditorEntry({
        isSignedIn: false,
        activeOrganizationId: null,
        pageSlugs: [],
      })
    ).toBe('/login?redirectTo=/e');
    expect(
      resolveEditorEntry({
        isSignedIn: true,
        activeOrganizationId: null,
        pageSlugs: ['vale'],
      })
    ).toBe('/new?freshOnboarding=true');
  });
});

describe('currentPageLabel', () => {
  it('is null with no pages', () => {
    expect(currentPageLabel([], 'vale')).toBeNull();
    expect(currentPageLabel(undefined, 'vale')).toBeNull();
    expect(currentPageLabel(null, undefined)).toBeNull();
  });

  it('names the current page', () => {
    expect(currentPageLabel([{ slug: 'a' }, { slug: 'vale' }], 'vale')).toBe(
      '/vale'
    );
  });
});

describe('formatAnalyticsDay', () => {
  it('preserves calendar dates across New York winter and summer offsets', () => {
    expect(formatAnalyticsDay('2026-01-01')).toBe('Jan 1');
    expect(formatAnalyticsDay('2026-07-01')).toBe('Jul 1');
  });

  it('keeps an invalid chart tick from crashing the editor', () => {
    expect(formatAnalyticsDay('invalid')).toBe('');
  });
});

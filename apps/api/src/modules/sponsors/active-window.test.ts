import { isSponsorActive } from './active-window';
import { describe, expect, it } from 'vitest';

const window = {
  startDate: new Date('2026-12-01T00:00:00.000Z'),
  endDate: new Date('2026-12-31T00:00:00.000Z'),
};

describe('isSponsorActive', () => {
  it('is active strictly inside the window', () => {
    expect(isSponsorActive(window, new Date('2026-12-14T12:00:00Z'))).toBe(
      true
    );
  });

  it('is active at exactly startDate (inclusive)', () => {
    expect(isSponsorActive(window, window.startDate)).toBe(true);
  });

  it('is not active at exactly endDate (exclusive)', () => {
    expect(isSponsorActive(window, window.endDate)).toBe(false);
  });

  it('is not active before the window starts', () => {
    expect(isSponsorActive(window, new Date('2026-11-30T23:59:59.999Z'))).toBe(
      false
    );
  });

  it('is not active after the window ends', () => {
    expect(isSponsorActive(window, new Date('2027-01-01T00:00:00Z'))).toBe(
      false
    );
  });
});

import { blockPickerClickAction, blockPickerAvailability } from './index';
import { describe, expect, it } from 'vitest';

// Danny's request (LINKY-14): match upstream. On desktop a block is added by
// dragging it onto the grid; a click on the tile must not add it. Mobile has
// no drag, so a tap adds the block there.
describe('blockPickerClickAction', () => {
  it('does not add a block on a desktop click', () => {
    expect(blockPickerClickAction({ surface: 'desktop', atLimit: false })).toBe(
      'none'
    );
  });

  it('adds a block on a mobile tap', () => {
    expect(blockPickerClickAction({ surface: 'mobile', atLimit: false })).toBe(
      'add'
    );
  });

  it('opens the upgrade dialog at the block limit on either surface', () => {
    expect(blockPickerClickAction({ surface: 'desktop', atLimit: true })).toBe(
      'upgrade'
    );
    expect(blockPickerClickAction({ surface: 'mobile', atLimit: true })).toBe(
      'upgrade'
    );
  });
});

describe('blockPickerAvailability', () => {
  const page = { blocks: Array(7).fill({}), placedBlockCount: 6 };
  it('ignores stale counts on failed refresh', () =>
    expect(blockPickerAvailability(page, 6, true)).toBe('unknown'));
  it.each([5, 6])('waits while refreshing a cached count of %i', (count) => {
    const cached = { ...page, placedBlockCount: count };
    expect(blockPickerAvailability(cached, 6, false, true)).toBe('unknown');
  });
  it('keeps unplaced inserts outside the count', () =>
    expect(
      blockPickerAvailability({ ...page, placedBlockCount: 5 }, 6, false)
    ).toBe('available'));
  it('recognizes a confirmed limit', () =>
    expect(blockPickerAvailability(page, 6, false)).toBe('full'));
  it('handles old responses', () =>
    expect(blockPickerAvailability({ blocks: [] }, 6, false)).toBe(
      'available'
    ));
  it.each([
    undefined,
    {},
    { blocks: null },
    { blocks: [], placedBlockCount: 1 },
    { blocks: [], placedBlockCount: -1 },
    { blocks: [], placedBlockCount: null },
  ])('rejects incomplete counts %#', (p) =>
    expect(blockPickerAvailability(p, 6, false)).toBe('unknown')
  );
  it.each([undefined, 0, -1, NaN, '6'])('rejects invalid limit %#', (n) =>
    expect(blockPickerAvailability(page, n, false)).toBe('unknown')
  );
});

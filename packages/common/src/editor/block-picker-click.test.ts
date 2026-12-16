import { blockPickerClickAction } from './index';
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

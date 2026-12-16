import { uniqueById } from './index';
import { describe, expect, it } from 'vitest';

describe('uniqueById', () => {
  it('drops repeated layout entries for the same block, keeping the first', () => {
    const layout = [
      { i: 'a', y: 0 },
      { i: 'b', y: 1 },
      { i: 'a', y: 9 },
    ];
    expect(uniqueById(layout, (item) => item.i)).toEqual([
      { i: 'a', y: 0 },
      { i: 'b', y: 1 },
    ]);
  });

  it('drops a pending skeleton once the real block with its key is rendered', () => {
    const real = { key: 'new-block', kind: 'real' };
    const skeleton = { key: 'new-block', kind: 'skeleton' };
    expect(uniqueById([real, skeleton], (el) => el.key)).toEqual([real]);
  });

  it('keeps items without an id', () => {
    expect(
      uniqueById([{ key: null }, { key: null }], (el) => el.key)
    ).toHaveLength(2);
  });
});

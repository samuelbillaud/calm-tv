import { describe, expect, it } from 'vitest';

import { moveInGrid, nearestByX } from '../../src/ui/navigation.ts';

describe('nearestByX', () => {
  it('finds the element right above or below', () => {
    expect(nearestByX([1570, 1640, 1725, 1813], 1372)).toBe(0);
    expect(nearestByX([1570, 1640, 1725, 1813], 1800)).toBe(3);
  });
});

describe('moveInGrid', () => {
  // 11 items in 5 columns:
  //  0  1  2  3  4
  //  5  6  7  8  9
  // 10
  it('stays inside the row at the edges', () => {
    expect(moveInGrid(0, 'left', 11, 5)).toBe(0);
    expect(moveInGrid(4, 'right', 11, 5)).toBe(4);
    expect(moveInGrid(10, 'right', 11, 5)).toBe(10);
  });

  it('moves between rows', () => {
    expect(moveInGrid(2, 'down', 11, 5)).toBe(7);
    expect(moveInGrid(7, 'up', 11, 5)).toBe(2);
    expect(moveInGrid(2, 'up', 11, 5)).toBe(2);
  });

  it('lands on the last item of a shorter last row', () => {
    expect(moveInGrid(8, 'down', 11, 5)).toBe(10);
    expect(moveInGrid(10, 'down', 11, 5)).toBe(10);
  });
});

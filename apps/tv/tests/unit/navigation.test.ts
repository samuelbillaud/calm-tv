import { describe, expect, it } from 'vitest';

import {
  gridPositions,
  moveInSections,
  nearestByX,
  scrollToShow,
} from '../../src/ui/navigation.ts';

describe('nearestByX', () => {
  it('finds the element right above or below', () => {
    expect(nearestByX([1570, 1640, 1725, 1813], 1372)).toBe(0);
    expect(nearestByX([1570, 1640, 1725, 1813], 1800)).toBe(3);
  });
});

describe('moveInSections', () => {
  // One section of 11 items in 5 columns:
  //  0  1  2  3  4
  //  5  6  7  8  9
  // 10
  it('stays inside the row at the edges', () => {
    expect(moveInSections(0, 'left', [11], 5)).toBe(0);
    expect(moveInSections(4, 'right', [11], 5)).toBe(4);
    expect(moveInSections(10, 'right', [11], 5)).toBe(10);
  });

  it('moves between rows', () => {
    expect(moveInSections(2, 'down', [11], 5)).toBe(7);
    expect(moveInSections(7, 'up', [11], 5)).toBe(2);
    expect(moveInSections(2, 'up', [11], 5)).toBe(2);
  });

  it('lands on the last item of a shorter last row', () => {
    expect(moveInSections(8, 'down', [11], 5)).toBe(10);
    expect(moveInSections(10, 'down', [11], 5)).toBe(10);
  });

  // Sections of 3 and 7 items, each starting on a new row:
  //  0  1  2
  //  3  4  5  6  7
  //  8  9
  it('starts each section on a new row', () => {
    expect(moveInSections(2, 'right', [3, 7], 5)).toBe(2);
    expect(moveInSections(3, 'left', [3, 7], 5)).toBe(3);
  });

  it('moves between sections, keeping the column', () => {
    expect(moveInSections(1, 'down', [3, 7], 5)).toBe(4);
    expect(moveInSections(6, 'up', [3, 7], 5)).toBe(2);
    expect(moveInSections(7, 'down', [3, 7], 5)).toBe(9);
  });

  it('ignores empty sections', () => {
    expect(moveInSections(0, 'down', [0, 7], 5)).toBe(5);
  });
});

describe('gridPositions', () => {
  it('counts rows across sections, and within each', () => {
    expect(gridPositions([2, 6], 5)).toEqual([
      { row: 0, column: 0, rowInSection: 0 },
      { row: 0, column: 1, rowInSection: 0 },
      { row: 1, column: 0, rowInSection: 0 },
      { row: 1, column: 1, rowInSection: 0 },
      { row: 1, column: 2, rowInSection: 0 },
      { row: 1, column: 3, rowInSection: 0 },
      { row: 1, column: 4, rowInSection: 0 },
      { row: 2, column: 0, rowInSection: 1 },
    ]);
  });
});

describe('scrollToShow', () => {
  const view = { height: 500, content: 1200, margin: 40 };

  it('does not move when the span is visible', () => {
    expect(scrollToShow(0, { top: 100, bottom: 300 }, view)).toBe(0);
  });

  it('scrolls down just enough to show a span below', () => {
    expect(scrollToShow(0, { top: 600, bottom: 800 }, view)).toBe(340);
  });

  it('scrolls up just enough to show a span above', () => {
    expect(scrollToShow(340, { top: 200, bottom: 400 }, view)).toBe(160);
  });

  it('never scrolls past the content', () => {
    expect(scrollToShow(0, { top: 0, bottom: 100 }, view)).toBe(0);
    expect(scrollToShow(0, { top: 1100, bottom: 1200 }, view)).toBe(700);
    expect(scrollToShow(0, { top: 300, bottom: 400 }, { ...view, content: 300 })).toBe(0);
  });
});

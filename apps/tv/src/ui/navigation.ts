/**
 * Remote control navigation helpers. Pure functions.
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Spatial navigation: index of the element whose horizontal centre is nearest to `x`
 * (e.g. ↑ from an app goes to the top bar button right above it).
 */
export function nearestByX(centres: readonly number[], x: number): number {
  let best = 0;
  let bestDistance = Infinity;

  centres.forEach((centre, i) => {
    const distance = Math.abs(centre - x);

    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  });

  return best;
}

/** Where an item sits in a grid made of sections, each starting on a new row. */
export interface GridPosition {
  /** Row, counted across every section. */
  row: number;
  column: number;
  /** Row inside its own section. */
  rowInSection: number;
}

/** The position of every item of a grid of sections of `sizes` items, laid out in `columns` columns. */
export function gridPositions(sizes: readonly number[], columns: number): GridPosition[] {
  const positions: GridPosition[] = [];
  let firstRow = 0;

  for (const size of sizes) {
    for (let i = 0; i < size; i++) {
      const rowInSection = Math.floor(i / columns);

      positions.push({ row: firstRow + rowInSection, column: i % columns, rowInSection });
    }
    firstRow += Math.ceil(size / columns);
  }

  return positions;
}

/**
 * Moves inside a grid of sections (`sizes` items each, every section starting on a new row); stays
 * put at the edges. Up and down keep the column, or land on the last item of a shorter row.
 */
export function moveInSections(
  index: number,
  direction: Direction,
  sizes: readonly number[],
  columns: number,
): number {
  const positions = gridPositions(sizes, columns);
  const here = positions[index];

  if (!here) {
    return index;
  }
  const sameRow = (row: number) =>
    positions.flatMap((position, i) => (position.row === row ? [i] : []));

  switch (direction) {
    case 'left':
      return here.column === 0 ? index : index - 1;
    case 'right':
      return positions[index + 1]?.row === here.row ? index + 1 : index;
    case 'up':
    case 'down': {
      const row = sameRow(here.row + (direction === 'up' ? -1 : 1));

      return row[Math.min(here.column, row.length - 1)] ?? index;
    }
  }
}

/**
 * The scroll offset that shows the span from `top` to `bottom` (plus `margin` around it) in a
 * viewport of `height`, moving as little as possible from `scroll`, without scrolling past the
 * content.
 */
export function scrollToShow(
  scroll: number,
  span: { top: number; bottom: number },
  view: { height: number; content: number; margin: number },
): number {
  const { top, bottom } = span;
  const { height, content, margin } = view;
  let next = scroll;

  if (top - margin < next) {
    next = top - margin;
  } else if (bottom + margin > next + height) {
    next = bottom + margin - height;
  }

  return clamp(next, 0, Math.max(0, content - height));
}

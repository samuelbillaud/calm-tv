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

/** Moves inside a grid of `count` items laid out in `columns` columns; stays put at the edges. */
export function moveInGrid(
  index: number,
  direction: Direction,
  count: number,
  columns: number,
): number {
  switch (direction) {
    case 'left':
      return index % columns === 0 ? index : index - 1;
    case 'right':
      return index % columns === columns - 1 || index === count - 1 ? index : index + 1;
    case 'up':
      return index - columns >= 0 ? index - columns : index;
    case 'down': {
      if (index + columns < count) {
        return index + columns;
      }
      // Shorter last row: land on its last item rather than doing nothing.
      const hasRowBelow = Math.floor((count - 1) / columns) > Math.floor(index / columns);

      return hasRowBelow ? count - 1 : index;
    }
  }
}

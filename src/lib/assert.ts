/**
 * Small guards for values the type system cannot prove are there (array items, DOM nodes).
 * They fail loudly instead of letting an `undefined` travel through the code.
 */

/** Returns `value`, or throws if it is `null` or `undefined`. */
export function defined<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) {
    throw new Error(`Calm TV: ${what} is missing`);
  }

  return value;
}

/** Item at `index`, which must exist. */
export const itemAt = <T>(list: readonly T[], index: number): T =>
  defined(list[index], `item ${index}`);

/** Swaps two items of a list in place. */
export function swap<T>(list: T[], i: number, j: number): void {
  const a = itemAt(list, i);
  const b = itemAt(list, j);

  list[i] = b;
  list[j] = a;
}

/** First element matching `selector` inside `root`, which must exist. */
export function requireElement<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  return defined(root.querySelector<T>(selector), selector);
}

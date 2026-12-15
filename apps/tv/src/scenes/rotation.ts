/**
 * "Random" landscape mode: one landscape per day, stable all day, changing at midnight.
 *
 * Days are grouped in cycles as long as the list of landscapes; each cycle is a seeded shuffle,
 * so every landscape appears exactly once per cycle and never twice in a row (even across cycles).
 * Pure functions.
 */

import { itemAt, swap } from '../lib/assert.ts';

/** Small deterministic PRNG (mulberry32). */
function random(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(list: readonly T[], seed: number): T[] {
  const next = random(seed * 7919 + 13);
  const result = list.slice();

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));

    swap(result, i, j);
  }

  return result;
}

function cycle<T>(index: number, list: readonly T[]): T[] {
  const order = shuffle(list, index);

  // Avoid repeating the last landscape of the previous cycle.
  if (order.length > 1 && order[0] === shuffle(list, index - 1).at(-1)) {
    swap(order, 0, 1);
  }

  return order;
}

/** Local calendar day number of a timestamp. */
export function dayNumber(t: number): number {
  const d = new Date(t);

  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** Festive season test on a day number (1 December → 6 January). */
function festiveDay(day: number): boolean {
  const d = new Date(day * 86_400_000);

  return d.getUTCMonth() === 11 || (d.getUTCMonth() === 0 && d.getUTCDate() <= 6);
}

/** Is `t` within the festive season (1 December → 6 January)? */
export const isFestive = (t: number): boolean => festiveDay(dayNumber(t));

function rawPick<T extends string>(day: number, ids: readonly T[], seasonal: readonly T[]): T {
  const list = festiveDay(day) ? ids : ids.filter((id) => !seasonal.includes(id));
  const block = Math.floor(day / list.length);

  return itemAt(cycle(block, list), day - block * list.length);
}

/**
 * Landscape of the day.
 * @param ids all landscapes
 * @param seasonal landscapes only drawn during the festive season
 */
export function sceneOfDay<T extends string>(
  t: number,
  ids: readonly T[],
  seasonal: readonly T[] = [],
): T {
  const day = dayNumber(t);
  const today = rawPick(day, ids, seasonal);
  const yesterday = rawPick(day - 1, ids, seasonal);

  if (today !== yesterday) {
    return today;
  }
  // Only possible on the day the list changes (start or end of the festive season):
  // take another landscape, different from yesterday's and from tomorrow's.
  const tomorrow = rawPick(day + 1, ids, seasonal);
  const list = festiveDay(day) ? ids : ids.filter((id) => !seasonal.includes(id));

  return list.find((id) => id !== yesterday && id !== tomorrow) ?? today;
}

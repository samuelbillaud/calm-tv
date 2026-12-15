/**
 * The apps pinned to the home screen: an ordered list of app IDs. Pure functions.
 */

import type { AppInfo } from '../platform/types.ts';

import { swap } from '../lib/assert.ts';

/** Matches the configured names against the installed apps (case-insensitive, partial match). */
export function defaultFavorites(
  apps: readonly AppInfo[],
  names: readonly string[],
  max: number,
): string[] {
  const ids: string[] = [];

  for (const name of names) {
    const wanted = name.toLowerCase();
    const match =
      apps.find((app) => app.name.toLowerCase() === wanted) ??
      apps.find((app) => app.name.toLowerCase().includes(wanted));

    if (match && !ids.includes(match.id)) {
      ids.push(match.id);
    }
  }

  return ids.slice(0, max);
}

/**
 * Drops apps that are no longer installed, keeping the order, and the apps beyond `max` (a home
 * screen saved when more apps were allowed).
 */
export const pruneFavorites = (
  favorites: readonly string[],
  apps: readonly AppInfo[],
  max: number,
): string[] => favorites.filter((id) => apps.some((app) => app.id === id)).slice(0, max);

export type ToggleResult =
  | { status: 'added'; favorites: string[] }
  | { status: 'removed'; favorites: string[] }
  | { status: 'full' | 'last'; favorites: readonly string[] };

/** Adds the app to the end of the home screen, or removes it. The home screen keeps at least one app. */
export function toggleFavorite(
  favorites: readonly string[],
  id: string,
  max: number,
): ToggleResult {
  if (favorites.includes(id)) {
    if (favorites.length <= 1) {
      return { status: 'last', favorites };
    }

    return { status: 'removed', favorites: favorites.filter((f) => f !== id) };
  }
  if (favorites.length >= max) {
    return { status: 'full', favorites };
  }

  return { status: 'added', favorites: [...favorites, id] };
}

/** Moves the app at `index` by `delta` positions. Returns `null` if it would leave the list. */
export function moveFavorite(
  favorites: readonly string[],
  index: number,
  delta: number,
): string[] | null {
  const target = index + delta;

  if (index < 0 || index >= favorites.length || target < 0 || target >= favorites.length) {
    return null;
  }
  const next = favorites.slice();

  swap(next, index, target);

  return next;
}

import { describe, expect, it } from 'vitest';

import {
  defaultFavorites,
  moveFavorite,
  pruneFavorites,
  toggleFavorite,
} from '../../src/home/favorites.ts';
import { DEMO_APPS } from '../../src/platform/demo.ts';

describe('defaultFavorites', () => {
  it('matches the configured names against the installed apps, in order', () => {
    expect(defaultFavorites(DEMO_APPS, ['netflix', 'FreeTV', 'Prime'], 7)).toEqual([
      'demo.netflix',
      'demo.freetv',
      'demo.primevideo',
    ]);
  });

  it('skips apps that are not installed and respects the maximum', () => {
    expect(defaultFavorites(DEMO_APPS, ['Disney+', 'YouTube', 'Netflix'], 1)).toEqual([
      'demo.youtube',
    ]);
  });
});

describe('pruneFavorites', () => {
  it('drops uninstalled apps and keeps the order', () => {
    expect(pruneFavorites(['demo.m6', 'gone', 'demo.tf1'], DEMO_APPS, 5)).toEqual([
      'demo.m6',
      'demo.tf1',
    ]);
  });

  it('keeps the first apps when more were saved than allowed', () => {
    expect(
      pruneFavorites(['demo.m6', 'demo.tf1', 'demo.youtube', 'demo.netflix'], DEMO_APPS, 2),
    ).toEqual(['demo.m6', 'demo.tf1']);
  });
});

describe('toggleFavorite', () => {
  it('adds at the end and removes', () => {
    expect(toggleFavorite(['a'], 'b', 7)).toEqual({ status: 'added', favorites: ['a', 'b'] });
    expect(toggleFavorite(['a', 'b'], 'a', 7)).toEqual({ status: 'removed', favorites: ['b'] });
  });

  it('keeps at least one app and at most `max`', () => {
    expect(toggleFavorite(['a'], 'a', 7).status).toBe('last');
    expect(toggleFavorite(['a', 'b'], 'c', 2).status).toBe('full');
  });
});

describe('moveFavorite', () => {
  it('swaps with the neighbour', () => {
    expect(moveFavorite(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveFavorite(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
  });

  it('refuses to leave the list', () => {
    expect(moveFavorite(['a', 'b'], 0, -1)).toBeNull();
    expect(moveFavorite(['a', 'b'], 1, 1)).toBeNull();
  });
});

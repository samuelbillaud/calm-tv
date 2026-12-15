/**
 * Launchpad: every installed app in a grid, plus an "Add" tile that opens the Samsung store.
 * In reorder mode, a badge on each app adds it to (+) or removes it from (✓) the home screen.
 */

import type { AppInfo } from '../platform/types.ts';

import { requireElement } from '../lib/assert.ts';
import { forceReflow } from '../ui/geometry.ts';
import { createTile } from './tiles.ts';

export const LAUNCHPAD_COLUMNS = 5;

export interface Launchpad {
  readonly cells: readonly HTMLElement[];
  readonly isOpen: boolean;
  render(apps: readonly AppInfo[], favorites: readonly string[]): void;
  updateBadges(favorites: readonly string[]): void;
  focus(index: number): void;
  open(): void;
  close(): void;
}

export function createLaunchpad(overlay: HTMLElement): Launchpad {
  const grid = requireElement('.lgrid', overlay);
  let cells: HTMLElement[] = [];
  let isOpen = false;
  let closeTimer = 0;

  const launchpad: Launchpad = {
    get cells() {
      return cells;
    },
    get isOpen() {
      return isOpen;
    },

    render(apps, favorites) {
      cells = [...apps.map((app) => createTile('app', app)), createTile('store')];
      grid.replaceChildren(...cells);
      launchpad.updateBadges(favorites);
    },

    updateBadges(favorites) {
      for (const cell of cells) {
        const badge = cell.querySelector('.badge');

        if (!badge) {
          continue;
        }
        const pinned = favorites.includes(cell.dataset.id ?? '');

        badge.classList.toggle('on', pinned);
        badge.textContent = pinned ? '✓' : '+';
      }
    },

    focus(index) {
      cells.forEach((cell, i) => cell.classList.toggle('focused', i === index));
    },

    open() {
      window.clearTimeout(closeTimer);
      isOpen = true;
      overlay.classList.remove('closing');
      overlay.classList.add('show');
      // Tiles cascade in from the top-left corner.
      cells.forEach((cell, i) => {
        cell.style.animationDelay = `${(Math.floor(i / LAUNCHPAD_COLUMNS) + (i % LAUNCHPAD_COLUMNS)) * 0.03}s`;
      });
      grid.classList.remove('cascade');
      forceReflow(grid);
      grid.classList.add('cascade');
    },

    close() {
      isOpen = false;
      overlay.classList.add('closing');
      closeTimer = window.setTimeout(() => overlay.classList.remove('show', 'closing'), 200);
    },
  };

  return launchpad;
}

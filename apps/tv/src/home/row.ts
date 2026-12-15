/**
 * The home row: favourite apps followed by the "All apps" tile.
 */

import type { AppInfo } from '../platform/types.ts';

import { ICONS } from '../icons.ts';
import { createTile } from './tiles.ts';

export interface HomeRow {
  readonly cells: readonly HTMLElement[];
  /** Renders the given apps. Existing tiles are reused, so a reorder animates instead of flashing. */
  render(apps: readonly AppInfo[]): void;
  focus(index: number | null): void;
  grab(index: number | null): void;
}

export function createHomeRow(container: HTMLElement): HomeRow {
  let cells: HTMLElement[] = [];
  let launcher: HTMLElement | null = null;

  return {
    get cells() {
      return cells;
    },

    render(apps) {
      const existing = new Map(
        cells.filter((c) => c.dataset.kind === 'app').map((c) => [c.dataset.id, c]),
      );

      launcher ??= createTile('launcher');
      cells = [...apps.map((app) => existing.get(app.id) ?? createTile('app', app)), launcher];
      // In reorder mode, the badge reminds that ↓ removes the app from the home screen.
      cells.forEach((cell) => {
        const badge = cell.querySelector('.badge');

        if (badge) {
          badge.innerHTML = ICONS.minus;
        }
      });
      cells.forEach((cell, i) => {
        if (container.children[i] !== cell) {
          container.insertBefore(cell, container.children[i] ?? null);
        }
      });
      while (container.children.length > cells.length) {
        container.lastElementChild?.remove();
      }
    },

    focus(index) {
      cells.forEach((cell, i) => {
        cell.classList.toggle('focused', i === index);
        cell.classList.toggle('near', index !== null && Math.abs(i - index) === 1);
      });
    },

    grab(index) {
      cells.forEach((cell, i) => cell.classList.toggle('grabbed', i === index));
    },
  };
}

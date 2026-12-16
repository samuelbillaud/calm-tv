/**
 * Launchpad: every installed app in a grid, in two sections. The favourites (the apps on the home
 * screen, in their order) come first, then the other apps and an "Add" tile that opens the Samsung
 * store. In reorder mode, a badge on each app adds it to (+) or removes it from (✓) the home screen.
 * The grid scrolls to keep the selected app in view.
 */

import type { AppInfo } from '../platform/types.ts';

import { MAX_FAVORITES } from '../config.ts';
import { t } from '../i18n.ts';
import { ICONS } from '../icons.ts';
import { requireElement } from '../lib/assert.ts';
import { forceReflow } from '../ui/geometry.ts';
import { gridPositions, scrollToShow } from '../ui/navigation.ts';
import { createTile } from './tiles.ts';

/** One row per section start: the favourites always fit on the first row. */
export const LAUNCHPAD_COLUMNS = MAX_FAVORITES;

/**
 * Room kept around the selected app when the grid scrolls: the faded edge of the window (48 px, in
 * overlays.css) and the room the app takes as it grows and rises.
 */
const SCROLL_MARGIN = 80;

export interface Launchpad {
  readonly cells: readonly HTMLElement[];
  /** The number of cells in each section, in order. */
  readonly sections: readonly number[];
  readonly isOpen: boolean;
  /** Builds the grid, unless it was built from the same apps and favourites (no rebuild). */
  render(apps: readonly AppInfo[], favorites: readonly string[]): void;
  updateBadges(favorites: readonly string[]): void;
  focus(index: number): void;
  open(): void;
  close(): void;
}

/** A section of the grid, with its title when there is more than one section. */
function section(title: string | null, tiles: HTMLElement[]): HTMLElement {
  const element = document.createElement('section');
  const grid = document.createElement('div');

  grid.className = 'lgrid';
  grid.append(...tiles);
  if (title !== null) {
    const heading = document.createElement('h3');

    heading.textContent = title;
    element.append(heading);
  }
  element.append(grid);

  return element;
}

export function createLaunchpad(overlay: HTMLElement): Launchpad {
  const viewport = requireElement('.lscroll', overlay);
  const content = requireElement('.lcontent', overlay);

  content.style.setProperty('--columns', String(LAUNCHPAD_COLUMNS));
  let cells: HTMLElement[] = [];
  let sections: number[] = [];
  let scroll = 0;
  let isOpen = false;
  let closeTimer = 0;
  // What the grid was built from: built again only when it changes, not at every opening.
  let builtApps: readonly AppInfo[] | null = null;
  let builtFavorites = '';

  const scrollTo = (offset: number) => {
    scroll = offset;
    content.style.transform = `translateY(${-offset}px)`;
  };

  const launchpad: Launchpad = {
    get cells() {
      return cells;
    },
    get sections() {
      return sections;
    },
    get isOpen() {
      return isOpen;
    },

    render(apps, favorites) {
      const favoritesKey = favorites.join('\n');

      if (apps === builtApps && favoritesKey === builtFavorites) {
        return;
      }
      builtApps = apps;
      builtFavorites = favoritesKey;
      const pinned = favorites.flatMap((id) => apps.filter((app) => app.id === id));
      const others = apps.filter((app) => !favorites.includes(app.id));
      const favoriteTiles = pinned.map((app) => createTile('app', app));
      const otherTiles = [...others.map((app) => createTile('app', app)), createTile('store')];

      cells = [...favoriteTiles, ...otherTiles];
      if (favoriteTiles.length > 0) {
        sections = [favoriteTiles.length, otherTiles.length];
        content.replaceChildren(
          section(t('favorites'), favoriteTiles),
          section(t('otherApps'), otherTiles),
        );
      } else {
        sections = [otherTiles.length];
        content.replaceChildren(section(null, otherTiles));
      }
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
        badge.innerHTML = pinned ? ICONS.check : ICONS.plus;
      }
    },

    focus(index) {
      cells.forEach((cell, i) => cell.classList.toggle('focused', i === index));
      const cell = cells[index];
      const position = gridPositions(sections, LAUNCHPAD_COLUMNS)[index];

      if (!cell || !position) {
        return;
      }
      // On a section's first row, its title comes into view with it.
      const top =
        position.rowInSection === 0 ? (cell.closest('section')?.offsetTop ?? 0) : cell.offsetTop;

      scrollTo(
        scrollToShow(
          scroll,
          { top, bottom: cell.offsetTop + cell.offsetHeight },
          { height: viewport.clientHeight, content: content.offsetHeight, margin: SCROLL_MARGIN },
        ),
      );
    },

    open() {
      window.clearTimeout(closeTimer);
      isOpen = true;
      overlay.classList.remove('closing');
      overlay.classList.add('show');
      scrollTo(0);
      // The apps land together, as one layer: one animation per tile, each with its own delay,
      // dropped a third of the frames on the TV (measured with `pnpm tv:report`).
      content.classList.remove('entering');
      forceReflow(content);
      content.classList.add('entering');
    },

    close() {
      isOpen = false;
      overlay.classList.add('closing');
      closeTimer = window.setTimeout(() => overlay.classList.remove('show', 'closing'), 200);
    },
  };

  return launchpad;
}

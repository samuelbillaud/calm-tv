/**
 * App tiles, shared by the home row and the Launchpad.
 *
 *   div.cell[data-kind][data-id]
 *     div.tile          the squircle (div.face inside), focus ring and edit badge
 *     div.label         name under the tile (Launchpad)
 *     div.tip           tooltip above the tile (home row)
 */

import type { AppInfo } from '../platform/types.ts';

import { t } from '../i18n.ts';
import { ICONS } from '../icons.ts';
import { RING_PATH, TILE_PATH, TILE_SIZE } from './squircle.ts';

export type TileKind = 'app' | 'launcher' | 'store';

/** Exposes the tile shape to CSS (`clip-path: var(--squircle)`). */
export function installTileShape(root: HTMLElement = document.documentElement): void {
  root.style.setProperty('--squircle', `path('${TILE_PATH}')`);
}

const ringSvg = `<svg class="ring" viewBox="0 0 ${TILE_SIZE + 12} ${TILE_SIZE + 12}" aria-hidden="true"><path d="${RING_PATH}"/></svg>`;
const edgeSvg = `<svg class="edge" viewBox="0 0 ${TILE_SIZE} ${TILE_SIZE}" aria-hidden="true"><path d="${TILE_PATH}"/></svg>`;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);

  node.className = className;
  if (text !== undefined) {
    node.textContent = text;
  }

  return node;
}

function appFace(app: AppInfo): HTMLElement {
  if (!app.icon) {
    return drawnFace(app);
  }
  const face = el('div', 'face');
  const img = el('img', 'icon');

  // Some icons a TV reports cannot be loaded: the tile then shows the app's name instead.
  img.addEventListener('error', () => face.replaceWith(drawnFace(app)), { once: true });
  img.src = app.icon;
  img.alt = '';
  face.appendChild(img);

  return face;
}

/** A tile drawn by Calm TV: the app's colour and name (`TileFace`), or a plain tile with its name. */
function drawnFace(app: AppInfo): HTMLElement {
  const face = el('div', 'face');
  const look = app.face ?? { background: '#2a2f3a', text: app.name, fontSize: 26 };

  face.style.background = look.background;
  const word = el('div', 'word', look.text);

  word.style.fontSize = `${look.fontSize}px`;
  if (look.color) {
    word.style.color = look.color;
  }
  if (look.caption) {
    word.appendChild(el('small', '', look.caption));
  }
  face.appendChild(word);

  return face;
}

/** Main colour of an app (used by the launch transition). */
export function appTint(app: AppInfo): string {
  const background = app.face?.background ?? '#1a2030';

  return background.match(/#[0-9a-f]{6}/i)?.[0] ?? background;
}

export function createTile(kind: TileKind, app?: AppInfo): HTMLElement {
  const cell = el('div', 'cell');

  cell.dataset.kind = kind;
  const tile = el('div', kind === 'app' ? 'tile' : 'tile glass');

  let name: string;

  if (kind === 'app' && app) {
    cell.dataset.id = app.id;
    name = app.name;
    tile.appendChild(appFace(app));
    tile.insertAdjacentHTML('beforeend', ringSvg);
    tile.appendChild(el('span', 'badge'));
  } else {
    name = kind === 'launcher' ? t('allAppsTile') : t('addApps');
    const face = el('div', 'face');

    face.innerHTML =
      kind === 'launcher' ? `<div class="dots9">${'<i></i>'.repeat(9)}</div>` : ICONS.plus;
    tile.appendChild(face);
    tile.insertAdjacentHTML('beforeend', edgeSvg + ringSvg);
  }

  cell.append(tile, el('div', 'label', name), el('div', 'tip', name));

  return cell;
}

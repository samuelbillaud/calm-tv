/**
 * Boot sequence, driven by animation events rather than timers, so it never cuts an animation short:
 *   sky → landscape → clock → apps one by one → top bar
 * The first app is selected right after the last tile has landed.
 * The animations themselves live in src/styles/motion.css.
 */

const TILE_DELAY_S = 0.75;
const TILE_STAGGER_S = 0.09;
/** Safety net if an animationend event never comes (e.g. animations disabled). */
const FALLBACK_MS = 4500;

export interface BootCallbacks {
  /** All the tiles have landed: select the first app. */
  onTilesReady: () => void;
}

export function runBoot(
  stage: HTMLElement,
  tiles: readonly HTMLElement[],
  { onTilesReady }: BootCallbacks,
  motion = true,
): void {
  let tilesReady = false;
  const tilesDone = () => {
    if (tilesReady) {
      return;
    }
    tilesReady = true;
    stage.classList.remove('intro');
    onTilesReady();
  };
  const finish = () => {
    tilesDone();
    stage.classList.remove('boot');
    tiles.forEach((tile) => (tile.style.animationDelay = ''));
  };

  if (!motion) {
    finish();

    return;
  }

  tiles.forEach((tile, i) => {
    tile.style.animationDelay = `${TILE_DELAY_S + i * TILE_STAGGER_S}s`;
  });
  const lastTile = tiles.at(-1);

  lastTile?.addEventListener('animationend', function onEnd(event) {
    if (event.animationName !== 'pop-in') {
      return;
    }
    lastTile.removeEventListener('animationend', onEnd);
    tilesDone();
  });

  const topbar = stage.querySelector('.topbar');
  const fallback = window.setTimeout(finish, FALLBACK_MS);

  topbar?.addEventListener('animationend', function onEnd(event) {
    if (event.target !== topbar) {
      return;
    }
    topbar.removeEventListener('animationend', onEnd);
    window.clearTimeout(fallback);
    // The top bar is the last element to arrive; make sure the tiles are done too.
    if (tilesReady) {
      finish();
    } else {
      window.setTimeout(finish, 200);
    }
  });
  if (!tiles.length) {
    tilesDone();
  }
}

/**
 * Desktop demo shortcuts (never loaded on the TV):
 *   T  fast-forward: a whole day in 48 seconds, to watch the sun, the moon and the colours move
 *   P  next landscape
 */

import type { CalmTv } from './app.ts';

import { itemAt } from './lib/assert.ts';
import { SCENE_IDS } from './scenes/catalog.ts';

const DAY_IN_SECONDS = 48;

export function installDevKeys(app: CalmTv): void {
  let frame = 0;

  const stopLapse = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    app.setNow(Date.now);
  };

  const startLapse = () => {
    const realStart = performance.now();
    const simulatedStart = Date.now();
    const speed = 86_400 / DAY_IN_SECONDS;

    app.setNow(() => simulatedStart + (performance.now() - realStart) * speed);
    const loop = () => {
      app.tick();
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const key = event.key.toLowerCase();

    if (key === 't') {
      if (frame) {
        stopLapse();
      } else {
        startLapse();
      }
    } else if (key === 'p') {
      const next = itemAt(SCENE_IDS, (SCENE_IDS.indexOf(app.scene) + 1) % SCENE_IDS.length);

      app.showScene(next);
    }
  });
}

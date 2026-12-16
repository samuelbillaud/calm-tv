/**
 * Draws the frosted background of the panels (see src/lib/frost.ts): the sky, the sun or the moon
 * and the landscape, as painted, into a tiny blurred image, set as `--frost` on the stage. The
 * panels show it stretched to the stage, so it lines up with what is behind them.
 */

import type { FrostScene } from '../lib/frost.ts';

import { frostSvg } from '../lib/frost.ts';

/** A tenth of the stage: stretched back, it is as soft as a strong blur. */
const WIDTH = 192;
const HEIGHT = 108;
/** Drawn a little larger, so the blur does not darken the edges. */
const BLEED = 8;

export interface Frost {
  /** Draws the background again from what the sky shows now; quick, and never during a frame. */
  update(scene: FrostScene | null): void;
}

export function createFrost(stage: HTMLElement, land: SVGSVGElement): Frost {
  const canvas = document.createElement('canvas');

  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  let drawing = false;
  let next: FrostScene | null = null;

  /** The landscape as shown: its gradients, and only the scene on screen. */
  const landMarkup = () => {
    const clone = land.cloneNode(true) as SVGSVGElement;

    clone.querySelectorAll('[style*="display: none"]').forEach((node) => node.remove());
    clone.removeAttribute('id');
    clone.setAttribute('width', '1920');
    clone.setAttribute('height', '1080');

    return new XMLSerializer().serializeToString(clone);
  };

  const draw = (scene: FrostScene) =>
    new Promise<void>((resolve) => {
      const url = URL.createObjectURL(
        new Blob([frostSvg(scene, landMarkup())], { type: 'image/svg+xml' }),
      );
      const image = new Image();
      const done = () => {
        URL.revokeObjectURL(url);
        resolve();
      };

      image.addEventListener('load', () => {
        if (context) {
          context.filter = 'blur(3px)';
          context.drawImage(image, -BLEED, -BLEED, WIDTH + 2 * BLEED, HEIGHT + 2 * BLEED);
          stage.style.setProperty('--frost', `url("${canvas.toDataURL()}")`);
        }
        done();
      });
      image.addEventListener('error', done);
      image.src = url;
    });

  return {
    update(scene) {
      if (!scene || !context) {
        return;
      }
      next = scene;
      if (drawing) {
        return;
      }
      drawing = true;
      // After the frame being drawn: the image is made between frames, never in the way of one.
      setTimeout(async () => {
        while (next) {
          const current = next;

          next = null;
          // eslint-disable-next-line no-await-in-loop
          await draw(current);
        }
        drawing = false;
      }, 0);
    },
  };
}

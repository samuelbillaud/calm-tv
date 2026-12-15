/**
 * App launch transition: the tile expands to full screen (0.35 s), and shrinks back into it when the
 * user comes home (0.3 s). On the TV the app is launched at the same moment, so the animation never
 * delays it; in the browser demo the overlay stands in for the app.
 */

import { requireElement } from '../lib/assert.ts';
import { forceReflow, insetClip, visualRect } from './geometry.ts';

export interface LaunchOptions {
  title: string;
  subtitle: string;
  /** Background colour of the expanding surface. */
  tint: string;
  /** Tile to expand from; a plain fade when omitted. */
  from?: HTMLElement | undefined;
  /** Show the title, subtitle and hint (browser demo). */
  showText: boolean;
  hint: Node;
}

const TILE_RADIUS = 34;
const FULL = 'inset(0px 0px 0px 0px round 0px)';

export interface LaunchTransition {
  open(options: LaunchOptions): void;
  /** Shrinks back into the tile it came from if it is still on screen, or fades out. */
  close(): void;
  setSubtitle(text: string): void;
}

export function createLaunchTransition(stage: HTMLElement): LaunchTransition {
  const overlay = requireElement('#launch', stage);
  const title = requireElement('#launch-name', overlay);
  const subtitle = requireElement('#launch-sub', overlay);
  const hint = requireElement('#launch-hint', overlay);
  let origin: HTMLElement | undefined;
  let textTimer = 0;
  let hideTimer = 0;

  return {
    open(options) {
      window.clearTimeout(hideTimer);
      origin = options.from;
      title.textContent = options.showText ? options.title : '';
      subtitle.textContent = options.showText ? options.subtitle : '';
      hint.replaceChildren(...(options.showText ? [options.hint] : []));
      overlay.style.background = `radial-gradient(120% 120% at 50% 40%, ${options.tint} 0%, #060708 85%)`;

      // Start from the tile's rectangle (or transparent), then expand on the next frame.
      overlay.style.transition = 'none';
      overlay.style.clipPath = origin ? insetClip(visualRect(origin, stage), TILE_RADIUS) : FULL;
      overlay.style.opacity = origin ? '1' : '0';
      overlay.classList.remove('in');
      overlay.classList.add('show');
      forceReflow(overlay);
      overlay.style.transition = 'clip-path .35s var(--ease), opacity .25s var(--ease)';
      overlay.style.clipPath = FULL;
      overlay.style.opacity = '1';
      if (origin) {
        stage.classList.add('away');
      }

      window.clearTimeout(textTimer);
      textTimer = window.setTimeout(() => overlay.classList.add('in'), 120);
    },

    close() {
      window.clearTimeout(textTimer);
      overlay.classList.remove('in');
      stage.classList.remove('away');
      const target = origin?.isConnected && origin.closest('#row') ? origin : undefined;

      if (target) {
        overlay.style.transition = 'clip-path .3s var(--ease), opacity .18s var(--ease) .18s';
        overlay.style.clipPath = insetClip(visualRect(target, stage), TILE_RADIUS);
      } else {
        overlay.style.transition = 'opacity .25s var(--ease)';
      }
      overlay.style.opacity = '0';
      hideTimer = window.setTimeout(() => overlay.classList.remove('show'), 360);
      origin = undefined;
    },

    setSubtitle(text) {
      subtitle.textContent = text;
    },
  };
}

/**
 * Rectangles in the coordinates of the 1920×1080 stage, whatever the screen size.
 */

import type { Box } from '../sky/arc.ts';

export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;

/** Where the element is drawn right now, transforms included (e.g. a magnified tile). */
export function visualRect(el: Element, stage: HTMLElement): Box {
  const frame = stage.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  const k = frame.width / STAGE_WIDTH || 1;

  return {
    l: (rect.left - frame.left) / k,
    t: (rect.top - frame.top) / k,
    r: (rect.right - frame.left) / k,
    b: (rect.bottom - frame.top) / k,
  };
}

/** Where the element sits in the layout, ignoring transforms and running animations. */
export function layoutRect(el: HTMLElement, stage: HTMLElement): Box {
  let l = 0;
  let t = 0;
  let node: HTMLElement | null = el;

  while (node && node !== stage) {
    l += node.offsetLeft;
    t += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }

  return { l, t, r: l + el.offsetWidth, b: t + el.offsetHeight };
}

/** CSS `inset()` clip that shows only `box`, with rounded corners. */
export const insetClip = (box: Box, radius: number): string =>
  `inset(${box.t}px ${STAGE_WIDTH - box.r}px ${STAGE_HEIGHT - box.b}px ${box.l}px round ${radius}px)`;

/** Scales the stage to fit the window, centred. */
export function fitStage(scaler: HTMLElement): void {
  const k = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);

  scaler.style.transform = `translate(-50%, -50%) scale(${k})`;
  scaler.classList.add('ready');
}

/** Forces a style recalculation, so that a CSS animation or transition restarts from its first frame. */
export const forceReflow = (el: HTMLElement): number => el.offsetWidth;

/**
 * Report builds only: what slows the intro down. From the very start of the script, it notes the
 * long tasks (main thread busy 50 ms or more) and every late frame, with when they happened, so
 * they can be set against the start-up marks; and at what resolution the TV draws the page.
 */

import { bootSteps } from './boot-steps.ts';
import { type LateFrame, type LongTask, summarizeRender } from './lib/render.ts';

/** Watches the first seconds only: the intro and what follows it. */
const WATCH_MS = 6000;

const longTasks: LongTask[] = [];
const lateFrames: LateFrame[] = [];

export function startRenderProbe(): void {
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        longTasks.push({ at: Math.round(entry.startTime), ms: Math.round(entry.duration) });
      }
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    // No long task API: the late frames still tell when the screen froze.
  }
  let last = performance.now();
  const frame = (now: number) => {
    lateFrames.push({ at: Math.round(last), ms: Math.round(now - last) });
    last = now;
    if (now < WATCH_MS) {
      requestAnimationFrame(frame);
    }
  };

  requestAnimationFrame(frame);
}

/** What was seen, once the watch is over. */
export function renderReport(boot: Partial<Record<string, number>>) {
  const stage = document.getElementById('stage');

  return {
    resolution: {
      devicePixelRatio: window.devicePixelRatio,
      inner: `${window.innerWidth}×${window.innerHeight}`,
      screen: `${window.screen.width}×${window.screen.height}`,
      stage: stage ? `${stage.offsetWidth}×${stage.offsetHeight}` : null,
      stageTransform: stage ? getComputedStyle(stage).transform : null,
    },
    // The finer steps (src/boot-steps.ts) with the metrics' marks.
    ...summarizeRender(longTasks, lateFrames, { ...boot, ...bootSteps() }),
  };
}

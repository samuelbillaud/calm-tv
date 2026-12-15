/**
 * Performance measures, read on the TV in About & diagnostics.
 *
 *   - start-up: milestones from the moment the page started loading (`performance.now()` origin);
 *   - key → frame: from a key press to just after the next frame, i.e. how fast the screen answers;
 *   - OK → launch: from the key that launched an app to the call to the TV, which Calm TV must
 *     never delay (see docs/architecture.md, "Apps launch immediately");
 *   - frames: the frame rate of the animations, sampled during the boot and for a second after each
 *     key, so the measure itself never keeps the TV busy while nothing moves;
 *   - JS memory, when the engine reports it (Chromium does).
 *
 * Every number is also a `performance` mark or measure, for the TV's remote web inspector.
 */

import {
  type FrameSummary,
  type Summary,
  pushCapped,
  summarize,
  summarizeFrames,
} from './lib/stats.ts';

/** In order: script loaded, platform found, sky and landscape painted, apps read, app started, boot done. */
export type BootMark = 'script' | 'platform' | 'painted' | 'apps' | 'started' | 'ready';

/** Frames are sampled for this long after a key, and after the boot. */
export const SAMPLE_AFTER_MS = 1000;
/** Samples kept per measure; older ones are dropped. */
export const MAX_SAMPLES = 100;
const MAX_FRAMES = 1200;

/** A longer interval is a pause (page in the background, TV busy elsewhere), not a slow frame. */
export const PAUSE_MS = 1000;

export interface MetricsSnapshot {
  /** Milliseconds since the page started loading. */
  boot: Partial<Record<BootMark, number>>;
  keyToFrame: Summary | null;
  keyToLaunch: Summary | null;
  frames: FrameSummary | null;
  /** Used JS heap, in MB, when the engine reports it. */
  memoryMb: number | null;
}

export interface Metrics {
  mark(name: BootMark): void;
  /** An app (or a Samsung screen) is being launched: measures the time since the last key. */
  launched(): void;
  snapshot(): MetricsSnapshot;
  destroy(): void;
}

interface MemoryInfo {
  usedJSHeapSize: number;
}

export function createMetrics(target: Window = window): Metrics {
  const boot: Partial<Record<BootMark, number>> = {};
  const keyToFrame: number[] = [];
  const keyToLaunch: number[] = [];
  const frames: number[] = [];
  let lastKey: number | null = null;
  // Frames are sampled until this time; the boot is sampled until it is ready.
  let sampleUntil = Number.POSITIVE_INFINITY;
  let frame = 0;
  let previous: number | null = null;

  const loop = (time: number) => {
    if (previous !== null && time - previous < PAUSE_MS) {
      pushCapped(frames, time - previous, MAX_FRAMES);
    }
    previous = time;
    if (time < sampleUntil) {
      frame = target.requestAnimationFrame(loop);
    } else {
      frame = 0;
      previous = null; // the pause before the next burst is not a frame
    }
  };
  const sampleFor = (ms: number) => {
    sampleUntil = Math.max(
      sampleUntil === Number.POSITIVE_INFINITY ? 0 : sampleUntil,
      target.performance.now() + ms,
    );
    if (!frame) {
      frame = target.requestAnimationFrame(loop);
    }
  };
  const onKey = (event: KeyboardEvent) => {
    // `timeStamp` is on the `performance.now()` clock and includes the time the event waited.
    const pressed = event.timeStamp;

    lastKey = pressed;
    if (event.type === 'keydown' && !event.repeat) {
      // Right after the next frame's rendering steps: close to when the change is painted.
      target.requestAnimationFrame(() => {
        target.setTimeout(() => {
          pushCapped(keyToFrame, Math.max(0, target.performance.now() - pressed), MAX_SAMPLES);
        }, 0);
      });
    }
    if (sampleUntil !== Number.POSITIVE_INFINITY) {
      sampleFor(SAMPLE_AFTER_MS);
    }
  };

  // Hidden (an app was launched): frames stop, and the gap until Calm TV is back is not a frame.
  const onVisibility = () => {
    previous = null;
  };

  target.addEventListener('keydown', onKey, true);
  target.addEventListener('keyup', onKey, true);
  target.document.addEventListener('visibilitychange', onVisibility);
  frame = target.requestAnimationFrame(loop);

  return {
    mark(name) {
      if (boot[name] !== undefined) {
        return;
      }
      boot[name] = Math.round(target.performance.now());
      target.performance.mark(`calm-tv:${name}`);
      if (name === 'ready') {
        sampleFor(SAMPLE_AFTER_MS);
      }
    },
    launched() {
      if (lastKey === null) {
        return;
      }
      pushCapped(keyToLaunch, Math.max(0, target.performance.now() - lastKey), MAX_SAMPLES);
      lastKey = null;
    },
    snapshot() {
      const memory = (target.performance as Performance & { memory?: MemoryInfo }).memory;

      return {
        boot: { ...boot },
        keyToFrame: summarize(keyToFrame),
        keyToLaunch: summarize(keyToLaunch),
        frames: summarizeFrames(frames),
        memoryMb: memory ? memory.usedJSHeapSize / 1_048_576 : null,
      };
    },
    destroy() {
      target.removeEventListener('keydown', onKey, true);
      target.removeEventListener('keyup', onKey, true);
      target.document.removeEventListener('visibilitychange', onVisibility);
      target.cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
